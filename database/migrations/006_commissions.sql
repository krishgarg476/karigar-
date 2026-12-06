CREATE TABLE karigar.commission_capacity (
  maker_slug text PRIMARY KEY REFERENCES karigar.makers,
  approved_by uuid NOT NULL REFERENCES karigar.accounts,
  approved_at timestamptz NOT NULL,
  open_limit integer NOT NULL CHECK(open_limit > 0)
);
CREATE TABLE karigar.commissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id uuid NOT NULL REFERENCES karigar.accounts,
  listing_slug text NOT NULL REFERENCES karigar.listings,
  maker_slug text NOT NULL REFERENCES karigar.makers,
  maker_language text NOT NULL CHECK (maker_language IN ('en','hi')),
  buyer_language text NOT NULL CHECK (buyer_language IN ('en','hi')),
  brief jsonb NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','sent','interested','declined','withdrawn','making','ready','dispatched','delivered')),
  route text NOT NULL CHECK (route IN ('digital','physical')),
  delivery_state text NOT NULL DEFAULT 'pending' CHECK (delivery_state IN ('pending','queued','prepared','delivered','failed')),
  fee_minor integer NOT NULL CHECK (fee_minor >= 0 AND ((route = 'digital') = (fee_minor = 0))),
  coordinator_id uuid REFERENCES karigar.accounts,
  sent_at timestamptz,
  references_reviewed_at timestamptz,
  references_reviewed_by uuid REFERENCES karigar.accounts,
  proposal_stale boolean NOT NULL DEFAULT false,
  paid_version integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((references_reviewed_at IS NULL) = (references_reviewed_by IS NULL))
);
CREATE INDEX commission_buyer ON karigar.commissions(buyer_id);
CREATE INDEX commission_maker ON karigar.commissions(maker_slug);
CREATE TABLE karigar.commission_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES karigar.commissions,
  mime text NOT NULL CHECK (mime IN ('image/jpeg','image/png','image/webp')),
  content bytea NOT NULL CHECK (octet_length(content) BETWEEN 1 AND 716800),
  alt text NOT NULL,
  note text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE karigar.commission_reference_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES karigar.commissions,
  digest text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL DEFAULT now() + interval '48 hours',
  revoked_at timestamptz
);
CREATE TABLE karigar.commission_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES karigar.commissions,
  actor_id uuid NOT NULL REFERENCES karigar.accounts,
  author text NOT NULL CHECK (author IN ('buyer','artisan')),
  channel text NOT NULL CHECK (channel IN ('written','voice','revision')),
  source_locale text NOT NULL CHECK (source_locale IN ('en','hi')),
  target_locale text NOT NULL CHECK (target_locale IN ('en','hi')),
  original text NOT NULL CHECK (length(original) BETWEEN 1 AND 1600),
  translation text,
  resolution text,
  needs_review boolean NOT NULL DEFAULT false,
  call_state text NOT NULL DEFAULT 'written' CHECK (call_state IN ('written','held','queued','missed','heard','responded')),
  call_attempts integer NOT NULL DEFAULT 0 CHECK (call_attempts BETWEEN 0 AND 3),
  response_to uuid REFERENCES karigar.commission_messages,
  audio_mime text CHECK (audio_mime IN ('audio/wav','audio/mpeg')),
  audio bytea CHECK (octet_length(audio) BETWEEN 1 AND 1048576),
  audio_consent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((audio IS NULL) = (audio_mime IS NULL) AND (audio IS NULL) = (audio_consent_at IS NULL))
);
CREATE UNIQUE INDEX commission_single_call_response ON karigar.commission_messages(response_to) WHERE response_to IS NOT NULL;
CREATE TABLE karigar.commission_concerns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES karigar.commission_messages,
  actor_id uuid NOT NULL REFERENCES karigar.accounts,
  detail text NOT NULL,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX commission_one_open_concern ON karigar.commission_concerns(message_id) WHERE resolved_at IS NULL;
CREATE TABLE karigar.commission_drafts (
  project_id uuid PRIMARY KEY REFERENCES karigar.commissions,
  edit integer NOT NULL CHECK (edit > 0),
  terms jsonb NOT NULL
);
CREATE TABLE karigar.commission_proposals (
  project_id uuid REFERENCES karigar.commissions,
  version integer CHECK (version > 0),
  terms jsonb NOT NULL,
  issued_by uuid NOT NULL REFERENCES karigar.accounts,
  readback_language text NOT NULL CHECK (readback_language IN ('en','hi')),
  issued_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(project_id,version)
);
CREATE TABLE karigar.commission_approvals (
  project_id uuid,
  version integer,
  party text CHECK (party IN ('buyer','artisan')),
  actor_id uuid NOT NULL REFERENCES karigar.accounts,
  language text NOT NULL CHECK(language IN ('en','hi')),
  accepted_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id,version,party),
  FOREIGN KEY (project_id,version) REFERENCES karigar.commission_proposals
);
ALTER TABLE karigar.commissions ADD FOREIGN KEY (id,paid_version) REFERENCES karigar.commission_proposals(project_id,version);
CREATE TABLE karigar.commission_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  project_id uuid NOT NULL REFERENCES karigar.commissions,
  actor_id uuid REFERENCES karigar.accounts,
  kind text NOT NULL,
  detail text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE karigar.commission_help (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES karigar.commissions,
  actor_id uuid NOT NULL REFERENCES karigar.accounts,
  detail text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER immutable_commission_assets BEFORE UPDATE OR DELETE ON karigar.commission_assets FOR EACH ROW EXECUTE FUNCTION karigar.reject_change();
CREATE TRIGGER immutable_commission_brief BEFORE UPDATE OF buyer_id,listing_slug,maker_slug,brief,route,fee_minor,buyer_language,maker_language ON karigar.commissions FOR EACH ROW EXECUTE FUNCTION karigar.reject_change();
CREATE TRIGGER immutable_commission_proposal BEFORE UPDATE OR DELETE ON karigar.commission_proposals FOR EACH ROW EXECUTE FUNCTION karigar.reject_change();
CREATE TRIGGER immutable_commission_approval BEFORE UPDATE OR DELETE ON karigar.commission_approvals FOR EACH ROW EXECUTE FUNCTION karigar.reject_change();
CREATE TRIGGER immutable_commission_events BEFORE UPDATE OR DELETE ON karigar.commission_events FOR EACH ROW EXECUTE FUNCTION karigar.reject_change();
CREATE TRIGGER immutable_commission_source BEFORE UPDATE OF project_id,actor_id,author,source_locale,target_locale,original,translation,response_to,audio,audio_mime,audio_consent_at OR DELETE ON karigar.commission_messages FOR EACH ROW EXECUTE FUNCTION karigar.reject_change();
