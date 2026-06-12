-- Trilha B: timeline auditável de pedidos (dado de negócio, append-only)

CREATE TABLE IF NOT EXISTS order_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  source TEXT NOT NULL,
  provider TEXT,
  provider_event_id TEXT,
  status_before TEXT,
  status_after TEXT,
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_events_order ON order_events(order_id, created_at);
CREATE INDEX IF NOT EXISTS idx_order_events_type ON order_events(event_type);

CREATE UNIQUE INDEX IF NOT EXISTS idx_order_events_dedupe
  ON order_events(order_id, event_type, provider_event_id)
  WHERE provider_event_id IS NOT NULL;

-- Ampliar webhook_events para prova bruta do gateway
ALTER TABLE webhook_events ADD COLUMN IF NOT EXISTS order_id UUID REFERENCES orders(id) ON DELETE SET NULL;
ALTER TABLE webhook_events ADD COLUMN IF NOT EXISTS raw_payload TEXT;
ALTER TABLE webhook_events ADD COLUMN IF NOT EXISTS headers_json JSONB;
ALTER TABLE webhook_events ADD COLUMN IF NOT EXISTS signature_valid BOOLEAN;
ALTER TABLE webhook_events ADD COLUMN IF NOT EXISTS signature_header TEXT;

CREATE INDEX IF NOT EXISTS idx_webhook_events_order ON webhook_events(order_id);
