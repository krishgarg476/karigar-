CREATE SCHEMA karigar;
CREATE SCHEMA catalogue;
CREATE ROLE karigar_access NOLOGIN;

CREATE TYPE karigar.account_role AS ENUM ('buyer', 'artisan', 'coordinator', 'admin');
CREATE TABLE karigar.accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE CHECK (email = lower(email)),
  password_hash text NOT NULL,
  role karigar.account_role NOT NULL DEFAULT 'buyer',
  display_name text NOT NULL CHECK (length(display_name) BETWEEN 1 AND 100),
  locale text NOT NULL DEFAULT 'en' CHECK (locale IN ('en', 'hi')),
  mobile text,
  disabled boolean NOT NULL DEFAULT false
);
CREATE TABLE karigar.sessions (
  digest text PRIMARY KEY,
  account_id uuid NOT NULL REFERENCES karigar.accounts ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE INDEX sessions_account ON karigar.sessions(account_id);
CREATE TABLE karigar.recovery_tokens (
  digest text PRIMARY KEY,
  account_id uuid NOT NULL REFERENCES karigar.accounts ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz
);
CREATE TABLE karigar.demo_recovery_outbox (
  digest text PRIMARY KEY REFERENCES karigar.recovery_tokens ON DELETE CASCADE,
  token text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE karigar.auth_attempts (
  bucket text PRIMARY KEY,
  attempts integer NOT NULL CHECK (attempts > 0),
  window_start timestamptz NOT NULL
);
CREATE TABLE karigar.audit_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id uuid REFERENCES karigar.accounts,
  action text NOT NULL,
  target_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE FUNCTION karigar.reject_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'This record is immutable';
END;
$$;
CREATE TRIGGER audit_append_only BEFORE UPDATE OR DELETE ON karigar.audit_events
FOR EACH ROW EXECUTE FUNCTION karigar.reject_change();

CREATE FUNCTION karigar.actor_id() RETURNS uuid LANGUAGE sql STABLE AS $$
  SELECT nullif(current_setting('karigar.actor_id', true), '')::uuid
$$;
CREATE FUNCTION karigar.actor_has_role(expected karigar.account_role) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog AS $$
  SELECT EXISTS (SELECT 1 FROM karigar.accounts
    WHERE id = karigar.actor_id() AND role = expected AND NOT disabled)
$$;
REVOKE ALL ON FUNCTION karigar.actor_has_role(karigar.account_role) FROM PUBLIC;
GRANT USAGE ON SCHEMA karigar, catalogue TO karigar_access;
GRANT EXECUTE ON FUNCTION karigar.actor_has_role(karigar.account_role) TO karigar_access;
