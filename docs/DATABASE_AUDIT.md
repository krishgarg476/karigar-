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

Migration 010 preserves the preceding approved option set and adds an immutable `configuration_versions` relation keyed to `listing_versions`. The buyer projection reads the latest approved rules. Committed slot reservations query the matching rules version, and earlier orders retain the snapshot and slot they accepted. The central receipt records the current authorized admin, separately from maker consent, and a store listing stays paused until receipt and maker publication. The data suite exercised denial, a duplicate receipt, the exact-piece race and an option revision against an earlier order.
