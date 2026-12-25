-- The gems shop: what gems buy, and taking gems back after a refund
-- (Harry, 24 Dec 2026: "this needs sorting", about having no way to pay).
--
-- RUN THIS BEFORE THE STRIPE KEYS GO INTO VERCEL. Needs star_wallet.sql
-- (already live). Run in the Supabase SQL Editor. Idempotent: safe to re-run.
--
--   1. The paid items. The game knows what each one does (lib/star/gemShop.ts);
--      the price is read from HERE. To change a price, update gem_price.
--   2. A fix: with star_wallet.sql alone, SPENDING gems always fails ("violates
--      check constraint star_wallet_gems_not_negative"), because Postgres
--      checks the row it was about to insert before it updates the old one.
--      Found 25 Dec 2026 on a test database. Nobody had gems yet.
--   3. revoke_gems(): SERVICE ROLE ONLY. A refund or a card dispute takes the
--      gems of that one payment back. If some were already spent, the newest
--      things bought since that payment go too, until the shortfall is covered.

INSERT INTO star_paid_items (item_id, name, kind, gem_price) VALUES
  ('recovery-ice-bath',    'Ice bath',          'recovery', 350),
  ('recovery-physio',      'Own physio',        'recovery', 350),
  ('recovery-sleep-coach', 'Sleep coach',       'recovery', 350),
  ('golden-pass',          'Golden Pass',       'pass',     600),
  ('look-sprint',          'The Sprint',        'look',     120),
  ('look-arc',             'The Arc',           'look',     200),
  ('look-fk-power-stance', 'Power Stance',      'look',     200),
  ('look-fk-calm-curl',    'The Calm Curl',     'look',     200),
  ('look-celeb-roar',      'Roar',              'look',     120),
  ('look-celeb-knee-slide','Knee Slide',        'look',     200)
ON CONFLICT (item_id) DO NOTHING;

-- The balance follows the ledger: make sure the row is there, then add to it.
CREATE OR REPLACE FUNCTION star_wallet_apply_ledger()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO star_wallet (user_id, gems, updated_at) VALUES (NEW.user_id, 0, now())
  ON CONFLICT (user_id) DO NOTHING;
  UPDATE star_wallet SET gems = gems + NEW.delta, updated_at = now() WHERE user_id = NEW.user_id;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION revoke_gems(p_purchase_key TEXT)
RETURNS JSONB
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_buy   star_wallet_ledger%ROWTYPE;
  v_gems  BIGINT;
  v_take  BIGINT;
  v_short BIGINT;
  v_ent   RECORD;
  v_items TEXT[] := '{}';
BEGIN
  IF auth.role() IN ('anon', 'authenticated') THEN
    RAISE EXCEPTION 'revoke_gems is for the server only';
  END IF;

  SELECT * INTO v_buy FROM star_wallet_ledger WHERE idem_key = p_purchase_key AND reason = 'purchase';
  IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'error', 'no-such-purchase'); END IF;

  -- Lock the wallet, so a spend and this can't pass each other.
  SELECT gems INTO v_gems FROM star_wallet WHERE user_id = v_buy.user_id FOR UPDATE;
  v_gems := COALESCE(v_gems, 0);

  -- Done already (the store sends the same message more than once).
  IF EXISTS (SELECT 1 FROM star_wallet_ledger WHERE idem_key = 'refund:' || p_purchase_key) THEN
    RETURN jsonb_build_object('ok', true, 'replay', true, 'gems', v_gems);
  END IF;

  v_take  := LEAST(v_buy.delta, v_gems);
  v_short := v_buy.delta - v_take;

  IF v_short > 0 THEN
    FOR v_ent IN
      SELECT e.item_id, -l.delta AS cost
      FROM star_entitlements e JOIN star_wallet_ledger l ON l.id = e.ledger_id
      WHERE e.user_id = v_buy.user_id AND e.source = 'gems' AND l.id > v_buy.id
      ORDER BY l.id DESC
    LOOP
      EXIT WHEN v_short <= 0;
      DELETE FROM star_entitlements WHERE user_id = v_buy.user_id AND item_id = v_ent.item_id;
      v_items := v_items || v_ent.item_id;
      v_short := v_short - v_ent.cost;
    END LOOP;
  END IF;

  -- One row always marks the refund as done. With no gems left to take it is
  -- a +1 / -1 pair, because a ledger row can't be zero.
  IF v_take > 0 THEN
    INSERT INTO star_wallet_ledger (user_id, delta, reason, idem_key)
    VALUES (v_buy.user_id, -v_take, 'refund', 'refund:' || p_purchase_key);
  ELSE
    INSERT INTO star_wallet_ledger (user_id, delta, reason, idem_key)
    VALUES (v_buy.user_id, 1, 'correction', 'refund-pair:' || p_purchase_key);
    INSERT INTO star_wallet_ledger (user_id, delta, reason, idem_key)
    VALUES (v_buy.user_id, -1, 'refund', 'refund:' || p_purchase_key);
  END IF;

  RETURN jsonb_build_object('ok', true, 'taken', v_take, 'items', to_jsonb(v_items),
    'gems', COALESCE((SELECT gems FROM star_wallet WHERE user_id = v_buy.user_id), 0));
END $$;

REVOKE ALL ON FUNCTION revoke_gems(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION revoke_gems(TEXT) TO service_role;

-- Check it: 10 rows, and the last one false.
-- SELECT item_id, name, gem_price FROM star_paid_items WHERE kind IN ('recovery','pass','look') ORDER BY kind, gem_price;
-- SELECT has_function_privilege('authenticated', 'revoke_gems(text)', 'EXECUTE');
