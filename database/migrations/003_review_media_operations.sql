CREATE TABLE karigar.story_review_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  digest text NOT NULL UNIQUE,
  story_slug text NOT NULL REFERENCES karigar.stories,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz
);
CREATE TABLE karigar.story_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_id uuid NOT NULL REFERENCES karigar.story_review_tokens,
  kind text NOT NULL CHECK (kind IN ('correction', 'addition', 'removal')),
  body text NOT NULL CHECK (length(btrim(body)) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE karigar.media (
  slug text PRIMARY KEY,
  story_slug text REFERENCES karigar.stories,
  piece_slug text REFERENCES karigar.pieces,
  mime text NOT NULL CHECK (mime IN ('image/png', 'image/jpeg', 'image/webp')),
  content bytea NOT NULL CHECK (octet_length(content) BETWEEN 1 AND 5242880),
  alt text NOT NULL CHECK (length(btrim(alt)) > 0),
  provenance text NOT NULL,
  license text NOT NULL,
  visibility text NOT NULL CHECK (visibility IN ('public', 'private', 'review')),
  illustrative boolean NOT NULL DEFAULT true,
  CHECK (num_nonnulls(story_slug, piece_slug) = 1),
  CHECK (visibility <> 'review' OR story_slug IS NOT NULL)
);
CREATE VIEW catalogue.media AS
  SELECT media.slug, media.story_slug, media.piece_slug, mime, alt, provenance, license, illustrative
  FROM karigar.media media WHERE visibility = 'public' AND (
    EXISTS (SELECT 1 FROM catalogue.stories story WHERE story.slug = media.story_slug)
    OR EXISTS (SELECT 1 FROM catalogue.listings listing WHERE listing.piece_slug = media.piece_slug));
CREATE VIEW catalogue.media_content AS
  SELECT published.slug, published.mime, asset.content
  FROM catalogue.media published JOIN karigar.media asset USING (slug);
GRANT SELECT ON catalogue.media, catalogue.media_content TO karigar_access;
ALTER TABLE karigar.media ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION karigar.can_access_media(story text, piece text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog AS $$
  SELECT EXISTS (SELECT 1 FROM karigar.stories WHERE slug = story AND karigar.can_access_maker(maker_slug))
    OR EXISTS (SELECT 1 FROM karigar.pieces WHERE slug = piece AND karigar.can_access_maker(maker_slug))
$$;
REVOKE ALL ON FUNCTION karigar.can_access_media(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION karigar.can_access_media(text, text) TO karigar_access;
CREATE POLICY media_scope ON karigar.media FOR SELECT TO karigar_access
  USING (visibility <> 'review' AND karigar.can_access_media(story_slug, piece_slug));
GRANT SELECT (slug, mime, content) ON karigar.media TO karigar_access;

CREATE TABLE karigar.demo_operations (
  operation text NOT NULL,
  request_key text NOT NULL,
  request_fingerprint text NOT NULL,
  result jsonb NOT NULL CHECK (result @> '{"mode":"DEMO"}'::jsonb),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (operation, request_key)
);
CREATE TRIGGER demo_operation_immutable BEFORE UPDATE OR DELETE ON karigar.demo_operations
FOR EACH ROW EXECUTE FUNCTION karigar.reject_change();
