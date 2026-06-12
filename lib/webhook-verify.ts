import { createHmac, timingSafeEqual } from 'crypto'
import { logger } from './logger'

export type WebhookProvider = 'mercadopago' | 'stripe'

export interface WebhookVerifyResult {
  valid: boolean
  reason?: string
  skipped?: boolean
}

function isProduction(): boolean {
  return process.env.NODE_ENV === 'production'
}

/** Janela máxima (em segundos) entre o timestamp assinado e agora — mitiga replay. */
const STRIPE_TIMESTAMP_TOLERANCE_SECONDS = 300

function verifyStripeSignature(rawBody: string, headers: Headers, secret: string): WebhookVerifyResult {
  const signature = headers.get('stripe-signature')
  if (!signature) {
    return { valid: false, reason: 'missing stripe-signature header' }
  }

  const parts = signature.split(',').reduce<Record<string, string>>((acc, part) => {
    const [key, value] = part.split('=')
    if (key && value) acc[key] = value
    return acc
  }, {})

  const timestamp = parts.t
  const sig = parts.v1

  if (!timestamp || !sig) {
    return { valid: false, reason: 'invalid stripe-signature format' }
  }

  const timestampSeconds = Number(timestamp)
  if (!Number.isFinite(timestampSeconds)) {
    return { valid: false, reason: 'invalid stripe-signature timestamp' }
  }

  const ageSeconds = Math.abs(Date.now() / 1000 - timestampSeconds)
  if (ageSeconds > STRIPE_TIMESTAMP_TOLERANCE_SECONDS) {
    return { valid: false, reason: 'stripe-signature timestamp outside tolerance' }
  }

  const signedPayload = `${timestamp}.${rawBody}`
  const expected = createHmac('sha256', secret).update(signedPayload, 'utf8').digest('hex')

  try {
    const valid = timingSafeEqual(Buffer.from(expected), Buffer.from(sig))
    return valid ? { valid: true } : { valid: false, reason: 'stripe signature mismatch' }
  } catch {
    return { valid: false, reason: 'stripe signature comparison failed' }
  }
}

function verifyMercadoPagoSignature(rawBody: string, headers: Headers, secret: string): WebhookVerifyResult {
  const signature = headers.get('x-signature')
  const requestId = headers.get('x-request-id')

  if (!signature) {
    return { valid: false, reason: 'missing x-signature header' }
  }

  const parts = signature.split(',').reduce<Record<string, string>>((acc, part) => {
    const [key, value] = part.split('=')
    if (key && value) acc[key.trim()] = value.trim()
    return acc
  }, {})

  const ts = parts.ts
  const hash = parts.v1

  if (!ts || !hash) {
    return { valid: false, reason: 'invalid x-signature format' }
  }

  const manifest = `id:${requestId || ''};request-id:${requestId || ''};ts:${ts};`
  const expected = createHmac('sha256', secret).update(manifest).digest('hex')

  try {
    const valid = timingSafeEqual(Buffer.from(expected), Buffer.from(hash))
    if (!valid) {
      const bodyHash = createHmac('sha256', secret).update(rawBody).digest('hex')
      const bodyValid = timingSafeEqual(Buffer.from(bodyHash), Buffer.from(hash))
      return bodyValid ? { valid: true } : { valid: false, reason: 'mercadopago signature mismatch' }
    }
    return { valid: true }
  } catch {
    return { valid: false, reason: 'mercadopago signature comparison failed' }
  }
}

export function verifyStripeWebhookSignature(rawBody: string, headers: Headers): WebhookVerifyResult {
  const stripeSecret = process.env.STRIPE_WEBHOOK_SECRET
  if (!stripeSecret) {
    logger.warn('webhook signature validation skipped (secret missing)', {
      module: 'webhook',
      provider: 'stripe',
      operation: 'verifyWebhookSignature',
    })
    return isProduction()
      ? { valid: false, reason: 'STRIPE_WEBHOOK_SECRET not configured', skipped: true }
      : { valid: true, skipped: true }
  }
  return verifyStripeSignature(rawBody, headers, stripeSecret)
}

export function verifyMercadoPagoWebhookSignature(rawBody: string, headers: Headers): WebhookVerifyResult {
  const mpSecret = process.env.MERCADOPAGO_WEBHOOK_SECRET
  if (!mpSecret) {
    logger.warn('webhook signature validation skipped (secret missing)', {
      module: 'webhook',
      provider: 'mercadopago',
      operation: 'verifyWebhookSignature',
    })
    return isProduction()
      ? { valid: false, reason: 'MERCADOPAGO_WEBHOOK_SECRET not configured', skipped: true }
      : { valid: true, skipped: true }
  }
  return verifyMercadoPagoSignature(rawBody, headers, mpSecret)
}

export function verifyWebhookSignature(
  provider: WebhookProvider,
  rawBody: string,
  headers: Headers
): WebhookVerifyResult {
  if (provider === 'stripe') {
    return verifyStripeWebhookSignature(rawBody, headers)
  }
  return verifyMercadoPagoWebhookSignature(rawBody, headers)
}
