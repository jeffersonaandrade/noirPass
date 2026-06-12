const SENSITIVE_KEYS = new Set([
  'email',
  'password',
  'senha',
  'telefone',
  'data_nascimento',
  'token',
  'authorization',
  'cpf',
  'pix_copy_paste',
  'pix_qr_code',
  'name',
  'nome',
  'secret',
  'api_key',
  'access_token',
])

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function redactString(value: string): string {
  if (EMAIL_PATTERN.test(value)) return '[REDACTED_EMAIL]'
  if (value.startsWith('Bearer ')) return '[REDACTED_TOKEN]'
  return value
}

export function redactValue(value: unknown, key?: string): unknown {
  if (key && SENSITIVE_KEYS.has(key.toLowerCase())) {
    return '[REDACTED]'
  }

  if (value === null || value === undefined) return value

  if (typeof value === 'string') {
    return redactString(value)
  }

  if (Array.isArray(value)) {
    return value.map((item) => redactValue(item))
  }

  if (typeof value === 'object') {
    return redactObject(value as Record<string, unknown>)
  }

  return value
}

export function redactObject(obj: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {}

  for (const [key, value] of Object.entries(obj)) {
    result[key] = redactValue(value, key)
  }

  return result
}

export function summarizeWebhookPayload(payload: unknown): Record<string, unknown> {
  if (!payload || typeof payload !== 'object') {
    return { type: typeof payload }
  }

  const body = payload as Record<string, unknown>
  const summary: Record<string, unknown> = {}

  if (body.type) summary.type = body.type
  if (body.action) summary.action = body.action
  if (body.status) summary.status = body.status

  const data = body.data as Record<string, unknown> | undefined
  if (data?.id) summary.externalId = data.id

  const object = (body.data as { object?: Record<string, unknown> } | undefined)?.object
  if (object?.status) summary.paymentStatus = object.status
  if (object?.amount) summary.amount = object.amount

  if (body.transaction_amount) summary.amount = body.transaction_amount

  return summary
}
