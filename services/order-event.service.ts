import { randomUUID } from 'crypto'
import { supabaseAdmin } from '@/lib/supabase'
import { getEnv } from '@/lib/env'
import { AppError, ErrorCodes } from '@/lib/errors'
import { logger } from '@/lib/logger'
import type { AppendOrderEventInput, OrderEventRecord } from '@/lib/order-event-types'

const log = logger.child({ module: 'OrderEventService' })

function isProduction(): boolean {
  return getEnv().NODE_ENV === 'production'
}

function isOrderEventsUnavailable(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false
  const e = err as { code?: string; message?: string }
  return (
    e.code === 'PGRST205' ||
    e.code === '42P01' ||
    (e.message?.includes('order_events') ?? false)
  )
}

function isDuplicateEvent(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false
  const e = err as { code?: string; message?: string }
  return e.code === '23505' || (e.message?.includes('duplicate') ?? false)
}

export class OrderEventService {
  /**
   * Garante que order_events está disponível antes de transições financeiras.
   * Em produção: falha se a tabela não existir.
   * Em dev/test: warn e segue.
   */
  async assertAvailable(): Promise<void> {
    try {
      const { error } = await supabaseAdmin.instance.from('order_events').select('id').limit(1)
      if (error) {
        if (isOrderEventsUnavailable(error)) {
          if (isProduction()) {
            throw new AppError(
              'Trilha auditável indisponível: tabela order_events não encontrada',
              ErrorCodes.INTERNAL_ERROR,
              503,
              false
            )
          }
          log.warn('order_events table unavailable (dev/test)', {
            operation: 'assertAvailable',
          })
          return
        }
        throw error
      }
    } catch (err) {
      if (isOrderEventsUnavailable(err)) {
        if (isProduction()) {
          throw new AppError(
            'Trilha auditável indisponível: tabela order_events não encontrada',
            ErrorCodes.INTERNAL_ERROR,
            503,
            false
          )
        }
        log.warn('order_events table unavailable (dev/test)', err, {
          operation: 'assertAvailable',
        })
        return
      }
      throw err
    }
  }

  /** Eventos não financeiros (ex.: e-mail) — tolerante em dev se tabela ausente. */
  async append(input: AppendOrderEventInput): Promise<OrderEventRecord | null> {
    return this.insertEvent(input, { financial: false })
  }

  /**
   * Eventos financeiros — em produção falha se order_events indisponível ou insert falhar.
   * Limitação V1: se insert falhar após mutação de orders.status, o status já mudou sem timeline;
   * mitigação: assertAvailable() antes da transição + log crítico neste método.
   */
  async appendFinancial(input: AppendOrderEventInput): Promise<OrderEventRecord | null> {
    return this.insertEvent(input, { financial: true })
  }

  private async insertEvent(
    input: AppendOrderEventInput,
    options: { financial: boolean }
  ): Promise<OrderEventRecord | null> {
    const row = {
      id: randomUUID(),
      order_id: input.orderId,
      event_type: input.eventType,
      source: input.source,
      provider: input.provider ?? null,
      provider_event_id: input.providerEventId ?? null,
      status_before: input.statusBefore ?? null,
      status_after: input.statusAfter ?? null,
      payload_json: input.payload ?? {},
    }

    try {
      const { data, error } = await supabaseAdmin.instance
        .from('order_events')
        .insert(row)
        .select('*')
        .single()

      if (error) {
        if (isDuplicateEvent(error)) {
          log.info('order event deduplicated', {
            operation: 'append',
            orderId: input.orderId,
            eventType: input.eventType,
            providerEventId: input.providerEventId,
          })
          return null
        }
        throw error
      }

      return data as OrderEventRecord
    } catch (err) {
      if (isOrderEventsUnavailable(err)) {
        if (options.financial && isProduction()) {
          throw new AppError(
            'Falha na trilha auditável: order_events indisponível',
            ErrorCodes.INTERNAL_ERROR,
            503,
            false
          )
        }
        log.warn('order_events table unavailable, skipping audit event', err, {
          operation: options.financial ? 'appendFinancial' : 'append',
          orderId: input.orderId,
          eventType: input.eventType,
        })
        return null
      }

      if (options.financial) {
        log.error('CRITICAL: financial order_event append failed after possible status mutation', err, {
          operation: 'appendFinancial',
          orderId: input.orderId,
          eventType: input.eventType,
          providerEventId: input.providerEventId,
        })
        if (isProduction()) {
          throw new AppError(
            'Falha ao registrar evento financeiro na trilha auditável',
            ErrorCodes.INTERNAL_ERROR,
            500,
            false
          )
        }
      }

      throw err
    }
  }

  async getTimeline(orderId: string): Promise<OrderEventRecord[]> {
    try {
      const { data, error } = await supabaseAdmin.instance
        .from('order_events')
        .select('*')
        .eq('order_id', orderId)
        .order('created_at', { ascending: true })

      if (error) throw error
      return (data || []) as OrderEventRecord[]
    } catch (err) {
      if (isOrderEventsUnavailable(err)) return []
      throw err
    }
  }
}

export const orderEventService = new OrderEventService()
