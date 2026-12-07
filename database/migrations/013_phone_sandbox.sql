CREATE TABLE karigar.order_call_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id bigint NOT NULL,
  attempt int NOT NULL,
  state text NOT NULL CHECK(state IN ('queued','ringing','answered','completed','missed','failed')),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(message_id,attempt),
  FOREIGN KEY(message_id,attempt) REFERENCES karigar.order_voice_relay(message_id,attempt)
);
CREATE TABLE karigar.order_call_callbacks (
  event_id text PRIMARY KEY,
  job_id uuid NOT NULL REFERENCES karigar.order_call_jobs,
  received_at timestamptz NOT NULL DEFAULT now(),
  state text NOT NULL CHECK(state IN ('ringing','answered','completed','missed','failed'))
);
CREATE TRIGGER order_call_callbacks_immutable BEFORE UPDATE OR DELETE ON karigar.order_call_callbacks
  FOR EACH ROW EXECUTE FUNCTION karigar.reject_change();
