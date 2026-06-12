import { AppError, ErrorCodes } from '@/lib/errors'
import type {
  CreatePaymentIntentParams,
  ParsedWebhook,
  PaymentIntent,
  PaymentProvider,
  WebhookVerifyResult,
} from './types'

export class AsaasProvider implements PaymentProvider {
  readonly name = 'asaas' as const

  async createPaymentIntent(_params: CreatePaymentIntentParams): Promise<PaymentIntent> {
    throw new AppError(
      'Asaas ainda não implementado',
      ErrorCodes.PAYMENT_PROVIDER_ERROR,
      501,
      true
    )
  }

  verifyWebhook(_rawBody: string, _headers: Headers): WebhookVerifyResult {
    return { valid: false, reason: 'Asaas webhook not implemented' }
  }

  parseWebhook(_rawBody: string): ParsedWebhook {
    throw new AppError('Asaas webhook not implemented', ErrorCodes.PAYMENT_PROVIDER_ERROR, 501, false)
  }
}
