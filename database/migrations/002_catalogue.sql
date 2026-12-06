CREATE TYPE karigar.offer_type AS ENUM ('store', 'artisan', 'made_for_you', 'commission');
CREATE TABLE karigar.regions (slug text PRIMARY KEY, name text NOT NULL);
CREATE TABLE karigar.crafts (slug text PRIMARY KEY, name text NOT NULL, summary text NOT NULL);
CREATE TABLE karigar.makers (
  slug text PRIMARY KEY,
  account_id uuid UNIQUE REFERENCES karigar.accounts,
  region_slug text NOT NULL REFERENCES karigar.regions,
  name text NOT NULL,
  biography text NOT NULL,
  featured boolean NOT NULL DEFAULT false,
  illustrative boolean NOT NULL DEFAULT true
);
CREATE TABLE karigar.maker_private (
  maker_slug text PRIMARY KEY REFERENCES karigar.makers,
  phone text,
  address text,
  payout_reference text,
  language text NOT NULL,
  channel text NOT NULL CHECK (channel IN ('studio', 'phone', 'mixed'))
);
CREATE TABLE karigar.maker_crafts (
  maker_slug text REFERENCES karigar.makers,
  craft_slug text REFERENCES karigar.crafts,
  PRIMARY KEY (maker_slug, craft_slug)
);
CREATE TABLE karigar.partnerships (
  maker_slug text PRIMARY KEY REFERENCES karigar.makers,
  approved_at timestamptz NOT NULL
);
CREATE TABLE karigar.assignments (
  coordinator_id uuid REFERENCES karigar.accounts,
  maker_slug text REFERENCES karigar.makers,
  PRIMARY KEY (coordinator_id, maker_slug)
);
CREATE FUNCTION karigar.assert_account_role() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE assigned_role karigar.account_role;
BEGIN
  IF TG_TABLE_NAME = 'makers' THEN
    IF NEW.account_id IS NULL THEN RETURN NEW; END IF;
    SELECT role INTO assigned_role FROM karigar.accounts WHERE id = NEW.account_id;
    IF assigned_role IS DISTINCT FROM 'artisan' THEN RAISE EXCEPTION 'Maker account must be artisan'; END IF;
  ELSIF TG_TABLE_NAME = 'assignments' THEN
    SELECT role INTO assigned_role FROM karigar.accounts WHERE id = NEW.coordinator_id;
    IF assigned_role IS DISTINCT FROM 'coordinator' THEN RAISE EXCEPTION 'Assignment requires coordinator'; END IF;
  ELSE
    SELECT role INTO assigned_role FROM karigar.accounts WHERE id = NEW.contributor_id;
    IF assigned_role IS DISTINCT FROM 'buyer' THEN RAISE EXCEPTION 'Contribution requires buyer'; END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER maker_role BEFORE INSERT OR UPDATE OF account_id ON karigar.makers
FOR EACH ROW EXECUTE FUNCTION karigar.assert_account_role();
CREATE TRIGGER coordinator_role BEFORE INSERT OR UPDATE OF coordinator_id ON karigar.assignments
FOR EACH ROW EXECUTE FUNCTION karigar.assert_account_role();
CREATE TRIGGER immutable_account_role BEFORE UPDATE OF role ON karigar.accounts
FOR EACH ROW WHEN (OLD.role IS DISTINCT FROM NEW.role) EXECUTE FUNCTION karigar.reject_change();

CREATE TABLE karigar.stories (
  slug text PRIMARY KEY,
  maker_slug text REFERENCES karigar.makers,
  craft_slug text REFERENCES karigar.crafts,
  region_slug text REFERENCES karigar.regions,
  title text NOT NULL,
  body text NOT NULL,
  attribution text NOT NULL,
  origin text NOT NULL CHECK (origin IN ('community', 'maker', 'karigar')),
  published boolean NOT NULL DEFAULT false,
  illustrative boolean NOT NULL DEFAULT true,
  FOREIGN KEY (maker_slug, craft_slug) REFERENCES karigar.maker_crafts
);
CREATE TABLE karigar.story_confirmations (
  story_slug text PRIMARY KEY REFERENCES karigar.stories,
  confirmed_at timestamptz NOT NULL
);
CREATE TABLE karigar.contributions (
  story_slug text PRIMARY KEY REFERENCES karigar.stories,
  contributor_id uuid NOT NULL REFERENCES karigar.accounts,
  private_contact_lead text,
  provenance text NOT NULL
);
CREATE TRIGGER contributor_role BEFORE INSERT OR UPDATE OF contributor_id ON karigar.contributions
FOR EACH ROW EXECUTE FUNCTION karigar.assert_account_role();
CREATE TABLE karigar.pieces (
  slug text PRIMARY KEY,
  maker_slug text NOT NULL REFERENCES karigar.makers,
  craft_slug text NOT NULL,
  title text NOT NULL,
  material text NOT NULL,
  dimensions text,
  summary text NOT NULL,
  illustrative boolean NOT NULL DEFAULT true,
  UNIQUE (slug, maker_slug),
  FOREIGN KEY (maker_slug, craft_slug) REFERENCES karigar.maker_crafts
);
CREATE TABLE karigar.listings (
  slug text PRIMARY KEY,
  piece_slug text NOT NULL,
  maker_slug text NOT NULL REFERENCES karigar.partnerships,
  type karigar.offer_type NOT NULL,
  published boolean NOT NULL DEFAULT false,
  UNIQUE (slug, type),
  FOREIGN KEY (piece_slug, maker_slug) REFERENCES karigar.pieces(slug, maker_slug)
);
CREATE TABLE karigar.listing_versions (
  listing_slug text REFERENCES karigar.listings,
  version integer CHECK (version > 0),
  price_minor integer CHECK (price_minor >= 0),
  terms text NOT NULL,
  approved_at timestamptz NOT NULL,
  PRIMARY KEY (listing_slug, version)
);
CREATE TRIGGER approved_terms_immutable BEFORE UPDATE OR DELETE ON karigar.listing_versions
FOR EACH ROW EXECUTE FUNCTION karigar.reject_change();
CREATE TABLE karigar.demo_stock (
  listing_slug text PRIMARY KEY,
  type karigar.offer_type NOT NULL DEFAULT 'store' CHECK (type = 'store'),
  received_at timestamptz NOT NULL,
  available boolean NOT NULL,
  FOREIGN KEY (listing_slug, type) REFERENCES karigar.listings(slug, type)
);

