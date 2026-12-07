ALTER TABLE karigar.listing_drafts ADD COLUMN dimensions text;
ALTER TABLE karigar.listing_drafts ADD COLUMN rules jsonb;
ALTER TABLE karigar.listing_drafts ADD CHECK (rules IS NULL OR type='made_for_you' AND jsonb_typeof(rules)='object');

CREATE TABLE karigar.configuration_versions (
  listing_slug text NOT NULL,
  version integer NOT NULL,
  approved_by uuid NOT NULL REFERENCES karigar.accounts,
  approved_at timestamptz NOT NULL DEFAULT now(),
  rules jsonb NOT NULL CHECK (jsonb_typeof(rules)='object'),
  PRIMARY KEY (listing_slug,version),
  FOREIGN KEY (listing_slug,version) REFERENCES karigar.listing_versions
);
CREATE TRIGGER configuration_versions_immutable BEFORE UPDATE OR DELETE ON karigar.configuration_versions
FOR EACH ROW EXECUTE FUNCTION karigar.reject_change();

CREATE VIEW karigar.listing_configuration AS
SELECT o.listing_slug, COALESCE(r.rules,o.rules) AS rules, COALESCE(r.version,0) AS rule_version
FROM karigar.option_sets o
LEFT JOIN LATERAL (
  SELECT version,rules FROM karigar.configuration_versions WHERE listing_slug=o.listing_slug ORDER BY version DESC LIMIT 1
) r ON true;

ALTER TABLE karigar.committed_slots ADD COLUMN rule_version integer NOT NULL DEFAULT 0 CHECK (rule_version>=0);
ALTER TABLE karigar.custody_receipts ADD COLUMN recorded_by uuid REFERENCES karigar.accounts;
