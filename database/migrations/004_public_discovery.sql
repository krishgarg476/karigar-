ALTER TABLE karigar.stories
  ADD COLUMN subject text NOT NULL DEFAULT 'community'
    CHECK (subject IN ('craft','maker','process','piece','community')),
  ADD COLUMN format text NOT NULL DEFAULT 'article'
    CHECK (format IN ('photo','gallery','short_video','long_video','article','mixed')),
  ADD COLUMN created_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN maker_credit text,
  ADD COLUMN location_context text,
  ADD COLUMN public_maker_source text;
ALTER TABLE karigar.contributions ADD COLUMN relationship_context text;
ALTER TABLE karigar.pieces ADD COLUMN care text, ADD COLUMN variation text;

CREATE TABLE karigar.story_pieces (
  story_slug text REFERENCES karigar.stories ON DELETE CASCADE,
  piece_slug text REFERENCES karigar.pieces ON DELETE CASCADE,
  PRIMARY KEY(story_slug,piece_slug)
);
CREATE TABLE karigar.story_signals (
  story_slug text REFERENCES karigar.stories ON DELETE CASCADE,
  buyer_id uuid REFERENCES karigar.accounts ON DELETE CASCADE,
  kind text CHECK (kind IN ('reaction','save','learn','buy_interest')),
  PRIMARY KEY(story_slug,buyer_id,kind),
  CHECK (kind IS NOT NULL)
);
CREATE TABLE karigar.story_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  story_slug text NOT NULL REFERENCES karigar.stories ON DELETE CASCADE,
  buyer_id uuid NOT NULL REFERENCES karigar.accounts,
  attribution text NOT NULL,
  body text NOT NULL CHECK (length(btrim(body)) BETWEEN 1 AND 600),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE karigar.story_reports (
  story_slug text REFERENCES karigar.stories ON DELETE CASCADE,
  buyer_id uuid REFERENCES karigar.accounts,
  reason text NOT NULL CHECK (reason IN ('accuracy','rights','privacy','other')),
  details text CHECK (length(details) <= 600),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(story_slug,buyer_id)
);
ALTER TABLE karigar.media ADD COLUMN maker_slug text REFERENCES karigar.makers,
  ADD COLUMN asset_path text CHECK (asset_path LIKE '/assets/%' AND asset_path NOT LIKE '%..%'),
  ADD COLUMN width integer CHECK (width > 0),
  ADD COLUMN height integer CHECK (height > 0),
  ADD COLUMN caption text,
  ADD COLUMN alt_hi text,
  ADD COLUMN caption_hi text;
ALTER TABLE karigar.media DROP CONSTRAINT media_check;
ALTER TABLE karigar.media ADD CONSTRAINT media_single_subject
  CHECK (num_nonnulls(story_slug,piece_slug,maker_slug) = 1);
ALTER TABLE karigar.media ADD CONSTRAINT media_static_public
  CHECK (asset_path IS NULL OR (visibility = 'public' AND illustrative AND width IS NOT NULL AND height IS NOT NULL));

CREATE OR REPLACE VIEW catalogue.stories AS
  SELECT s.slug, s.title, s.body, s.attribution, s.origin, s.illustrative, coalesce(s.region_slug,m.region_slug) AS region_slug,
    m.slug AS maker_slug, s.craft_slug, c.story_slug IS NOT NULL AS maker_confirmed,
    s.subject, s.format, s.created_at, s.maker_credit, s.location_context, s.public_maker_source
  FROM karigar.stories s LEFT JOIN catalogue.makers m ON m.slug = s.maker_slug
  LEFT JOIN karigar.story_confirmations c ON c.story_slug = s.slug
  WHERE s.published AND (s.maker_slug IS NULL OR m.slug IS NOT NULL);
CREATE OR REPLACE VIEW catalogue.media AS
  SELECT media.slug, media.story_slug, media.piece_slug, mime, alt, provenance, license, media.illustrative,
    media.maker_slug, asset_path, width, height, caption, alt_hi, caption_hi
  FROM karigar.media media WHERE visibility = 'public' AND (
    EXISTS (SELECT 1 FROM catalogue.stories story WHERE story.slug = media.story_slug)
    OR EXISTS (SELECT 1 FROM catalogue.listings listing WHERE listing.piece_slug = media.piece_slug)
    OR EXISTS (SELECT 1 FROM catalogue.makers maker WHERE maker.slug = media.maker_slug));
CREATE VIEW catalogue.story_links AS
  SELECT s.slug AS story_slug, p.piece_slug, l.slug AS listing_slug
  FROM karigar.story_pieces p JOIN catalogue.stories s ON s.slug=p.story_slug
  JOIN catalogue.listings l ON l.piece_slug=p.piece_slug;
CREATE VIEW catalogue.piece_details AS
  SELECT p.slug AS piece_slug,p.care,p.variation FROM karigar.pieces p
  WHERE EXISTS (SELECT 1 FROM catalogue.listings l WHERE l.piece_slug=p.slug);
CREATE VIEW catalogue.regions AS SELECT slug,name FROM karigar.regions;
CREATE VIEW catalogue.comments AS
  SELECT c.id,c.story_slug,c.attribution,c.body,c.created_at
  FROM karigar.story_comments c JOIN catalogue.stories s ON s.slug=c.story_slug;
CREATE VIEW catalogue.reactions AS
  SELECT s.story_slug,count(*)::int AS count FROM karigar.story_signals s
  JOIN catalogue.stories p ON p.slug=s.story_slug WHERE s.kind='reaction' GROUP BY s.story_slug;
GRANT SELECT ON catalogue.story_links,catalogue.piece_details,catalogue.regions,catalogue.comments,catalogue.reactions TO karigar_access;
ALTER TABLE karigar.story_signals ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_story_signals ON karigar.story_signals FOR SELECT TO karigar_access
  USING (buyer_id = karigar.actor_id() AND karigar.actor_has_role('buyer'));
GRANT SELECT (story_slug,kind) ON karigar.story_signals TO karigar_access;

CREATE FUNCTION karigar.seed_discovery_links() RETURNS void LANGUAGE sql AS $$
  UPDATE karigar.stories SET subject='process',format='mixed' WHERE slug='clay-and-light' AND illustrative;
  UPDATE karigar.stories SET subject='craft',format='photo' WHERE slug='two-lines-of-thread' AND illustrative;
  UPDATE karigar.stories SET subject='community',format='photo' WHERE slug='a-window-of-cloth' AND illustrative;
  UPDATE karigar.pieces SET care='Dust with a soft, dry cloth.',variation='Expect slight differences in surface and colour.'
    WHERE illustrative AND slug IN ('low-clay-bowl','fluted-planter');
  UPDATE karigar.pieces SET care='Keep dry and away from prolonged direct sun.',variation='The spacing and tone of the woven threads can vary.'
    WHERE illustrative AND slug IN ('border-cloth','woven-wall-study');
  INSERT INTO karigar.story_pieces
  SELECT s.slug,p.slug FROM (VALUES ('clay-and-light','low-clay-bowl'), ('clay-and-light','fluted-planter'),
    ('two-lines-of-thread','border-cloth'), ('two-lines-of-thread','woven-wall-study')) links(story,piece)
  JOIN karigar.stories s ON s.slug=links.story AND s.illustrative
  JOIN karigar.pieces p ON p.slug=links.piece AND p.illustrative AND p.maker_slug=s.maker_slug
  ON CONFLICT DO NOTHING;
$$;
SELECT karigar.seed_discovery_links();
