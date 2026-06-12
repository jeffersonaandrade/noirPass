-- Marketplace RPC functions (VelvetPass V1)
-- Requires: orders, order_items, ticket_types, ticket_reservations, tickets, checkin_logs

-- Criar pedido + itens + reservas atomicamente
CREATE OR REPLACE FUNCTION create_order_with_reservations(
  p_user_id UUID,
  p_event_id UUID,
  p_idempotency_key UUID,
  p_items JSONB,
  p_total_cents INTEGER
) RETURNS JSONB
LANGUAGE plpgsql
AS $$
DECLARE
  v_order_id UUID;
  v_item JSONB;
  v_ticket_type_id UUID;
  v_quantity INTEGER;
  v_available INTEGER;
  v_expires_at TIMESTAMPTZ := NOW() + INTERVAL '15 minutes';
BEGIN
  SELECT id INTO v_order_id FROM orders WHERE idempotency_key = p_idempotency_key;
  IF v_order_id IS NOT NULL THEN
    RETURN (SELECT to_jsonb(o) FROM orders o WHERE o.id = v_order_id);
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_ticket_type_id := (v_item->>'ticket_type_id')::UUID;
    v_quantity := (v_item->>'quantity')::INTEGER;

    SELECT tt.quantity_total - tt.quantity_sold - COALESCE(
      (SELECT SUM(tr.quantity) FROM ticket_reservations tr
       WHERE tr.ticket_type_id = tt.id AND tr.status = 'RESERVED' AND tr.expires_at > NOW()), 0
    ) INTO v_available
    FROM ticket_types tt
    WHERE tt.id = v_ticket_type_id
    FOR UPDATE;

    IF v_available IS NULL OR v_available < v_quantity THEN
      RAISE EXCEPTION 'Estoque insuficiente';
    END IF;
  END LOOP;

  INSERT INTO orders (user_id, event_id, status, total_cents, idempotency_key)
  VALUES (p_user_id, p_event_id, 'pending', p_total_cents, p_idempotency_key)
  RETURNING id INTO v_order_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    INSERT INTO order_items (order_id, ticket_type_id, quantity, unit_price_cents)
    VALUES (
      v_order_id,
      (v_item->>'ticket_type_id')::UUID,
      (v_item->>'quantity')::INTEGER,
      (v_item->>'unit_price_cents')::INTEGER
    );

    INSERT INTO ticket_reservations (user_id, ticket_type_id, quantity, status, expires_at, order_id)
    VALUES (
      p_user_id,
      (v_item->>'ticket_type_id')::UUID,
      (v_item->>'quantity')::INTEGER,
      'RESERVED',
      v_expires_at,
      v_order_id
    );
  END LOOP;

  RETURN (SELECT to_jsonb(o) FROM orders o WHERE o.id = v_order_id);
END;
$$;

-- Marcar pago + emitir tickets atomicamente
CREATE OR REPLACE FUNCTION mark_order_paid_and_emit_tickets(
  p_order_id UUID,
  p_payment_provider TEXT,
  p_payment_external_id TEXT
) RETURNS JSONB
LANGUAGE plpgsql
AS $$
DECLARE
  v_order orders%ROWTYPE;
  v_item RECORD;
  v_ticket_id UUID;
  v_tickets JSONB := '[]'::JSONB;
BEGIN
  UPDATE orders SET
    status = 'paid',
    payment_provider = p_payment_provider,
    payment_external_id = p_payment_external_id,
    paid_at = NOW()
  WHERE id = p_order_id AND status = 'pending'
  RETURNING * INTO v_order;

  IF NOT FOUND THEN
    SELECT * INTO v_order FROM orders WHERE id = p_order_id;
    IF v_order.status = 'paid' THEN
      SELECT COALESCE(jsonb_agg(to_jsonb(t)), '[]'::JSONB) INTO v_tickets
      FROM tickets t WHERE t.order_id = p_order_id;
      RETURN jsonb_build_object('order', to_jsonb(v_order), 'tickets', v_tickets);
    END IF;
    RAISE EXCEPTION 'Pedido não encontrado ou não pendente';
  END IF;

  UPDATE ticket_reservations SET status = 'CONVERTED'
  WHERE order_id = p_order_id AND status = 'RESERVED';

  FOR v_item IN SELECT * FROM order_items WHERE order_id = p_order_id
  LOOP
    FOR i IN 1..v_item.quantity LOOP
      INSERT INTO tickets (order_id, ticket_type_id, event_id, owner_user_id, code, status)
      VALUES (p_order_id, v_item.ticket_type_id, v_order.event_id, v_order.user_id, uuid_generate_v4(), 'valid')
      RETURNING id INTO v_ticket_id;
    END LOOP;

    UPDATE ticket_types SET quantity_sold = quantity_sold + v_item.quantity
    WHERE id = v_item.ticket_type_id;
  END LOOP;

  SELECT COALESCE(jsonb_agg(to_jsonb(t)), '[]'::JSONB) INTO v_tickets
  FROM tickets t WHERE t.order_id = p_order_id;

  RETURN jsonb_build_object('order', to_jsonb(v_order), 'tickets', v_tickets);
END;
$$;

-- Check-in atômico
CREATE OR REPLACE FUNCTION checkin_ticket(
  p_event_id UUID,
  p_ticket_code UUID,
  p_scanned_by_user_id UUID,
  p_method checkin_method DEFAULT 'manual'
) RETURNS JSONB
LANGUAGE plpgsql
AS $$
DECLARE
  v_ticket tickets%ROWTYPE;
  v_now TIMESTAMPTZ := NOW();
BEGIN
  UPDATE tickets SET status = 'used', checked_in_at = v_now
  WHERE code = p_ticket_code
    AND event_id = p_event_id
    AND status = 'valid'
  RETURNING * INTO v_ticket;

  IF NOT FOUND THEN
    IF EXISTS (SELECT 1 FROM tickets WHERE code = p_ticket_code AND status = 'used') THEN
      RAISE EXCEPTION 'Ingresso já utilizado';
    END IF;
    RAISE EXCEPTION 'Ingresso não encontrado';
  END IF;

  INSERT INTO checkin_logs (ticket_id, event_id, scanned_by_user_id, scanned_at, method)
  VALUES (v_ticket.id, p_event_id, p_scanned_by_user_id, v_now, p_method);

  RETURN to_jsonb(v_ticket);
END;
$$;