CREATE FUNCTION karigar.can_access_maker(target text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog AS $$
  SELECT karigar.actor_has_role('admin')
    OR (karigar.actor_has_role('artisan') AND EXISTS (
      SELECT 1 FROM karigar.makers WHERE slug = target AND account_id = karigar.actor_id()))
    OR (karigar.actor_has_role('coordinator') AND EXISTS (
      SELECT 1 FROM karigar.assignments WHERE maker_slug = target AND coordinator_id = karigar.actor_id()))
$$;
REVOKE ALL ON FUNCTION karigar.can_access_maker(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION karigar.can_access_maker(text) TO karigar_access;
ALTER TABLE karigar.makers ENABLE ROW LEVEL SECURITY;
ALTER TABLE karigar.contributions ENABLE ROW LEVEL SECURITY;
CREATE POLICY maker_scope ON karigar.makers FOR SELECT TO karigar_access
  USING (karigar.can_access_maker(slug));
CREATE POLICY contribution_scope ON karigar.contributions FOR SELECT TO karigar_access
  USING (karigar.actor_has_role('admin') OR
    (karigar.actor_has_role('buyer') AND contributor_id = karigar.actor_id()));
GRANT SELECT (slug, name, region_slug) ON karigar.makers TO karigar_access;
GRANT SELECT (story_slug) ON karigar.contributions TO karigar_access;

CREATE VIEW catalogue.crafts AS SELECT slug, name, summary FROM karigar.crafts;
CREATE VIEW catalogue.makers AS
  SELECT m.slug, m.name, m.biography, r.name AS region, m.region_slug, m.illustrative,
    p.maker_slug IS NOT NULL AS partner,
    ARRAY(SELECT mc.craft_slug FROM karigar.maker_crafts mc WHERE mc.maker_slug = m.slug ORDER BY mc.craft_slug) AS crafts
  FROM karigar.makers m JOIN karigar.regions r ON r.slug = m.region_slug
  LEFT JOIN karigar.partnerships p ON p.maker_slug = m.slug WHERE m.featured;
CREATE VIEW catalogue.stories AS
  SELECT s.slug, s.title, s.body, s.attribution, s.origin, s.illustrative, coalesce(s.region_slug,m.region_slug) AS region_slug,
    m.slug AS maker_slug, s.craft_slug, c.story_slug IS NOT NULL AS maker_confirmed
  FROM karigar.stories s LEFT JOIN catalogue.makers m ON m.slug = s.maker_slug
  LEFT JOIN karigar.story_confirmations c ON c.story_slug = s.slug
  WHERE s.published AND (s.maker_slug IS NULL OR m.slug IS NOT NULL);
CREATE VIEW catalogue.listings AS
  SELECT l.slug, l.type, p.slug AS piece_slug, p.title, p.summary, p.material, p.dimensions,
    m.slug AS maker_slug, m.name AS maker, m.region_slug, p.craft_slug, p.illustrative,
    v.price_minor, v.terms, v.version, stock.available AS demo_stock_available
  FROM karigar.listings l JOIN karigar.pieces p ON p.slug = l.piece_slug
  JOIN catalogue.makers m ON m.slug = l.maker_slug
  JOIN LATERAL (SELECT version, price_minor, terms FROM karigar.listing_versions
    WHERE listing_slug = l.slug ORDER BY version DESC LIMIT 1) v ON true
  LEFT JOIN karigar.demo_stock stock ON stock.listing_slug = l.slug
  WHERE l.published AND m.partner AND (l.type <> 'store' OR stock.listing_slug IS NOT NULL);
GRANT SELECT ON ALL TABLES IN SCHEMA catalogue TO karigar_access;
