# Phase 01 data and access plan

This is the Phase 00 handoff for PostgreSQL, Supabase Auth and local demo adapters. The [architecture inventory](02_ARCHITECTURE.md) and original sources govern product behavior. [Roadmap Phase 01](01_ROADMAP.md) and DAT-01–11 govern implementation and verification. Production decisions OD-01–13 and proposals DP-01–07 retain their source status.

## Routing and module boundaries

| Area | Phase 00 boundary | Planned extension |
| --- | --- | --- |
| Public editorial | `src/app/(public)`, `src/components/public`, allowlisted routes in `src/lib/routes.ts` | Replace individual placeholders with named pages as discovery ships. Add story details, maker profiles and linked discovery. Keep editorial media and motion scoped to these pages. |
| Account entry | Planned public pages at `/sign-in`, `/register`, `/recover` | Give each path an explicit account page when its form is ready. Successful registration or sign-in returns home. The account control uses the server-resolved role to open the appropriate workspace. |
| Transactions | No checkout, request, configuration, review, or brief submission routes mounted | Use the four route families in the public route inventory with buyer-authorized server actions and shared order or commission services. Preserve the public artwork summary and distinct purchase paths. |
| Private workspaces | No private routes mounted | Add Buyer `/buyer`, Artisan `/studio`, Local Coordinator `/coordinator` and Central Admin `/admin` under a separate route group. Use the section and detail inventory in `docs/02_ARCHITECTURE.md`. Keep one Central Admin interface. |
| Scoped review | No token route mounted | Mount `/story-review/[token]` with a dedicated server scope and a minimal review view. |

Keep shared presentation primitives at the component layer and browser-only interactions at the leaf that needs them. Roles share the same services, records and permitted projections. Keep session, persistence, domain mutations, permissions and adapters in `src/server`. The locale preference is a browser-scoped cookie, resolved on the server. It remains independent of authenticated preferences and original/translated communication records.

## Migration and seed order

1. **Bootstrap local PostgreSQL and Supabase Auth.** Commit forward-only migrations and an idempotent development seed. Exercise both migration replay from an empty database and seed reruns. Keep database and service credentials server-side. Add environment variable examples when Phase 01 implements their consumers.
2. **Create identity and audit records.** Map authenticated user IDs to one server-owned account role. Isolate private contact channels, maker contact and payout setup, and access-relevant assignments from public profiles. Create foreign keys and uniqueness constraints for role and ownership relationships. Record actor, action, target and timestamp for protected state changes.
3. **Create linked discovery and catalogue records.** Introduce crafts, regions, makers, stories, contributions, pieces, listings and media provenance. Record contributor attribution, maker story confirmation, maker partnership and approval of each listing independently. Apply explicit public projections that exclude private contact, contributor leads and payout fields. Seed clearly labelled fictional data for the illustrative Jaipur and Prayagraj scenarios.
4. **Add assignment and scoped review records.** Persist maker/coordinator assignments. Store a hashed, scoped review token with expiry and revocation support. Limit the token to its assigned story or public representation and linked correction, addition or removal requests. Keep token validity duration a Phase 01 implementation decision.
5. **Prepare transactional primitives and deterministic adapters.** Establish auditable server transactions and idempotency conventions. Add labelled demo adapters for calls, translation, payments, shipping, payouts, notifications and storage with deterministic failure fixtures. Plan commerce and commission migrations around immutable listing terms, configuration snapshots and issued proposal versions, same-version approvals, and race-safe single-piece stock reservation. Later phases implement those purchase and commission transitions.

## Authorization and verification

- Permit anonymous browsing through explicit public projections. Email/password handles account authentication. Mobile is additional contact information. Create roles through trusted server-side flows and block client role changes, including Coordinator and Central Admin escalation. Define any open Artisan enrollment mechanics against the architecture before exposing them.
- Enforce account state, role, ownership, assignment or token scope on the server for each protected page, action, API and attachment. Back these rules with database row policies and grants where applicable. Recheck scope during mutations. Coordinator access follows actual assignments and grants only the authority required to complete field work.
- Use fixtures for visitor, Buyer, Artisan, Coordinator and Central Admin plus a story-review token. Test cross-account record access, mismatched roles, unrelated coordinator assignments, expired/revoked review scope, unauthorized mutations, private field projections and RLS. Verify sign-in redirects home and workspace selection matches the one assigned role.
- Exercise every Phase 01 external adapter in explicit demo mode. Keep real outbound calls, payments, messages, publication and physical operations disabled. Use DB reset and negative-role integration checks before marking DAT items verified.
