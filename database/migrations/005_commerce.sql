CREATE TABLE karigar.custody_receipts (
  listing_slug text PRIMARY KEY REFERENCES karigar.demo_stock,
  condition_note text NOT NULL CHECK (length(condition_note) > 0),
  reference text NOT NULL UNIQUE
);
CREATE TABLE karigar.option_sets (
  listing_slug text PRIMARY KEY REFERENCES karigar.listings,
  approved_by uuid NOT NULL REFERENCES karigar.accounts,
  approved_at timestamptz NOT NULL,
  rules jsonb NOT NULL
);
CREATE TABLE karigar.committed_slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_slug text NOT NULL REFERENCES karigar.option_sets,
  maker_id uuid NOT NULL REFERENCES karigar.accounts,
  count integer NOT NULL CHECK (count BETWEEN 1 AND 5),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT now() + interval '7 days'
);
CREATE TABLE karigar.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_slug text NOT NULL REFERENCES karigar.listings,
  piece_slug text NOT NULL,
  maker_slug text NOT NULL,
  buyer_id uuid NOT NULL REFERENCES karigar.accounts,
  kind karigar.offer_type NOT NULL CHECK (kind <> 'commission'),
  state text NOT NULL CHECK (state IN ('held','pending','invited','rejected','expired','released','paid','preparing','packed','dispatched','delivered')),
  until_at timestamptz,
  committed_slot uuid REFERENCES karigar.committed_slots,
  request_key uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (listing_slug, kind) REFERENCES karigar.listings(slug, type),
  FOREIGN KEY (piece_slug, maker_slug) REFERENCES karigar.pieces(slug, maker_slug),
  UNIQUE (buyer_id, request_key),
  CHECK ((state IN ('held','pending','invited')) = (until_at IS NOT NULL)),
  CHECK (committed_slot IS NULL OR kind = 'made_for_you')
);
CREATE UNIQUE INDEX one_active_exact_piece ON karigar.orders(piece_slug)
  WHERE kind IN ('store','artisan') AND state NOT IN ('expired','rejected','released');
CREATE INDEX commerce_buyer ON karigar.orders(buyer_id, created_at DESC);
CREATE INDEX commerce_maker ON karigar.orders(maker_slug, created_at DESC);
CREATE TABLE karigar.order_snapshots (
  order_id uuid REFERENCES karigar.orders,
  revision integer CHECK (revision >= 1),
  payload jsonb NOT NULL,
  accepted_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(order_id, revision)
);
CREATE TABLE karigar.order_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id uuid NOT NULL REFERENCES karigar.orders,
  actor_id uuid REFERENCES karigar.accounts,
  event text NOT NULL,
  detail jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE karigar.order_changes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES karigar.orders,
  payload jsonb NOT NULL,
  state text NOT NULL DEFAULT 'pending' CHECK (state IN ('pending','offered','rejected','accepted','withdrawn')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX one_open_order_change ON karigar.order_changes(order_id) WHERE state IN ('pending','offered');
CREATE TABLE karigar.order_payouts (
  order_id uuid PRIMARY KEY REFERENCES karigar.orders,
  amount_minor integer NOT NULL CHECK (amount_minor >= 0),
  reference text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE karigar.order_help (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES karigar.orders,
  category text NOT NULL CHECK (category IN ('damage','wrong-item','non-delivery','scope','other')),
  detail text NOT NULL CHECK (length(detail) BETWEEN 1 AND 1200),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER custody_immutable BEFORE UPDATE OR DELETE ON karigar.custody_receipts FOR EACH ROW EXECUTE FUNCTION karigar.reject_change();
CREATE TRIGGER options_immutable BEFORE UPDATE OR DELETE ON karigar.option_sets FOR EACH ROW EXECUTE FUNCTION karigar.reject_change();
CREATE TRIGGER slots_immutable BEFORE UPDATE OR DELETE ON karigar.committed_slots FOR EACH ROW EXECUTE FUNCTION karigar.reject_change();
CREATE TRIGGER snapshots_immutable BEFORE UPDATE OR DELETE ON karigar.order_snapshots FOR EACH ROW EXECUTE FUNCTION karigar.reject_change();
CREATE TRIGGER order_events_immutable BEFORE UPDATE OR DELETE ON karigar.order_events FOR EACH ROW EXECUTE FUNCTION karigar.reject_change();
CREATE TRIGGER payouts_immutable BEFORE UPDATE OR DELETE ON karigar.order_payouts FOR EACH ROW EXECUTE FUNCTION karigar.reject_change();
CREATE TRIGGER changes_content_immutable BEFORE UPDATE OF id,order_id,payload,created_at OR DELETE ON karigar.order_changes FOR EACH ROW EXECUTE FUNCTION karigar.reject_change();
CREATE TRIGGER orders_identity_immutable BEFORE UPDATE OF id,listing_slug,piece_slug,maker_slug,buyer_id,kind,committed_slot,request_key,created_at OR DELETE ON karigar.orders FOR EACH ROW EXECUTE FUNCTION karigar.reject_change();
