import { AppError, ErrorCodes } from '@/lib/errors'
import { logger } from '@/lib/logger'
import type {
  CreatePaymentIntentParams,
  ParsedWebhook,
  PaymentIntent,
  PaymentProvider,
  WebhookVerifyResult,
} from './types'
import { verifyStripeWebhookSignature } from '@/lib/webhook-verify'

const log = logger.child({ module: 'StripeProvider' })

export class StripeProvider implements PaymentProvider {
  readonly name = 'stripe' as const

  async createPaymentIntent(params: CreatePaymentIntentParams): Promise<PaymentIntent> {
    const { orderId, totalCents, method, externalId } = params
    const secretKey = process.env.STRIPE_SECRET_KEY
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

    if (!secretKey) {
      return {
        external_id: externalId,
        provider: 'stripe',
        payment_url: `${baseUrl}/checkout/${orderId}?method=${method}&amount=${totalCents}`,
      }
    }

    const paramsBody = new URLSearchParams({
      amount: String(totalCents),
      currency: 'brl',
      'metadata[order_id]': orderId,
      'payment_method_types[]': method === 'pix' ? 'pix' : 'card',
      'automatic_payment_methods[enabled]': 'true',
    })

    const response = await fetch('https://api.stripe.com/v1/payment_intents', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        'Idempotency-Key': externalId,
      },
      body: paramsBody.toString(),
    })

    if (!response.ok) {
      log.error('stripe payment failed', undefined, {
        operation: 'createPaymentIntent',
        orderId,
        httpStatus: response.status,
        code: ErrorCodes.PAYMENT_PROVIDER_ERROR,
      })
      throw new AppError(
        'Não foi possível processar o pagamento',
        ErrorCodes.PAYMENT_PROVIDER_ERROR,
        502,
        true
      )
    }

    const data = await response.json()
    const redirectUrl = data.next_action?.redirect_to_url?.url

    return {
      external_id: data.id,
      provider: 'stripe',
      payment_url: redirectUrl || `${baseUrl}/checkout/${orderId}?pi=${data.id}`,
    }
  }

  verifyWebhook(rawBody: string, headers: Headers): WebhookVerifyResult {
    return verifyStripeWebhookSignature(rawBody, headers)
  }

  parseWebhook(rawBody: string): ParsedWebhook {
    const body = JSON.parse(rawBody) as {
      type: string
      data: { object: { id: string; metadata?: { order_id?: string } } }
    }

    const externalId = body.data?.object?.id || ''
    const orderId = body.data?.object?.metadata?.order_id || ''
    const status =
      body.type === 'payment_intent.succeeded'
        ? 'approved'
        : body.type === 'charge.refunded'
          ? 'refunded'
          : 'rejected'

    return { externalId, orderId, status }
  }
}
