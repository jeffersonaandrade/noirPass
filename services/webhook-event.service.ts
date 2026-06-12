import { randomUUID } from 'crypto'
import { supabaseAdmin } from '@/lib/supabase'
import { redactObject, summarizeWebhookPayload } from '@/lib/log-redact'

export interface RecordWebhookInput {
  provider: string
  externalId: string
  payload: unknown
  status?: 'processed' | 'failed'
  orderId?: string | null
  rawPayload?: string | null
  headers?: Record<string, string>
  signatureValid?: boolean
  signatureHeader?: string | null
}

export class WebhookEventService {
  async isProcessed(provider: string, externalId: string): Promise<boolean> {
    const { data } = await supabaseAdmin.instance
      .from('webhook_events')
      .select('id')
      .eq('provider', provider)
      .eq('external_id', externalId)
      .eq('status', 'processed')
      .single()

    return !!data
  }

  async record(input: RecordWebhookInput) {
    const {
      provider,
      externalId,
      payload,
      status = 'processed',
      orderId = null,
      rawPayload = null,
      headers = {},
      signatureValid = null,
      signatureHeader = null,
    } = input

    const payloadSummary = summarizeWebhookPayload(payload)
    const redactedPayload = redactObject(
      typeof payload === 'object' && payload !== null
        ? (payload as Record<string, unknown>)
        : { value: payload }
    )

    const row: Record<string, unknown> = {
      id: randomUUID(),
      provider,
      external_id: externalId,
      payload: { summary: payloadSummary, redacted: redactedPayload },
      status,
      order_id: orderId,
      raw_payload: rawPayload,
      headers_json: headers,
      signature_valid: signatureValid,
      signature_header: signatureHeader,
    }

    const { error } = await supabaseAdmin.instance.from('webhook_events').insert(row)

    if (error && !error.message.includes('duplicate')) throw error
  }
}

export const webhookEventService = new WebhookEventService()
