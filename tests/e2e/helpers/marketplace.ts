import type { Page } from '@playwright/test'
import { DEMO_CREDENTIALS, type DemoRole } from './auth'

export async function apiLogin(page: Page, role: DemoRole = 'client') {
  const creds = DEMO_CREDENTIALS[role]
  const response = await page.request.post('/api/auth/login', {
    data: { email: creds.email, password: creds.password },
  })
  if (!response.ok()) {
    throw new Error(`apiLogin(${role}) falhou: ${response.status()} ${await response.text()}`)
  }
  const body = await response.json()
  return { token: body.token as string, user: body.user as { id: string; role: string } }
}

export async function createApprovedEventWithFreeTicket(page: Page, producerToken: string, adminToken: string) {
  const suffix = Date.now()
  const eventResp = await page.request.post('/api/events', {
    headers: { Authorization: `Bearer ${producerToken}` },
    data: {
      title: `[E2E] Grátis ${suffix}`,
      description: 'Evento de teste E2E compra gratuita ponta a ponta',
      category: 'tecnologia',
      date: '2027-06-15T20:00:00.000Z',
      location: 'Salvador',
      address: 'Rua Teste E2E 100, Salvador, BA',
      valor: 0,
    },
  })

  if (!eventResp.ok()) {
    throw new Error(`create event failed: ${eventResp.status()} ${await eventResp.text()}`)
  }

  const event = await eventResp.json()
  const eventId = event.id as string

  const approveResp = await page.request.post(`/api/events/${eventId}/approve`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  })
  if (!approveResp.ok()) {
    throw new Error(`approve event failed: ${approveResp.status()} ${await approveResp.text()}`)
  }

  const ticketTypeResp = await page.request.post(`/api/events/${eventId}/ticket-types`, {
    headers: { Authorization: `Bearer ${producerToken}` },
    data: {
      name: 'Ingresso Grátis E2E',
      price_cents: 0,
      quantity_total: 50,
    },
  })

  if (!ticketTypeResp.ok()) {
    throw new Error(`create ticket type failed: ${ticketTypeResp.status()} ${await ticketTypeResp.text()}`)
  }

  const ticketType = await ticketTypeResp.json()
  return { eventId, ticketTypeId: ticketType.id as string }
}
