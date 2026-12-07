# Project control

## Objective
Deliver a responsive, visually distinctive, story-led Indian artisan marketplace beta with all functional architecture represented and coherent end-to-end demo journeys. A course prototype can simulate external services; internal record relationships, access boundaries and important state transitions should be implemented rather than faked as independent screens.

## Source reconciliation
Use Architecture v1.0 §1–20 and appendices; v0.4 §16–19 for proposed mechanics/open decisions; v0.1 only for history. Studio is the artisan web interface; basic-phone access is a communication channel to the same maker record, not an independent user role. The newer spec excludes the approval/moderation UI, not maker authority, trust labels, reports or correction/removal requests. Craft links open filtered Shop, not a separate craft-detail page. Jaipur and Prayagraj are illustrative regions, not real operating locations.

## Decision register
Proposed initial choices (not settled business rules): Living Atelier creative identity; palette and fonts in design spec; Next.js/React/TypeScript with PostgreSQL/Supabase and accessible component primitives; bilingual English/Hindi demo, subject to language review; sample data, simulated external integrations, modular monolith. Keep motion/3D optional per device and load on demand. Use demo seed prices only. Do not finalize vendor, fee, SLA, tax, identity/recording or legal policies in code without a decision.

## Open gates retained
OD-01 geography/makers/languages/staff hours; OD-02 outreach scoring/merging/retries; OD-03 publication and claims/moderation policy; OD-04 identity/payout/consent/legal; OD-05 fees and taxes; OD-06 payment/fund flow; OD-07 physical custody/storage; OD-08 availability/capacity/timeouts; OD-09 shipping/packing; OD-10 damage/consumer remedies; OD-11 commission/advance/revision/cancellation; OD-12 calls/language/recording/retries; OD-13 staffing/routing/escalation. See Architecture §19 and v0.4 §16 for exact wording and DP-01–07. All remain unresolved for live launch.

## Final local beta engineering choices

Keep PGlite and the app’s existing identity. Opt-in discovery uses pinned multilingual E5 weights on loopback and portable `real[]` storage for the small public corpus. Native AR uses Apple Quick Look and Android Scene Viewer with fixed metric exports. Order processing uses per-message consent when the optional provider is configured, alongside the deterministic fallback. The signed local telephone callback uses synthetic jobs with no dial-out. These choices govern the local beta and leave the original business decisions open.

The hosted demonstration uses a separate Supabase PostgreSQL project backed by the same migrations and domain services. The operator uses the session pooler for forward migrations, provisioning and fictional fixtures. Vercel uses a restricted server-only login through the transaction pooler. Accounts, sessions, recovery and permission rules remain owned by Karigar. [Hosted setup](HOSTED_DEMO_SETUP.md)

## Definition of done
A feature requires actual navigation or action, correct shared data, server enforcement where applicable, documented simulation labels, loading/empty/error states, responsive layout, accessible controls, relevant tests and evidence. A screenshot alone is not completion. Creative features require a usable fallback and performance measurement. Future-only ideas may be planned but cannot supersede required features.
