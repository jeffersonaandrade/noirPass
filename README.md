# VelvetPass

Plataforma de descoberta e venda de ingressos.

## Getting Started

```bash
npm install
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

## Variáveis de ambiente

Copie `.env.local` e configure:

- `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- `JWT_SECRET` (obrigatório em produção)
- `PAYMENT_PROVIDER` — `stripe`, `mercadopago` ou `asaas` (opcional, default `stripe`)
- `NEXT_PUBLIC_APP_URL` — URL base para redirects de checkout (ex: `http://localhost:3000`)
- `NEXT_PUBLIC_ENABLE_DEMO_LOGIN` — `true` apenas em dev/staging para exibir contas demo no login (padrão: oculto)
- `MERCADOPAGO_ACCESS_TOKEN` — sandbox/produção MP
- `STRIPE_SECRET_KEY` — sandbox/produção Stripe
- `STRIPE_WEBHOOK_SECRET`, `MERCADOPAGO_WEBHOOK_SECRET` — validação de webhooks
- `RESEND_API_KEY`, `EMAIL_FROM` — emails transacionais (opcional)

## Schema Supabase — Marketplace V1

**Fonte de verdade:** migrations versionadas em [`supabase/migrations/`](supabase/migrations/), aplicadas **nesta ordem**:

| # | Arquivo | Conteúdo |
|---|---------|----------|
| 1 | [`20260523120000_marketplace_base_schema.sql`](supabase/migrations/20260523120000_marketplace_base_schema.sql) | Enums, `ticket_types`, `orders`, `order_items`, `tickets`, `ticket_reservations`, `checkin_logs`, `webhook_events`, índices, backfill legado |
| 2 | [`20260524120000_marketplace_rpc_functions.sql`](supabase/migrations/20260524120000_marketplace_rpc_functions.sql) | RPCs transacionais |
| 3 | [`20260525120000_order_events.sql`](supabase/migrations/20260525120000_order_events.sql) | `order_events` + extensão de `webhook_events` |

**Pré-requisito:** tabelas core do app (`users`, `events`, `attendances`) já existentes no projeto Supabase.

Aplicar via Supabase CLI:

```bash
supabase db push
```

Ou copiar cada arquivo no **SQL Editor** do Supabase, **na ordem acima**.

> O bloco SQL abaixo é referência histórica; em caso de divergência, prevalece a migration versionada.

<details>
<summary>Referência SQL (legado — preferir migrations)</summary>

```sql
-- Ver supabase/migrations/20260523120000_marketplace_base_schema.sql
```

</details>

## Funções RPC transacionais (Sprint 2)

**Source of truth:** [`supabase/migrations/20260524120000_marketplace_rpc_functions.sql`](supabase/migrations/20260524120000_marketplace_rpc_functions.sql)

Aplique via Supabase CLI (`supabase db push`) ou copie o conteúdo da migration no **SQL Editor** após as tabelas marketplace acima.

Funções incluídas:
- `create_order_with_reservations`
- `mark_order_paid_and_emit_tickets`
- `checkin_ticket`

## Trilha auditável — `order_events` (Sprint 3)

**Source of truth:** [`supabase/migrations/20260525120000_order_events.sql`](supabase/migrations/20260525120000_order_events.sql)

Aplique após as tabelas marketplace e RPC. A tabela `order_events` é **append-only** — histórico imutável de transições de pedido (dado de negócio, não log efêmero).

Regra: **nunca** atualizar `orders.status` fora de [`OrderService`](services/order.service.ts) (`transitionOrderStatus`) ou RPCs versionadas em `supabase/migrations/`.

**Limitação técnica V1:** mutação de status e append em `order_events` não ocorrem na mesma transação de banco. Mitigação: `assertAvailable()` antes da transição; `appendFinancial()` após mutação (falha em produção se insert falhar). Se append falhar após update, o pedido pode ficar sem timeline — requer intervenção manual.

Catálogo V1 (tipos principais): `ORDER_CREATED`, `PAYMENT_INTENT_CREATED`, `PIX_QR_GENERATED`, `WEBHOOK_RECEIVED`, `PAYMENT_CONFIRMED`, `ORDER_PAID`, `TICKETS_EMITTED`, `ORDER_CANCELLED`, `ORDER_REFUNDED`, `REFUND_COMPLETED`, `SYNC_PAYMENT_ADMIN`.

API de timeline: `GET /api/orders/[id]/events` (ADMIN, produtor dono do evento ou comprador do pedido).

A migration também amplia `webhook_events` com `raw_payload`, `headers_json`, `signature_valid` e `order_id`.

## Operação do comprador (V1)

Rotas mobile-first para pós-compra (JWT autenticado):

