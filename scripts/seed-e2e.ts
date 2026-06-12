/**
 * Seed E2E — VelvetPass (somente Supabase LOCAL).
 *
 * Cria dados determinísticos para a suíte Playwright:
 * - 3 usuários demo (client/producer/admin@eventapp.com) com UUIDs v4 válidos
 * - evento aprovado com lote grátis + evento aprovado com lote pago
 * - pedido pago com 2 tickets (1 válido p/ check-in, 1 usado com checkin_log)
 *
 * Uso: npm run seed:e2e
 * Guard: aborta se SUPABASE_URL não for local — nunca roda contra produção.
 */
import { createClient } from '@supabase/supabase-js'
import bcrypt from 'bcryptjs'
import dotenv from 'dotenv'
import path from 'path'

dotenv.config({ path: path.resolve(__dirname, '..', '.env.local') })

const SUPABASE_URL = process.env.SUPABASE_URL || ''
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || ''

function assertLocalSupabase(url: string): void {
  let host = ''
  try {
    host = new URL(url).hostname
  } catch {
    console.error(`SUPABASE_URL inválida: "${url}"`)
    process.exit(1)
  }
  const localHosts = ['127.0.0.1', 'localhost', '0.0.0.0', 'host.docker.internal']
  if (!localHosts.includes(host)) {
    console.error(
      `ABORTADO: SUPABASE_URL aponta para "${host}" — o seed E2E só roda contra Supabase LOCAL ` +
        '(127.0.0.1/localhost). Nunca execute este script contra um projeto remoto/produção.'
    )
    process.exit(1)
  }
}

// UUIDs fixos (v4 RFC 4122 válidos — versão 4, variante 8) para reruns idempotentes
const IDS = {
  userClient: '11111111-1111-4111-8111-111111110001',
  userProducer: '11111111-1111-4111-8111-111111110002',
  userAdmin: '11111111-1111-4111-8111-111111110003',
  eventFree: '22222222-2222-4222-8222-222222220001',
  eventPaid: '22222222-2222-4222-8222-222222220002',
  lotFree: '33333333-3333-4333-8333-333333330001',
  lotPaid: '33333333-3333-4333-8333-333333330002',
  orderPaid: '44444444-4444-4444-8444-444444440001',
  orderIdem: '55555555-5555-4555-8555-555555550001',
  ticketValid: '66666666-6666-4666-8666-666666660001',
  ticketUsed: '66666666-6666-4666-8666-666666660002',
  codeValid: '77777777-7777-4777-8777-777777770001',
  codeUsed: '77777777-7777-4777-8777-777777770002',
} as const

const DEMO_USERS = [
  { id: IDS.userClient, name: '[E2E] Cliente Demo', email: 'client@eventapp.com', password: 'client123', role: 'CLIENT' },
  { id: IDS.userProducer, name: '[E2E] Produtor Demo', email: 'producer@eventapp.com', password: 'producer123', role: 'PRODUCER' },
  { id: IDS.userAdmin, name: '[E2E] Admin Demo', email: 'admin@eventapp.com', password: 'admin123', role: 'ADMIN' },
] as const

