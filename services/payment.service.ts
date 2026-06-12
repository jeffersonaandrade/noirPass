import { OrderService } from './order.service'
import { AppError, ErrorCodes } from '@/lib/errors'
import { logger } from '@/lib/logger'
import { getPaymentProvider } from '@/lib/payments/payment-provider.factory'
import { orderEventService } from '@/services/order-event.service'
import type { PaymentMethod, PaymentProviderName } from '@/lib/payments/types'

export type { PaymentMethod, PaymentIntent } from '@/lib/payments/types'
export type PaymentProvider = PaymentProviderName

const log = logger.child({ module: 'PaymentService' })

export class PaymentService {
  private orderService = new OrderService()

  async createPaymentIntent(
    orderId: string,
    method: PaymentMethod,
    providerName?: PaymentProviderName
  ) {
    await orderEventService.assertAvailable()

    const order = await this.orderService.findById(orderId)
    if (!order) {
      throw new AppError('Pedido não encontrado', ErrorCodes.NOT_FOUND, 404, true)
    }
    if (order.status !== 'pending') {
      throw new AppError('Pedido não está pendente', ErrorCodes.BAD_REQUEST, 400, true)
    }
    if (order.total_cents === 0) {
      throw new AppError('Use confirm-free para pedidos gratuitos', ErrorCodes.BAD_REQUEST, 400, true)
    }

    const provider = getPaymentProvider(providerName)
    const externalId = `${provider.name}-${orderId}-${Date.now()}`

    log.info('creating payment intent', {
      operation: 'createPaymentIntent',
      orderId,
      provider: provider.name,
      method,
    })

    await orderEventService.appendFinancial({
      orderId,
      eventType: 'PAYMENT_INTENT_CREATED',
      source: 'api',
      provider: provider.name,
      providerEventId: externalId,
      statusBefore: order.status,
      statusAfter: order.status,
      payload: { method },
    })

    const intent = await provider.createPaymentIntent({
      orderId,
      totalCents: order.total_cents,
      method,
      externalId,
    })

    await orderEventService.appendFinancial({
      orderId,
      eventType: 'PIX_QR_GENERATED',
      source: 'api',
      provider: provider.name,
      providerEventId: intent.external_id,
      statusBefore: order.status,
      statusAfter: order.status,
      payload: {
        method,
        has_qr: Boolean(intent.pix_qr_code || intent.pix_copy_paste),
      },
    })

    return intent
  }

  async processWebhook(
    providerName: PaymentProviderName,
    externalId: string,
    orderId: string,
    status: 'approved' | 'rejected' | 'refunded'
  ) {
    log.info('processing webhook', {
      operation: 'processWebhook',
      orderId,
      provider: providerName,
      status,
    })

    const order = await this.orderService.findById(orderId)
    const statusBefore = order?.status ?? null

    if (status === 'approved') {
      return this.orderService.markAsPaid(orderId, providerName, externalId, 'webhook')
    }

    if (status === 'rejected') {
      await orderEventService.assertAvailable()
      await orderEventService.appendFinancial({
        orderId,
        eventType: 'PAYMENT_REJECTED',
        source: 'webhook',
        provider: providerName,
        providerEventId: externalId,
        statusBefore,
        statusAfter: statusBefore,
        payload: { status },
      })
      return null
    }

    if (status === 'refunded') {
      return this.orderService.markAsRefunded(orderId, providerName, externalId, 'webhook')
    }

    return null
  }
}
