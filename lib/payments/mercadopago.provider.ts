import { AppError, ErrorCodes } from '@/lib/errors'
import { logger } from '@/lib/logger'
import type {
  CreatePaymentIntentParams,
  ParsedWebhook,
  PaymentIntent,
  PaymentProvider,
  WebhookVerifyResult,
} from './types'
import { verifyMercadoPagoWebhookSignature } from '@/lib/webhook-verify'

const log = logger.child({ module: 'MercadoPagoProvider' })

export class MercadoPagoProvider implements PaymentProvider {
  readonly name = 'mercadopago' as const

  async createPaymentIntent(params: CreatePaymentIntentParams): Promise<PaymentIntent> {
    const { orderId, totalCents, method, externalId } = params
    const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

    if (!accessToken) {
      return {
        external_id: externalId,
        provider: 'mercadopago',
        payment_url: `${baseUrl}/checkout/${orderId}?method=${method}&amount=${totalCents}`,
        pix_qr_code: method === 'pix' ? `00020126MOCKPIX${orderId.replace(/-/g, '').slice(0, 20)}` : undefined,
        pix_copy_paste: method === 'pix' ? `00020126MOCKPIX${orderId.replace(/-/g, '').slice(0, 20)}` : undefined,
      }
    }

    const response = await fetch('https://api.mercadopago.com/v1/payments', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'X-Idempotency-Key': externalId,
      },
      body: JSON.stringify({
        transaction_amount: totalCents / 100,
        description: `VelvetPass Order ${orderId}`,
        payment_method_id: method === 'pix' ? 'pix' : 'visa',
        external_reference: orderId,
      }),
    })

    if (!response.ok) {
      log.error('mercadopago payment failed', undefined, {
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
    return {
      external_id: String(data.id),
      provider: 'mercadopago',
      payment_url: data.point_of_interaction?.transaction_data?.ticket_url,
      pix_qr_code: data.point_of_interaction?.transaction_data?.qr_code,
      pix_copy_paste: data.point_of_interaction?.transaction_data?.qr_code,
    }
  }

  verifyWebhook(rawBody: string, headers: Headers): WebhookVerifyResult {
    return verifyMercadoPagoWebhookSignature(rawBody, headers)
  }

  parseWebhook(rawBody: string): ParsedWebhook {
    const body = JSON.parse(rawBody) as {
      data?: { id: string }
      action?: string
      external_reference?: string
      status?: string
      id?: string
    }

    const externalId = String(body.data?.id || body.id || '')
    const orderId = body.external_reference || ''
    const mpStatus = body.status || (body.action === 'payment.updated' ? 'approved' : 'rejected')
    const status = mpStatus === 'approved' ? 'approved' : mpStatus === 'refunded' ? 'refunded' : 'rejected'

    return { externalId, orderId, status }
  }
}