async function main() {
  assertLocalSupabase(SUPABASE_URL)
  if (!SERVICE_ROLE_KEY) {
    console.error('SUPABASE_SERVICE_ROLE_KEY ausente em .env.local')
    process.exit(1)
  }

  const db = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } })
  const futureDate = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString()

  // 1. Usuários (upsert por email — UUIDs antigos inválidos são substituídos)
  for (const user of DEMO_USERS) {
    const hashed = await bcrypt.hash(user.password, 12)
    const { error: deleteErr } = await db.from('users').delete().eq('email', user.email).neq('id', user.id)
    if (deleteErr) throw new Error(`limpar usuário ${user.email}: ${deleteErr.message}`)
    const { error } = await db.from('users').upsert(
      { id: user.id, name: user.name, email: user.email, password: hashed, role: user.role },
      { onConflict: 'id' }
    )
    if (error) throw new Error(`seed usuário ${user.email}: ${error.message}`)
  }
  console.log('✔ usuários demo (client/producer/admin@eventapp.com)')

  // 2. Eventos aprovados
  const { error: eventsErr } = await db.from('events').upsert(
    [
      {
        id: IDS.eventFree,
        title: '[E2E] Show Grátis',
        description: 'Evento seed E2E com lote gratuito',
        category: 'musica',
        date: futureDate,
        location: 'Salvador',
        address: 'Rua E2E 100, Salvador, BA',
        valor: 0,
        approved: true,
        created_by_id: IDS.userProducer,
      },
      {
        id: IDS.eventPaid,
        title: '[E2E] Show Pago',
        description: 'Evento seed E2E com lote pago (mock)',
        category: 'musica',
        date: futureDate,
        location: 'Salvador',
        address: 'Rua E2E 200, Salvador, BA',
        valor: 10,
        approved: true,
        created_by_id: IDS.userProducer,
      },
    ],
    { onConflict: 'id' }
  )
  if (eventsErr) throw new Error(`seed eventos: ${eventsErr.message}`)
  console.log('✔ eventos aprovados ([E2E] Show Grátis / [E2E] Show Pago)')

  // 3. Lotes (quantity_sold = 2 reflete os tickets do pedido seed)
  const { error: lotsErr } = await db.from('ticket_types').upsert(
    [
      {
        id: IDS.lotFree,
        event_id: IDS.eventFree,
        name: '[E2E] Lote Grátis',
        price_cents: 0,
        quantity_total: 100,
        quantity_sold: 2,
        is_active: true,
      },
      {
        id: IDS.lotPaid,
        event_id: IDS.eventPaid,
        name: '[E2E] Lote Pago',
        price_cents: 1000,
        quantity_total: 100,
        quantity_sold: 0,
        is_active: true,
      },
    ],
    { onConflict: 'id' }
  )
  if (lotsErr) throw new Error(`seed lotes: ${lotsErr.message}`)
  console.log('✔ lotes (grátis ativo + pago R$ 10,00)')

  // 4. Pedido pago + itens + tickets
  const { error: orderErr } = await db.from('orders').upsert(
    {
      id: IDS.orderPaid,
      user_id: IDS.userClient,
      event_id: IDS.eventFree,
      status: 'paid',
      total_cents: 0,
      payment_provider: 'seed_e2e',
      idempotency_key: IDS.orderIdem,
      paid_at: new Date().toISOString(),
    },
    { onConflict: 'id' }
  )
  if (orderErr) throw new Error(`seed pedido: ${orderErr.message}`)

  const { data: existingItems, error: itemsSelErr } = await db
    .from('order_items')
    .select('id')
    .eq('order_id', IDS.orderPaid)
    .limit(1)
  if (itemsSelErr) throw new Error(`consultar order_items: ${itemsSelErr.message}`)
  if (!existingItems || existingItems.length === 0) {
    const { error: itemsErr } = await db.from('order_items').insert({
      order_id: IDS.orderPaid,
      ticket_type_id: IDS.lotFree,
      quantity: 2,
      unit_price_cents: 0,
    })
    if (itemsErr) throw new Error(`seed order_items: ${itemsErr.message}`)
  }

  const { error: ticketsErr } = await db.from('tickets').upsert(
    [
      {
        id: IDS.ticketValid,
        order_id: IDS.orderPaid,
        ticket_type_id: IDS.lotFree,
        event_id: IDS.eventFree,
        owner_user_id: IDS.userClient,
        code: IDS.codeValid,
        status: 'valid',
      },
      {
        id: IDS.ticketUsed,
        order_id: IDS.orderPaid,
        ticket_type_id: IDS.lotFree,
        event_id: IDS.eventFree,
        owner_user_id: IDS.userClient,
        code: IDS.codeUsed,
        status: 'used',
        checked_in_at: new Date().toISOString(),
      },
    ],
    { onConflict: 'id' }
  )
  if (ticketsErr) throw new Error(`seed tickets: ${ticketsErr.message}`)
  console.log('✔ pedido pago + 2 tickets (1 válido p/ check-in, 1 usado)')

  // 5. Log de check-in do ticket usado (admin operations)
  const { data: existingLog, error: logSelErr } = await db
    .from('checkin_logs')
    .select('id')
    .eq('ticket_id', IDS.ticketUsed)
    .limit(1)
  if (logSelErr) throw new Error(`consultar checkin_logs: ${logSelErr.message}`)
  if (!existingLog || existingLog.length === 0) {
    const { error: logErr } = await db.from('checkin_logs').insert({
      ticket_id: IDS.ticketUsed,
      event_id: IDS.eventFree,
      scanned_by_user_id: IDS.userProducer,
      method: 'manual',
    })
    if (logErr) throw new Error(`seed checkin_logs: ${logErr.message}`)
  }
  console.log('✔ checkin_log do ticket usado')

  console.log('\nSeed E2E concluído. Dados prefixados com [E2E].')
  console.log(`  Ticket válido p/ check-in: ${IDS.codeValid}`)
  console.log(`  Pedido pago: ${IDS.orderPaid}`)
}

main().catch((err) => {
  console.error('Seed E2E falhou:', err instanceof Error ? err.message : err)
  process.exit(1)
})
