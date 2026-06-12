import { supabaseAdmin } from '@/lib/supabase'
import { logger } from '@/lib/logger'

const log = logger.child({ module: 'EmailService' })

export class EmailService {
  async sendOrderConfirmation(
    userId: string,
    order: { id: string; total_cents: number; event_id: string },
    tickets: Array<{ code: string; ticket?: unknown }>
  ) {
    const { data: user } = await supabaseAdmin.instance
      .from('users')
      .select('email, name')
      .eq('id', userId)
      .single()

    const { data: event } = await supabaseAdmin.instance
      .from('events')
      .select('title, date')
      .eq('id', order.event_id)
      .single()

    if (!user?.email) return

    const resendKey = process.env.RESEND_API_KEY
    const fromEmail = process.env.EMAIL_FROM || 'ingressos@velvetpass.com'

    const subject = `VelvetPass — Ingresso confirmado: ${event?.title || 'Evento'}`
    const html = `
      <h1>Olá, ${user.name}!</h1>
      <p>Seu pedido <strong>${order.id}</strong> foi confirmado.</p>
      <p>Evento: <strong>${event?.title}</strong></p>
      <p>Total: R$ ${(order.total_cents / 100).toFixed(2)}</p>
      <p>Ingressos emitidos: ${tickets.length}</p>
      <ul>
        ${tickets.map((t) => `<li>Código: <code>${t.code}</code></li>`).join('')}
      </ul>
      <p>Apresente o QR Code na entrada do evento.</p>
      <p>— VelvetPass</p>
    `

    if (!resendKey) {
      log.debug('mock order confirmation email sent', {
        operation: 'sendOrderConfirmation',
        userId,
        orderId: order.id,
        subject,
        ticketCount: tickets.length,
      })
      return
    }

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: user.email,
        subject,
        html,
      }),
    })

    if (!response.ok) {
      log.error('order confirmation email failed', undefined, {
        operation: 'sendOrderConfirmation',
        userId,
        orderId: order.id,
        httpStatus: response.status,
      })
    } else {
      log.info('order confirmation email sent', {
        operation: 'sendOrderConfirmation',
        userId,
        orderId: order.id,
      })
    }
  }

  async sendEventReminder(userId: string, eventTitle: string, eventDate: string) {
    const { data: user } = await supabaseAdmin.instance
      .from('users')
      .select('email, name')
      .eq('id', userId)
      .single()

    if (!user?.email) return

    const resendKey = process.env.RESEND_API_KEY
    if (!resendKey) {
      log.debug('mock event reminder email sent', {
        operation: 'sendEventReminder',
        userId,
        eventTitle,
      })
      return
    }

    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || 'ingressos@velvetpass.com',
        to: user.email,
        subject: `Lembrete: ${eventTitle} amanhã`,
        html: `<p>Olá ${user.name}, seu evento <strong>${eventTitle}</strong> acontece em ${eventDate}.</p>`,
      }),
    })

    log.info('event reminder email sent', {
      operation: 'sendEventReminder',
      userId,
    })
  }
}
