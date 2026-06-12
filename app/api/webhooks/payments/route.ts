import { NextRequest } from 'next/server'
import { PaymentService } from '@/services/payment.service'
import { webhookEventService } from '@/services/webhook-event.service'
import { OrderService } from '@/services/order.service'
import { orderEventService } from '@/services/order-event.service'
import { ok, serverError, getRequestId } from '@/lib/api-helpers'
import { getPaymentProvider, resolveWebhookProvider } from '@/lib/payments/payment-provider.factory'
import { AppError, ErrorCodes } from '@/lib/errors'
import { logger } from '@/lib/logger'

const paymentService = new PaymentService()
const orderService = new OrderService()
const log = logger.child({ module: 'webhook' })

function headersToRecord(headers: Headers): Record<string, string> {
  const record: Record<string, string> = {}
  headers.forEach((value, key) => {
    record[key] = value
  })
  return record
}

export async function POST(request: NextRequest) {
  const requestId = getRequestId(request)
  const providerName = resolveWebhookProvider(request.headers.get('x-payment-provider'))
  let externalId = 'unknown'
  let orderId: string | null = null

  try {
    const rawBody = await request.text()
    const headerRecord = headersToRecord(request.headers)
    const provider = getPaymentProvider(providerName)
    const verification = provider.verifyWebhook(rawBody, request.headers)

    log.info('webhook received', {
      requestId,
      provider: providerName,
      operation: 'processPaymentWebhook',
      signatureValid: verification.valid,
      signatureSkipped: verification.skipped,
    })

    if (!verification.valid) {
      log.warn('webhook signature invalid', {
        requestId,
        provider: providerName,
        operation: 'verifyWebhookSignature',
        reason: verification.reason,
      })
      throw new AppError('Webhook inválido', ErrorCodes.WEBHOOK_INVALID, 401, false)
    }

    const parsed = provider.parseWebhook(rawBody)
    externalId = parsed.externalId
    orderId = parsed.orderId

    if (!externalId || !orderId) {
      throw new AppError('Payload inválido', ErrorCodes.VALIDATION_ERROR, 400, true)
    }

    await orderEventService.appendFinancial({
      orderId,
      eventType: 'WEBHOOK_RECEIVED',
      source: 'webhook',
      provider: providerName,
      providerEventId: externalId,
      payload: { status: parsed.status },
    })

    if (await webhookEventService.isProcessed(providerName, externalId)) {
      log.info('webhook already processed', {
        requestId,
        provider: providerName,
        operation: 'processPaymentWebhook',
        orderId,
      })
      return ok({ message: 'Webhook já processado (idempotente)' }, 200, requestId)
    }

    const result = await paymentService.processWebhook(providerName, externalId, orderId, parsed.status)

    await webhookEventService.record({
      provider: providerName,
      externalId,
      payload: JSON.parse(rawBody),
      status: 'processed',
      orderId,
      rawPayload: rawBody,
      headers: headerRecord,
      signatureValid: verification.valid,
      signatureHeader: request.headers.get('stripe-signature') || request.headers.get('x-signature'),
    })

    log.info('webhook processed', {
      requestId,
      provider: providerName,
      operation: 'processPaymentWebhook',
      orderId,
      status: parsed.status,
    })

    if (parsed.status === 'approved' && result?.tickets) {
      try {
        const { EmailService } = await import('@/services/email.service')
        const order = await orderService.findById(orderId)
        if (order) {
          await new EmailService().sendOrderConfirmation(order.user_id, order, result.tickets)
          await orderEventService.append({
            orderId,
            eventType: 'EMAIL_SENT',
            source: 'email',
            statusBefore: 'paid',
            statusAfter: 'paid',
            payload: { template: 'order_confirmation' },
          })
        }
      } catch (emailErr) {
        await orderEventService.append({
          orderId,
          eventType: 'EMAIL_FAILED',
          source: 'email',
          payload: { template: 'order_confirmation' },
        })
        log.warn('confirmation email failed', emailErr, {
          requestId,
          operation: 'sendOrderConfirmation',
          orderId,
        })
      }
    }

    return ok({ message: 'Webhook processado' }, 200, requestId)
  } catch (err) {
    try {
      await webhookEventService.record({
        provider: providerName,
        externalId,
        payload: { error: true },
        status: 'failed',
        orderId,
      })
    } catch {
      // best effort failure record
    }

    return serverError(err, {
      requestId,
      route: '/api/webhooks/payments',
      operation: 'processPaymentWebhook',
      module: 'webhook',
    })
  }
}