| Rota | API | Descrição |
|------|-----|-----------|
| `/wallet` | `GET /api/tickets` | Lista ingressos emitidos |
| `/tickets/[code]` | `GET /api/tickets/[code]` | QR dedicado, código copiável, evento e status |
| `/orders` | `GET /api/orders` | Histórico de pedidos |
| `/orders/[id]` | `GET /api/orders/[id]` | Detalhe com itens, pagamento e tickets (se `paid`) |
| `/help` | — | FAQ estático com links para wallet e pedidos |

## Operação do produtor (V1)

Rotas operacionais (JWT `PRODUCER`, fonte: `orders` + `tickets` + `checkin_logs` — **sem** `attendances`/RSVP):

| Rota | API | Descrição |
|------|-----|-----------|
| `/producer` | — | Dashboard e lista de eventos |
| `/producer/events/[id]` | `GET /api/events/[id]/sales`, `ticket-types?all=1`, `producer/participants` | Hub operacional por evento |
| `/producer/events/[id]/lots` | `GET/POST ticket-types`, `PATCH /api/ticket-types/[id]` | Criar, editar e pausar lotes |
| `/producer/sales` | `GET /api/producer/sales` | Pedidos, receita, lotes; filtros `q`, `event_id`, paginação |
| `/producer/participants` | `GET /api/producer/participants` | Tickets emitidos e status de portaria |
| `/producer/checkin?event_id=` | `POST /api/events/[id]/checkin` | Scanner/manual por evento aprovado |

Check-in inline também disponível em `/events/[id]#checkin` para produtor/admin.

**Scanner:** UI de câmera ([`QrScanner.tsx`](components/Tickets/QrScanner.tsx)) envia `method: 'camera'`; digitação manual envia `method: 'manual'`. Ambos registrados em `checkin_logs` para auditoria.

## Pré-produção (cliente real)

1. Aplicar migrations Supabase (seção acima).
2. `NEXT_PUBLIC_ENABLE_DEMO_LOGIN` **não** definido ou `false` em produção.
3. Home sem fallback de eventos fictícios — catálogo vem só da API.
4. Testar no celular: `/tickets/[code]` (QR grande), `/producer/checkin` (câmera + permissões HTTPS).
5. Revisar `/terms` e `/privacy` com assessoria jurídica antes de cobrança em produção.

## Fluxos principais

1. **RSVP** — `POST /api/attendances/events/:id/attend` (JWT, só `INTERESTED`)
2. **Compra** — `GET ticket-types` → `POST /orders` → `confirm-free` (grátis) ou `pay` (Pix/cartão)
3. **Webhook** — `POST /api/webhooks/payments` (idempotente)
4. **Wallet** — `GET /api/tickets`
5. **Check-in** — `POST /api/events/:id/checkin` (tickets + fallback legado)

## Scripts

```bash
npm run type-check
npm run test:e2e
```

## Supabase local + E2E

Ambiente determinístico para rodar a suíte Playwright completa (incluindo os testes que dependem de banco), sem tocar em dados reais.

