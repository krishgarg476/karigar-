-- Local databases retain their existing owner connection. Hosted setup activates
-- this restricted login after installing a project-specific password.
CREATE ROLE karigar_runtime NOLOGIN NOSUPERUSER NOCREATEROLE NOCREATEDB NOREPLICATION NOBYPASSRLS;
GRANT karigar_access TO karigar_runtime;
GRANT USAGE ON SCHEMA karigar, catalogue TO karigar_runtime;
GRANT SELECT ON ALL TABLES IN SCHEMA karigar, catalogue TO karigar_runtime;
REVOKE ALL ON public.karigar_migrations FROM PUBLIC;
DO $$
DECLARE api_role text;
BEGIN
  FOREACH api_role IN ARRAY ARRAY['anon', 'authenticated', 'service_role'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = api_role) THEN
      EXECUTE format('REVOKE ALL ON public.karigar_migrations FROM %I', api_role);
    END IF;
  END LOOP;
END
$$;
GRANT SELECT ON public.karigar_migrations TO karigar_runtime;

-- Only workflows proven by the application get mutable table grants.
GRANT INSERT ON
  karigar.accounts, karigar.assignments, karigar.audit_events, karigar.auth_attempts,
  karigar.commission_approvals, karigar.commission_assets, karigar.commission_capacity,
  karigar.commission_concerns, karigar.commission_drafts, karigar.commission_events,
  karigar.commission_help, karigar.commission_messages, karigar.commission_proposals,
  karigar.commission_reference_links, karigar.commission_thread_read, karigar.commissions,
  karigar.committed_slots, karigar.configuration_versions, karigar.contributions,
  karigar.custody_receipts, karigar.demo_operations, karigar.demo_recovery_outbox,
  karigar.demo_stock, karigar.field_events, karigar.field_evidence, karigar.field_tasks,
  karigar.field_visits, karigar.listing_drafts, karigar.listing_versions, karigar.listings,
  karigar.maker_consents, karigar.maker_crafts, karigar.maker_onboarding, karigar.maker_private,
  karigar.makers, karigar.media, karigar.notifications, karigar.option_sets,
  karigar.order_audio_transcripts, karigar.order_call_callbacks, karigar.order_call_jobs,
  karigar.order_changes, karigar.order_events, karigar.order_help, karigar.order_inference_attempts,
  karigar.order_message_attachment, karigar.order_message_language, karigar.order_message_review,
  karigar.order_message_translation, karigar.order_messages, karigar.order_payouts,
  karigar.order_snapshots, karigar.order_thread_read, karigar.order_voice_relay, karigar.orders,
  karigar.outreach_matches, karigar.partnerships, karigar.pieces, karigar.profile_drafts,
  karigar.recovery_tokens, karigar.saved_artwork, karigar.sessions, karigar.stories,
  karigar.story_comments, karigar.story_confirmations, karigar.story_reports, karigar.story_requests,
  karigar.story_review_tokens, karigar.story_signals, karigar.support_cases, karigar.support_events,
  karigar.support_evidence
TO karigar_runtime;

GRANT UPDATE ON
  karigar.auth_attempts, karigar.commission_capacity, karigar.commission_concerns,
  karigar.commission_drafts, karigar.commission_messages, karigar.commission_reference_links,
  karigar.commission_thread_read, karigar.commissions, karigar.demo_stock,
  karigar.field_tasks, karigar.field_visits, karigar.listing_drafts, karigar.listings,
  karigar.maker_onboarding, karigar.maker_private, karigar.makers, karigar.notifications,
  karigar.operational_settings, karigar.order_call_jobs, karigar.order_changes,
  karigar.order_inference_attempts, karigar.order_message_language, karigar.order_message_translation,
  karigar.order_thread_read, karigar.order_voice_relay, karigar.orders, karigar.outreach_matches,
  karigar.pieces, karigar.profile_drafts, karigar.recovery_tokens, karigar.stories,
  karigar.story_reports, karigar.story_review_tokens, karigar.support_cases
TO karigar_runtime;
GRANT UPDATE (display_name, mobile, locale, communication_language, password_hash)
ON karigar.accounts TO karigar_runtime;

GRANT DELETE ON
  karigar.assignments, karigar.auth_attempts, karigar.commission_drafts,
  karigar.demo_recovery_outbox, karigar.recovery_tokens, karigar.saved_artwork,
  karigar.sessions, karigar.story_signals
TO karigar_runtime;

-- Trusted server services already enforce participant and assignment scope. The
-- public read path explicitly switches to karigar_access and its narrower policies.
ALTER TABLE karigar.accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY runtime_account_read ON karigar.accounts FOR SELECT TO karigar_runtime USING (true);
CREATE POLICY runtime_account_update ON karigar.accounts FOR UPDATE TO karigar_runtime USING (true) WITH CHECK (true);
CREATE POLICY runtime_account_create ON karigar.accounts FOR INSERT TO karigar_runtime WITH CHECK (role IN ('buyer', 'artisan'));
CREATE POLICY runtime_makers ON karigar.makers TO karigar_runtime USING (true) WITH CHECK (true);
CREATE POLICY runtime_contributions ON karigar.contributions TO karigar_runtime USING (true) WITH CHECK (true);
CREATE POLICY runtime_media ON karigar.media TO karigar_runtime USING (true) WITH CHECK (true);
CREATE POLICY runtime_story_signals ON karigar.story_signals TO karigar_runtime USING (true) WITH CHECK (true);
