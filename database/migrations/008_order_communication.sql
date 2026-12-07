ALTER TABLE karigar.accounts ADD COLUMN communication_language text
  CHECK (communication_language IN ('en','hi','bn','hi-Latn'));

CREATE INDEX order_messages_thread ON karigar.order_messages(order_id,id);
CREATE TABLE karigar.order_message_language (
  message_id bigint PRIMARY KEY REFERENCES karigar.order_messages,
  source_language text NOT NULL CHECK (source_language IN ('en','hi','bn','hi-Latn','und')),
  needs_confirmation boolean NOT NULL DEFAULT false
);
CREATE TABLE karigar.order_message_translation (
  message_id bigint REFERENCES karigar.order_messages,
  target_language text CHECK (target_language IN ('en','hi','bn','hi-Latn')),
  status text NOT NULL CHECK (status IN ('original','translated','unavailable','review','failed')),
  provider text NOT NULL,
  rendered text,
  checked_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((status = 'translated') = (rendered IS NOT NULL)),
  PRIMARY KEY (message_id,target_language)
);
CREATE TABLE karigar.order_message_review (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  message_id bigint NOT NULL REFERENCES karigar.order_messages,
  actor_id uuid NOT NULL REFERENCES karigar.accounts,
  kind text NOT NULL CHECK (kind IN ('concern','confirmation')),
  detail text NOT NULL CHECK (length(btrim(detail)) BETWEEN 1 AND 1200),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE karigar.order_message_attachment (
  message_id bigint PRIMARY KEY REFERENCES karigar.order_messages,
  mime text NOT NULL CHECK (mime IN ('image/png','image/jpeg','image/webp','audio/webm','audio/ogg','audio/mp4','audio/wav')),
  content bytea NOT NULL CHECK (octet_length(content) BETWEEN 1 AND 2097152),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE karigar.order_thread_read (
  order_id uuid REFERENCES karigar.orders,
  account_id uuid REFERENCES karigar.accounts,
  last_message_id bigint NOT NULL REFERENCES karigar.order_messages,
  read_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (order_id,account_id)
);
CREATE TABLE karigar.commission_thread_read (
  project_id uuid REFERENCES karigar.commissions,
  account_id uuid REFERENCES karigar.accounts,
  read_at timestamptz NOT NULL,
  PRIMARY KEY (project_id,account_id)
);
CREATE TABLE karigar.order_voice_relay (
  message_id bigint REFERENCES karigar.order_messages,
  attempt int CHECK(attempt BETWEEN 1 AND 3),
  state text NOT NULL CHECK(state IN ('missed','queued','responded')),
  rendered text NOT NULL,
  language text NOT NULL,
  response_id bigint UNIQUE REFERENCES karigar.order_messages,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(message_id,attempt)
);
CREATE TRIGGER order_message_attachment_immutable BEFORE UPDATE OR DELETE ON karigar.order_message_attachment FOR EACH ROW EXECUTE FUNCTION karigar.reject_change();
CREATE TRIGGER order_message_review_immutable BEFORE UPDATE OR DELETE ON karigar.order_message_review FOR EACH ROW EXECUTE FUNCTION karigar.reject_change();
