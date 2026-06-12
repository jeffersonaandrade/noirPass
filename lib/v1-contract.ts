export type V1Role = 'CLIENT' | 'PRODUCER' | 'ADMIN'

export type V1ScreenPhase = 'v1' | 'v1_1' | 'post_v1'

export type V1ScreenStatus = 'ready' | 'partial' | 'missing'

export interface V1ScreenContract {
  id: string
  label: string
  route: string
  phase: V1ScreenPhase
  status: V1ScreenStatus
  purpose: string
}

export interface V1NavItem {
  label: string
  href: string
  roles: V1Role[]
  screenId: string
}

export const V1_CONTRACT: Record<V1Role, V1ScreenContract[]> = {
  CLIENT: [
    {
      id: 'client.explore',
      label: 'Explorar',
      route: '/',
      phase: 'v1',
      status: 'partial',
      purpose: 'Descobrir eventos aprovados e iniciar compra.',
    },
    {
      id: 'client.event',
      label: 'Evento',
      route: '/events/[id]',
      phase: 'v1',
      status: 'partial',
      purpose: 'Entender oferta, lote, local, data e acessar checkout.',
    },
    {
      id: 'client.checkout',
      label: 'Checkout',
      route: '/checkout/[orderId]',
      phase: 'v1',
      status: 'partial',
      purpose: 'Concluir pagamento e acompanhar estado do pedido.',
    },
    {
      id: 'client.tickets',
      label: 'Meus ingressos',
      route: '/wallet',
      phase: 'v1',
      status: 'ready',
      purpose: 'Acessar ingressos reais emitidos por orders pagas.',
    },
    {
      id: 'client.ticket_detail',
      label: 'Ingresso / QR',
      route: '/tickets/[code]',
      phase: 'v1',
      status: 'ready',
      purpose: 'Exibir QR Code dedicado, codigo copiavel e dados do evento.',
    },
    {
      id: 'client.orders',
      label: 'Pedidos',
      route: '/orders',
      phase: 'v1',
      status: 'ready',
      purpose: 'Consultar historico, status e comprovante operacional da compra.',
    },
    {
      id: 'client.order_detail',
      label: 'Detalhe do pedido',
      route: '/orders/[id]',
      phase: 'v1',
      status: 'ready',
      purpose: 'Ver itens, pagamento, tickets emitidos e continuar checkout.',
    },
    {
      id: 'client.help',
      label: 'Ajuda',
      route: '/help',
      phase: 'v1',
      status: 'ready',
      purpose: 'FAQ estatico com links para wallet, pedidos e suporte.',
    },
    {
      id: 'client.profile',
      label: 'Perfil',
      route: '/profile',
      phase: 'v1',
      status: 'ready',
      purpose: 'Manter dados basicos do comprador para suporte e compra.',
    },
  ],
  PRODUCER: [
    {
      id: 'producer.dashboard',
      label: 'Dashboard',
      route: '/producer',
      phase: 'v1',
      status: 'ready',
      purpose: 'Acompanhar operacao basica dos eventos proprios.',
    },
    {
      id: 'producer.events',
      label: 'Meus eventos',
      route: '/producer',
      phase: 'v1',
      status: 'ready',
      purpose: 'Criar, editar e acompanhar eventos enviados para aprovacao.',
    },
    {
      id: 'producer.event_hub',
      label: 'Centro do evento',
      route: '/producer/events/[id]',
      phase: 'v1',
      status: 'ready',
      purpose: 'Resumo operacional: vendas, lotes, compradores e atalhos.',
    },
    {
      id: 'producer.lots',
      label: 'Lotes',
      route: '/producer/events/[id]/lots',
      phase: 'v1',
      status: 'ready',
      purpose: 'Criar, editar, pausar lotes e ajustar estoque.',
    },
    {
      id: 'producer.sales',
      label: 'Vendas',
      route: '/producer/sales',
      phase: 'v1',
      status: 'ready',
      purpose: 'Ver pedidos pagos, tickets emitidos e receita bruta.',
    },
    {
      id: 'producer.participants',
      label: 'Participantes',
      route: '/producer/participants',
      phase: 'v1',
      status: 'ready',
      purpose: 'Consultar compradores e tickets reais, nao RSVP.',
    },
    {
      id: 'producer.checkin',
      label: 'Check-in',
      route: '/producer/checkin',
      phase: 'v1',
      status: 'ready',
      purpose: 'Validar QR Code e resolver entrada manualmente.',
    },
  ],
  ADMIN: [
    {
      id: 'admin.overview',
      label: 'Visao geral',
      route: '/admin',
      phase: 'v1',
      status: 'partial',
      purpose: 'Monitorar risco operacional e filas criticas.',
    },
    {
      id: 'admin.producers',
      label: 'Produtores',
      route: '/admin',
      phase: 'v1',
      status: 'partial',
      purpose: 'Aprovar ou suspender quem pode vender.',
    },
    {
      id: 'admin.events',
      label: 'Eventos',
      route: '/admin',
      phase: 'v1',
      status: 'ready',
      purpose: 'Aprovar, rejeitar e moderar eventos.',
    },
    {
      id: 'admin.orders',
      label: 'Pedidos',
      route: '/admin',
      phase: 'v1',
      status: 'partial',
      purpose: 'Consultar pedidos para suporte e conciliacao.',
    },
    {
      id: 'admin.tickets',
      label: 'Tickets',
      route: '/admin',
      phase: 'v1',
      status: 'partial',
      purpose: 'Consultar ingresso real, status e QR/check-in.',
    },
    {
      id: 'admin.payments',
      label: 'Pagamentos',
      route: '/admin',
      phase: 'v1',
      status: 'partial',
      purpose: 'Monitorar provider, webhook e status financeiro simples.',
    },
    {
      id: 'admin.users',
      label: 'Usuarios',
      route: '/admin',
      phase: 'v1',
      status: 'partial',
      purpose: 'Gerenciar contas, roles e bloqueios.',
    },
    {
      id: 'admin.checkins',
      label: 'Check-ins',
      route: '/admin',
      phase: 'v1',
      status: 'partial',
      purpose: 'Auditar entrada e resolver incidentes de portaria.',
    },
  ],
}