**Pré-requisitos:** Docker em execução + [Supabase CLI](https://supabase.com/docs/guides/cli) instalada.

```bash
# 1. Subir o stack local (Postgres, API, Studio)
supabase start

# 2. Aplicar todas as migrations em ordem (core → marketplace → RPCs → order_events)
supabase db reset

# 3. Apontar .env.local para o stack local (valores em `supabase status`):
#    SUPABASE_URL=http://127.0.0.1:54321
#    SUPABASE_ANON_KEY=<anon key local>
#    SUPABASE_SERVICE_ROLE_KEY=<service_role key local>

# 4. Popular dados E2E (usuários demo, eventos, lotes, pedido pago, tickets)
npm run seed:e2e

# 5. Rodar a aplicação e a suíte
npm run dev
npx playwright test --project=chromium
```

Migrations em [`supabase/migrations/`](supabase/migrations/):

| Ordem | Arquivo | Conteúdo |
|-------|---------|----------|
| 1 | `20260522120000_core_app_schema.sql` | `users`, `events`, `attendances`, `favorites`, `comments`, `reviews` |
| 2 | `20260523120000_marketplace_base_schema.sql` | Tabelas marketplace |
| 3 | `20260524120000_marketplace_rpc_functions.sql` | RPCs transacionais |
| 4 | `20260525120000_order_events.sql` | Timeline de pedidos |
| 5 | `20260526120000_public_grants.sql` | Grants para roles Supabase local (anon/authenticated/service_role) |

O seed ([`scripts/seed-e2e.ts`](scripts/seed-e2e.ts)) é idempotente, prefixa dados com `[E2E]` e **aborta se `SUPABASE_URL` não for local** — nunca roda contra projeto remoto. Cria: `client/producer/admin@eventapp.com` (UUIDs v4 válidos), evento grátis e pago aprovados, lotes, pedido pago com 2 tickets (1 válido para check-in, 1 usado com `checkin_log`).

Se a porta 3000 estiver ocupada por outro app, defina `E2E_BASE_URL` (ex.: `http://localhost:3001`) — o [`playwright.config.ts`](playwright.config.ts) deriva a porta do servidor a partir dela.

### Relatorio E2E (gate V1 - 2026-06-12)

Ultima rodada consolidada (`npx playwright test --project=chromium`, Supabase local + seed):

| Metrica | Valor |
|---------|-------|
| Total | 125 |
| Passed | 116 |
| Failed | 0 |
| Skipped | 7 |
| Flaky (passou no retry) | 2 |

**Skips documentados (nao bloqueiam V1):**

| Spec | Motivo |
|------|--------|
| `admin.spec.ts` (2x) | Aprovar/rejeitar evento pendente - skip se nao houver PENDING no banco |
| `legacy/checkin-rsvp.spec.ts` (2x) | Legado RSVP - /api/attendances fora do escopo V1 marketplace |
| `legacy/interactions.spec.ts` (2x) | Reviews dependem de RSVP confirmado (legado) |
| `responsive.spec.ts` (1x) | Menu hamburguer - skip condicional se header nao renderiza |

**Decisao de produto:** V1 marketplace = orders -> tickets -> check-in. RSVP via /api/attendances permanece legado (tests/e2e/legacy/).

### Estrutura da suite

```
tests/e2e/
  v1/
  legacy/
  helpers/
  *.spec.ts
```

### Cobertura V1 por papel

| Area | Spec | Cobertura |
|------|------|-----------|
| CLIENT | v1/v1-client-free-purchase.spec.ts | Order gratis -> confirm-free -> wallet/QR/orders UI |
| PRODUCER | v1/v1-producer-ops.spec.ts | Hub evento, lotes, vendas, participantes |
| ADMIN | v1/v1-admin-ops.spec.ts | Aprovacao, visao admin |
| CHECK-IN | v1/v1-ticket-checkin.spec.ts | Ticket real (orders/tickets), nao RSVP |
| PAYMENT | v1/v1-payment-webhook.spec.ts | Webhook HMAC -> paid -> tickets -> order_events |
| AUTH/SECURITY | v1/v1-auth.spec.ts, v1/v1-security.spec.ts | Login demo, RBAC, tokens |

**Proximo gate E2E:** v1/v1-client-paid-purchase.spec.ts (checkout -> webhook -> wallet -> check-in).


## Logging e LGPD

O projeto usa um logger estruturado próprio (JSON no stdout), sem dependências externas.

### Módulos

| Arquivo | Função |
|---------|--------|
| `lib/logger.ts` | Logger com níveis `debug`, `info`, `warn`, `error` |
| `lib/log-redact.ts` | Sanitização automática de PII antes de logar |
| `lib/errors.ts` | Erros tipados (`AppError`) com código e status HTTP |
| `lib/handle-api-error.ts` | Mapeamento central de erros para respostas HTTP seguras |
| `lib/webhook-verify.ts` | Validação de assinatura de webhooks (stub + HMAC quando secrets existirem) |
| `lib/get-api-error-message.ts` | Helper client-side para extrair mensagens de erro da API |

### Campos permitidos nos logs

- IDs: `userId`, `orderId`, `eventId`, `requestId`
- Metadados operacionais: `module`, `operation`, `code`, `httpStatus`, `provider`, `status`
- Erros sanitizados: `errorName`, `errorMessage`, `dbCode` (sem payload bruto)

### Campos **proibidos** (redigidos automaticamente)

`email`, `password`, `telefone`, `data_nascimento`, `token`, `authorization`, `cpf`, `pix_copy_paste`, `name`, `nome`

### Como investigar bugs

1. Busque no stdout por `requestId` (header `x-request-id` na resposta)
2. Filtre por `operation` (ex: `createPaymentIntent`, `processPaymentWebhook`)
3. Filtre por `code` (ex: `PAYMENT_PROVIDER_ERROR`, `WEBHOOK_INVALID`)

Exemplo de log:

```json
{
  "level": "error",
  "message": "mercadopago payment failed",
  "timestamp": "2026-05-24T12:00:00.000Z",
  "context": {
    "module": "PaymentService",
    "operation": "createMercadoPagoIntent",
    "orderId": "uuid-do-pedido",
    "code": "PAYMENT_PROVIDER_ERROR"
  }
}
```

### Variáveis de ambiente (webhooks)

- `STRIPE_WEBHOOK_SECRET` — validação HMAC Stripe
- `MERCADOPAGO_WEBHOOK_SECRET` — validação Mercado Pago

Sem secrets configurados: em **development** a validação é ignorada (com `warn` no log); em **production** webhooks são rejeitados.

### Retenção sugerida

- Logs operacionais: 30–90 dias
- Logs de pagamento/auditoria: conforme política interna (obrigações legais)

