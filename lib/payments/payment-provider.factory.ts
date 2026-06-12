import { AppError, ErrorCodes } from '@/lib/errors'
import type { PaymentProvider, PaymentProviderName } from './types'
import { StripeProvider } from './stripe.provider'
import { MercadoPagoProvider } from './mercadopago.provider'
import { AsaasProvider } from './asaas.provider'

const VALID_PROVIDERS: PaymentProviderName[] = ['stripe', 'mercadopago', 'asaas', 'legacy_free']

const providers: Record<PaymentProviderName, () => PaymentProvider> = {
  stripe: () => new StripeProvider(),
  mercadopago: () => new MercadoPagoProvider(),
  asaas: () => new AsaasProvider(),
  legacy_free: () => new MercadoPagoProvider(),
}

function assertValidProvider(raw: string): PaymentProviderName {
  if (!VALID_PROVIDERS.includes(raw as PaymentProviderName)) {
    throw new AppError(
      'Payment provider inválido',
      ErrorCodes.PAYMENT_PROVIDER_ERROR,
      500,
      false
    )
  }
  return raw as PaymentProviderName
}

export function getPaymentProvider(name?: string): PaymentProvider {
  const providerName = assertValidProvider(name || process.env.PAYMENT_PROVIDER || 'stripe')
  return providers[providerName]()
}

export function resolveWebhookProvider(headerProvider: string | null): PaymentProviderName {
  const raw = headerProvider || process.env.PAYMENT_PROVIDER || 'stripe'
  if (!VALID_PROVIDERS.includes(raw as PaymentProviderName)) {
    throw new AppError(
      'Payment provider inválido',
      ErrorCodes.PAYMENT_PROVIDER_ERROR,
      400,
      false
    )
  }
  return raw as PaymentProviderName
}
