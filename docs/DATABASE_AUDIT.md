# Database and operational integrity

The local app opens one PGlite process per cluster. `public.karigar_migrations` records forward SQL, and standard seed merges fictional fixtures. Keep the application process stopped before running another operator command against the same directory.

| Area | Controls reviewed | Evidence |
| --- | --- | --- |
| Identity and access | Role enum, immutable assigned account role, scrypt passwords, session digests, one-use expiring recovery, operator reset | `001_identity.sql`, `002_catalogue.sql`, `identity.ts`, `phase-01.test.ts` |
| Public and private records | Published catalogue views, case/field scope, asset MIME and size checks, reference expiry and revocation | Migrations 002–004 and 006–009, `phase-01.test.ts`, `phase-04.test.ts`, `phase-05.test.ts` |
| Inventory and purchasing | Piece lock, unique active exact-piece order, expiry, idempotency, maker authority, immutable accepted snapshot | Migration 005, `commerce.ts`, `phase-03.test.ts` |
| Commissions | Scoped maker and buyer, separate checked handoff, versioned proposal, two approvals on one version, atomic simulated advance | Migration 006, `commissions.ts`, `phase-04.test.ts` |
| Operations | Assignment joins at each task/evidence access, append-only event rows, case ownership and notification persistence | Migration 007, `operations.ts`, `maker-operations.ts`, `phase-05.test.ts` |
| Conversation | Preserved immutable original order and commission text, separate language rendering, participant media scope | 008–009, `order-communication.ts`, `messaging-inbox.ts`, `phase-05.test.ts` |

The central administrative capability must grant simulated receipt of a store-held item while leaving approval of its selling terms with the maker. New received stock must use the existing exact-piece reservation service. Versioned future configuration rules must leave existing immutable order snapshots intact. Recheck both invariants when evaluating the authoring changes.
