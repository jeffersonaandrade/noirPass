-- Marketplace base schema (VelvetPass V1)
-- Requires: 20260522120000_core_app_schema.sql (users, events, attendances)
-- Apply before: 20260524120000_marketplace_rpc_functions.sql

-- Enums (idempotent)
DO $$ BEGIN
  CREATE TYPE order_status AS ENUM ('pending', 'paid', 'refunded', 'cancelled');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE ticket_status AS ENUM ('valid', 'used', 'cancelled');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE reservation_status AS ENUM ('RESERVED', 'EXPIRED', 'CONVERTED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE checkin_method AS ENUM ('manual', 'camera');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Lotes de ingresso
CREATE TABLE IF NOT EXISTS ticket_types (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  price_cents INTEGER NOT NULL DEFAULT 0,
  quantity_total INTEGER NOT NULL,
  quantity_sold INTEGER NOT NULL DEFAULT 0,
  sales_start TIMESTAMPTZ,
  sales_end TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Pedidos
CREATE TABLE IF NOT EXISTS orders (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE RESTRICT,
  status order_status NOT NULL DEFAULT 'pending',
  total_cents INTEGER NOT NULL DEFAULT 0,
  payment_provider TEXT,
  payment_external_id TEXT,
  idempotency_key UUID UNIQUE,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  ticket_type_id UUID NOT NULL REFERENCES ticket_types(id) ON DELETE RESTRICT,
  quantity INTEGER NOT NULL,
  unit_price_cents INTEGER NOT NULL
);

-- Ingressos
CREATE TABLE IF NOT EXISTS tickets (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
  ticket_type_id UUID NOT NULL REFERENCES ticket_types(id) ON DELETE RESTRICT,
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE RESTRICT,
  owner_user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  code UUID NOT NULL UNIQUE DEFAULT uuid_generate_v4(),
  status ticket_status NOT NULL DEFAULT 'valid',
  checked_in_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Reservas de estoque (concorrência Pix)
CREATE TABLE IF NOT EXISTS ticket_reservations (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ticket_type_id UUID NOT NULL REFERENCES ticket_types(id) ON DELETE CASCADE,
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL,
  status reservation_status NOT NULL DEFAULT 'RESERVED',
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Log de check-in
CREATE TABLE IF NOT EXISTS checkin_logs (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  ticket_id UUID NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  scanned_by_user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  scanned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  method checkin_method NOT NULL DEFAULT 'manual'
);

-- Webhooks idempotentes (colunas extras em 20260525120000_order_events.sql)
CREATE TABLE IF NOT EXISTS webhook_events (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  provider TEXT NOT NULL,
  external_id TEXT NOT NULL,
  payload JSONB,
  status TEXT NOT NULL DEFAULT 'processed',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(provider, external_id)
);

CREATE INDEX IF NOT EXISTS idx_ticket_types_event ON ticket_types(event_id);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_event ON orders(event_id);
CREATE INDEX IF NOT EXISTS idx_tickets_owner ON tickets(owner_user_id);
CREATE INDEX IF NOT EXISTS idx_tickets_event ON tickets(event_id);
CREATE INDEX IF NOT EXISTS idx_tickets_code ON tickets(code);
CREATE INDEX IF NOT EXISTS idx_reservations_expires ON ticket_reservations(expires_at) WHERE status = 'RESERVED';

-- Backfill legado: attendances CONFIRMED → orders/tickets gratuitos (no-op se attendances vazio)
INSERT INTO orders (user_id, event_id, status, total_cents, payment_provider, paid_at, idempotency_key)
SELECT DISTINCT ON (a.user_id, a.event_id)
  a.user_id, a.event_id, 'paid', 0, 'legacy_free', a.created_at, uuid_generate_v4()
FROM attendances a
WHERE a.status = 'CONFIRMED' AND a.ticket_code IS NOT NULL
ON CONFLICT DO NOTHING;

INSERT INTO ticket_types (event_id, name, price_cents, quantity_total, quantity_sold)
SELECT DISTINCT e.id, 'Ingresso Legado', 0, 10000, 0
FROM events e
JOIN attendances a ON a.event_id = e.id AND a.status = 'CONFIRMED'
WHERE NOT EXISTS (SELECT 1 FROM ticket_types tt WHERE tt.event_id = e.id);

INSERT INTO tickets (order_id, ticket_type_id, event_id, owner_user_id, code, status, checked_in_at)
SELECT
  o.id,
  tt.id,
  a.event_id,
  a.user_id,
  a.ticket_code::uuid,
  CASE WHEN a.checked_in THEN 'used'::ticket_status ELSE 'valid'::ticket_status END,
  CASE WHEN a.checked_in THEN a.created_at ELSE NULL END
FROM attendances a
JOIN orders o ON o.user_id = a.user_id AND o.event_id = a.event_id AND o.payment_provider = 'legacy_free'
JOIN LATERAL (
  SELECT id FROM ticket_types WHERE event_id = a.event_id LIMIT 1
) tt ON true
WHERE a.status = 'CONFIRMED' AND a.ticket_code IS NOT NULL
ON CONFLICT (code) DO NOTHING;
