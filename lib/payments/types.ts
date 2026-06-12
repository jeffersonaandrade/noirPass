export type PaymentMethod = 'pix' | 'card'
export type PaymentProviderName = 'stripe' | 'mercadopago' | 'asaas' | 'legacy_free'

export interface PaymentIntent {
  payment_url?: string
  pix_qr_code?: string
  pix_copy_paste?: string
  external_id: string
  provider: PaymentProviderName
}

export type WebhookPaymentStatus = 'approved' | 'rejected' | 'refunded'

export interface ParsedWebhook {
  externalId: string
  orderId: string
  status: WebhookPaymentStatus
}

export interface WebhookVerifyResult {
  valid: boolean
  reason?: string
  skipped?: boolean
}

export interface CreatePaymentIntentParams {
  orderId: string
  totalCents: number
  method: PaymentMethod
  externalId: string
}

export interface PaymentProvider {
  readonly name: PaymentProviderName
  createPaymentIntent(params: CreatePaymentIntentParams): Promise<PaymentIntent>
  verifyWebhook(rawBody: string, headers: Headers): WebhookVerifyResult
  parseWebhook(rawBody: string): ParsedWebhook
}