export const V1_PRIMARY_NAV: V1NavItem[] = [
  { label: 'Explorar', href: '/', roles: ['CLIENT', 'PRODUCER', 'ADMIN'], screenId: 'client.explore' },
  { label: 'Ingressos', href: '/wallet', roles: ['CLIENT', 'PRODUCER', 'ADMIN'], screenId: 'client.tickets' },
  { label: 'Pedidos', href: '/orders', roles: ['CLIENT', 'PRODUCER', 'ADMIN'], screenId: 'client.orders' },
  { label: 'Ajuda', href: '/help', roles: ['CLIENT', 'PRODUCER', 'ADMIN'], screenId: 'client.help' },
  { label: 'Perfil', href: '/profile', roles: ['CLIENT', 'PRODUCER', 'ADMIN'], screenId: 'client.profile' },
  { label: 'Produtor', href: '/producer', roles: ['PRODUCER'], screenId: 'producer.dashboard' },
  { label: 'Admin', href: '/admin', roles: ['ADMIN'], screenId: 'admin.overview' },
]

export const V1_OUT_OF_SCOPE = [
  'chat',
  'feed social',
  'app nativo',
  'split/payout',
  'kyc automatizado',
  'modo offline complexo',
  'dashboard financeiro avancado',
  'notificacoes push',
] as const

export const V1_LAUNCH_GATES = [
  'Migrations/RPC aplicadas para order, reservation, ticket e check-in.',
  'Pagamento test mode fecha pending -> paid -> ticket emitido.',
  'Ticket e QR Code sao a fonte real de check-in.',
  'Admin consulta pedidos, tickets, pagamentos, usuarios e check-ins.',
  'Produtor consulta vendas, participantes e faz check-in.',
  'Cliente consulta pedidos, ingressos e perfil pelo celular.',
] as const

export function getV1NavForRole(role?: V1Role | null) {
  const safeRole = role || 'CLIENT'
  return V1_PRIMARY_NAV.filter((item) => item.roles.includes(safeRole))
}
