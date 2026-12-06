CREATE TABLE karigar.support_cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opened_by uuid NOT NULL REFERENCES karigar.accounts,
  order_id uuid REFERENCES karigar.orders,
  project_id uuid REFERENCES karigar.commissions,
  maker_slug text REFERENCES karigar.makers,
  category text NOT NULL CHECK (category IN ('damage','wrong-item','non-delivery','scope','translation','payment','other')),
  reason text NOT NULL CHECK (length(reason) BETWEEN 1 AND 1200),
  owner_id uuid REFERENCES karigar.accounts,
  priority text NOT NULL DEFAULT 'normal' CHECK (priority IN ('low','normal','high','urgent')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','in-progress','waiting','resolved')),
  next_action text NOT NULL DEFAULT 'Review the request',
  due_at date,
  resolution text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(order_id,project_id)<=1),
  CHECK (status<>'resolved' OR length(coalesce(resolution,''))>0)
);
CREATE TABLE karigar.support_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  case_id uuid NOT NULL REFERENCES karigar.support_cases,
  actor_id uuid REFERENCES karigar.accounts,
  action text NOT NULL,
  note text NOT NULL,
  internal boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE karigar.support_evidence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid NOT NULL REFERENCES karigar.support_cases,
  actor_id uuid NOT NULL REFERENCES karigar.accounts,
  caption text NOT NULL,
  internal boolean NOT NULL DEFAULT false,
  mime text NOT NULL CHECK (mime IN ('image/png','image/jpeg','image/webp')),
  content bytea NOT NULL CHECK (octet_length(content) BETWEEN 1 AND 1048576),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE karigar.field_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  maker_slug text NOT NULL REFERENCES karigar.makers,
  coordinator_id uuid NOT NULL REFERENCES karigar.accounts,
  case_id uuid REFERENCES karigar.support_cases,
  title text NOT NULL,
  next_action text NOT NULL,
  due_on date NOT NULL,
  state text NOT NULL DEFAULT 'assigned' CHECK (state IN ('assigned','in-progress','completed','escalated')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX field_tasks_assignee ON karigar.field_tasks(coordinator_id,state);
CREATE TABLE karigar.field_visits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid NOT NULL REFERENCES karigar.field_tasks,
  planned_on date NOT NULL,
  purpose text NOT NULL,
  outcome text,
  state text NOT NULL DEFAULT 'planned' CHECK (state IN ('planned','completed','missed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (state='planned' OR length(coalesce(outcome,''))>0)
);
CREATE TABLE karigar.field_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  maker_slug text NOT NULL REFERENCES karigar.makers,
  task_id uuid REFERENCES karigar.field_tasks,
  actor_id uuid NOT NULL REFERENCES karigar.accounts,
  kind text NOT NULL,
  note text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE karigar.field_evidence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid NOT NULL REFERENCES karigar.field_tasks,
  actor_id uuid NOT NULL REFERENCES karigar.accounts,
  caption text NOT NULL,
  mime text NOT NULL CHECK (mime IN ('image/png','image/jpeg','image/webp')),
  content bytea NOT NULL CHECK (octet_length(content) BETWEEN 1 AND 1048576),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE karigar.maker_onboarding (
  maker_slug text PRIMARY KEY REFERENCES karigar.makers,
  stage text NOT NULL DEFAULT 'assigned' CHECK (stage IN ('assigned','contact-attempted','contacted','interested','declined','unreachable','onboarding','closed')),
  story_interest text NOT NULL DEFAULT 'unknown' CHECK(story_interest IN ('unknown','interested','declined')),
  selling_interest text NOT NULL DEFAULT 'unknown' CHECK(selling_interest IN ('unknown','interested','declined')),
  device text NOT NULL DEFAULT 'unknown' CHECK(device IN ('unknown','basic-phone','smartphone','desktop')),
  preferred_hours text,
  note text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE karigar.profile_drafts (
  maker_slug text PRIMARY KEY REFERENCES karigar.makers,
  biography text NOT NULL,
  editor_id uuid NOT NULL REFERENCES karigar.accounts,
  revision uuid NOT NULL DEFAULT gen_random_uuid(),
  approved_at timestamptz
);
CREATE TABLE karigar.maker_consents (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  maker_slug text NOT NULL REFERENCES karigar.makers,
  actor_id uuid NOT NULL REFERENCES karigar.accounts,
  kind text NOT NULL CHECK(kind IN ('story','selling','profile','listing')),
  subject text NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE karigar.listing_drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  maker_slug text NOT NULL REFERENCES karigar.makers,
  listing_slug text REFERENCES karigar.listings,
  base_version integer,
  craft_slug text NOT NULL REFERENCES karigar.crafts,
  title text NOT NULL,
  material text NOT NULL,
  description text NOT NULL,
  type karigar.offer_type NOT NULL,
  price_minor integer CHECK(price_minor>0),
  terms text NOT NULL,
  authored_by uuid NOT NULL REFERENCES karigar.accounts,
  state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','published','declined')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((type='commission')=(price_minor IS NULL))
);
CREATE TABLE karigar.outreach_matches (
  story_slug text PRIMARY KEY REFERENCES karigar.contributions,
  maker_slug text NOT NULL REFERENCES karigar.makers,
  reason text NOT NULL,
  actor_id uuid NOT NULL REFERENCES karigar.accounts,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE karigar.saved_artwork (
  buyer_id uuid REFERENCES karigar.accounts,
  listing_slug text REFERENCES karigar.listings,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(buyer_id,listing_slug)
);
CREATE TABLE karigar.order_messages (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id uuid NOT NULL REFERENCES karigar.orders,
  actor_id uuid NOT NULL REFERENCES karigar.accounts,
  body text NOT NULL CHECK(length(body) BETWEEN 1 AND 1200),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE karigar.notifications (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  recipient uuid NOT NULL REFERENCES karigar.accounts,
  kind text NOT NULL,
  entity text NOT NULL CHECK(entity IN ('order','commission','case','task','maker')),
  target text NOT NULL,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notification_inbox ON karigar.notifications(recipient,created_at DESC);
CREATE TABLE karigar.operational_settings (
  singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
  queue_note text NOT NULL DEFAULT '',
  changed_by uuid REFERENCES karigar.accounts
);
INSERT INTO karigar.operational_settings DEFAULT VALUES;

CREATE TRIGGER support_events_immutable BEFORE UPDATE OR DELETE ON karigar.support_events FOR EACH ROW EXECUTE FUNCTION karigar.reject_change();
CREATE TRIGGER field_events_immutable BEFORE UPDATE OR DELETE ON karigar.field_events FOR EACH ROW EXECUTE FUNCTION karigar.reject_change();
CREATE TRIGGER field_evidence_immutable BEFORE UPDATE OR DELETE ON karigar.field_evidence FOR EACH ROW EXECUTE FUNCTION karigar.reject_change();
CREATE TRIGGER maker_consents_immutable BEFORE UPDATE OR DELETE ON karigar.maker_consents FOR EACH ROW EXECUTE FUNCTION karigar.reject_change();
CREATE TRIGGER order_messages_immutable BEFORE UPDATE OR DELETE ON karigar.order_messages FOR EACH ROW EXECUTE FUNCTION karigar.reject_change();

INSERT INTO karigar.support_cases(id, opened_by, order_id, maker_slug, category, reason, created_at)
SELECT h.id,o.buyer_id,o.id,o.maker_slug,h.category,h.detail,h.created_at
FROM karigar.order_help h JOIN karigar.orders o ON o.id=h.order_id;
INSERT INTO karigar.support_cases(id, opened_by, project_id, maker_slug, category, reason, created_at)
SELECT h.id,h.actor_id,p.id,p.maker_slug,'other',h.detail,h.created_at
FROM karigar.commission_help h JOIN karigar.commissions p ON p.id=h.project_id;
INSERT INTO karigar.support_events(case_id,actor_id,action,note,created_at)
SELECT id,opened_by,'opened','Request received',created_at FROM karigar.support_cases;

CREATE FUNCTION karigar.promote_help_request() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE reporter uuid;
BEGIN
  IF TG_TABLE_NAME='order_help' THEN
    INSERT INTO karigar.support_cases(id,opened_by,order_id,maker_slug,category,reason)
    SELECT NEW.id,o.buyer_id,o.id,o.maker_slug,NEW.category,NEW.detail FROM karigar.orders o WHERE o.id=NEW.order_id
    RETURNING opened_by INTO reporter;
  ELSE
    INSERT INTO karigar.support_cases(id,opened_by,project_id,maker_slug,category,reason)
    SELECT NEW.id,NEW.actor_id,p.id,p.maker_slug,'other',NEW.detail FROM karigar.commissions p WHERE p.id=NEW.project_id
    RETURNING opened_by INTO reporter;
  END IF;
  INSERT INTO karigar.support_events(case_id,actor_id,action,note) VALUES (NEW.id,reporter,'opened','Request received');
  INSERT INTO karigar.notifications(recipient,kind,entity,target)
    SELECT id,'New Help request','case',NEW.id::text FROM karigar.accounts WHERE role='admin' AND NOT disabled;
  RETURN NEW;
END;
$$;
CREATE TRIGGER order_help_case AFTER INSERT ON karigar.order_help FOR EACH ROW EXECUTE FUNCTION karigar.promote_help_request();
CREATE TRIGGER commission_help_case AFTER INSERT ON karigar.commission_help FOR EACH ROW EXECUTE FUNCTION karigar.promote_help_request();

CREATE FUNCTION karigar.notify_workspace_event() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE entity_name text; event_name text; subject_id uuid; buyer uuid; artisan uuid; coordinator uuid;
BEGIN
  IF TG_TABLE_NAME IN ('order_events','order_messages') THEN
    entity_name := 'order';
    subject_id := NEW.order_id;
    IF TG_TABLE_NAME='order_events' THEN event_name := NEW.event; ELSE event_name := 'message'; END IF;
    SELECT o.buyer_id,m.account_id INTO buyer,artisan FROM karigar.orders o JOIN karigar.makers m ON m.slug=o.maker_slug WHERE o.id=subject_id;
  ELSE
    entity_name := 'commission';
    subject_id := NEW.project_id;
    event_name := NEW.kind;
    IF event_name IN ('draft_saved','draft_for_readback','link_issued','link_revoked') THEN RETURN NEW; END IF;
    SELECT c.buyer_id,m.account_id,c.coordinator_id INTO buyer,artisan,coordinator
    FROM karigar.commissions c JOIN karigar.makers m ON m.slug=c.maker_slug WHERE c.id=subject_id;
  END IF;
  INSERT INTO karigar.notifications(recipient,kind,entity,target)
    SELECT id,replace(event_name,'_',' '),entity_name,subject_id::text FROM karigar.accounts
    WHERE NOT disabled AND id IS DISTINCT FROM NEW.actor_id AND (
      id IN (buyer,artisan) OR role='admin' OR
      (id=coordinator AND event_name IN ('brief_sent','references_reviewed'))
    );
  RETURN NEW;
END;
$$;
CREATE TRIGGER order_workspace_notification AFTER INSERT ON karigar.order_events FOR EACH ROW EXECUTE FUNCTION karigar.notify_workspace_event();
CREATE TRIGGER order_message_notification AFTER INSERT ON karigar.order_messages FOR EACH ROW EXECUTE FUNCTION karigar.notify_workspace_event();
CREATE TRIGGER commission_workspace_notification AFTER INSERT ON karigar.commission_events FOR EACH ROW EXECUTE FUNCTION karigar.notify_workspace_event();
