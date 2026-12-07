CREATE TABLE karigar.order_inference_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id bigint NOT NULL REFERENCES karigar.order_messages,
  sender_id uuid NOT NULL REFERENCES karigar.accounts,
  provider text NOT NULL,
  target text NOT NULL CHECK(target IN ('en','hi','bn','hi-Latn')),
  state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','finished','failed')),
  consented_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX order_inference_by_sender ON karigar.order_inference_attempts(sender_id,consented_at);
CREATE INDEX order_inference_by_message ON karigar.order_inference_attempts(message_id,consented_at);

CREATE TABLE karigar.order_audio_transcripts (
  attempt_id uuid PRIMARY KEY REFERENCES karigar.order_inference_attempts,
  message_id bigint NOT NULL REFERENCES karigar.order_message_attachment,
  language text NOT NULL CHECK(language IN ('en','hi','bn','hi-Latn','und')),
  original text NOT NULL CHECK(length(original) BETWEEN 1 AND 6000),
  rendered text CHECK(length(rendered) BETWEEN 1 AND 6000),
  held_for_review boolean NOT NULL,
  CHECK (NOT held_for_review OR rendered IS NULL)
);
CREATE TRIGGER order_transcript_immutable BEFORE UPDATE OR DELETE ON karigar.order_audio_transcripts
  FOR EACH ROW EXECUTE FUNCTION karigar.reject_change();
