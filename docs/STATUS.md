# Karigar — current development status

Phase 00 Foundation: VERIFIED on 2026-12-06
Phase 01 Data and access: VERIFIED for the local demonstration on 2026-12-06
Next phase: 02 Public discovery — NOT STARTED
Last verified baseline: the Phase 01 data and access checkpoint in this repository
Application: Next.js App Router 16.5.0, React 19.3.1, TypeScript 5.9.3 and Tailwind CSS 4.3.5
Tests/build: formatting, lint, typecheck, production build, database integration and browser checks passed
Assets: the database contains a synthetic media fixture with provenance. Planned production assets are tracked in the manifest.
External services: deterministic local DEMO adapters and a local recovery outbox

## Next action
Start Phase 02 with a linked vertical slice using Clay and light, Courtyard Clay and Low clay bowl. Connect Explore, the maker profile and Shop using the verified public projections. Then expand to combined URL filters, typed search, all listing labels and sign-in entry points for protected actions. Use `agent-prompts/02-next-phase.md` and the Phase 02 roadmap gate.

## Evidence log (append per phase)
| Date | Phase/task IDs | Changes/commit | Commands/results | Manual checks | Blockers/next action |
|---|---|---|---|---|---|
| Initial | 00 | Planning kit only | No app commands run | Source requirements reviewed | Need repository audit and foundation implementation |
| 2026-12-06 | 00 · FND-01–04 | App Router scaffold, Git, demo environment, server/client boundaries, shared tokens and bundled fonts | `git init --initial-branch=main .`, `git check-ignore`, `Get-FileHash sources/* -Algorithm SHA256`, `npm.cmd install --no-fund --fetch-retries=0 --fetch-timeout=30000` passed after the font version fix. All four original source hashes matched the audit. npm install reported zero advisories. | Inspected the source and kit inventory. Checked English Home and Hindi Shop typography. | Continue with DAT-01 and DAT-03–07 when Phase 01 starts. |
| 2026-12-06 | 00 · FND-05–08 | Responsive public shell, localized planned routes, persistent language control and smoke suite | `npm.cmd run format:check`, `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run build`, `npm.cmd test` passed. Playwright started `npm run dev -- --port 3100`. Chrome 158.0.8127.108 ran 7 passing checks and skipped the duplicate HTTP inventory check on mobile. Browser assertions covered anonymous links, keyboard skip/focus, locale persistence and fallback, 14 planned section responses and 8 unmounted/unknown URL responses. | Inspected English Home and Hindi Shop screenshots at 1440×900 and 320×800 CSS pixels. Mobile was emulated with reduced motion. | Hindi copy review and physical-device/accessibility coverage remain later work. |
| 2026-12-06 | 00 · FND-09 | Proposed migration, role/ownership/assignment checks, scoped review, and safe adapter boundary | Reviewed `docs/06_PHASE_01_PLAN.md` against the architecture v1.0 and requirements v0.4 | Cross-checked route ownership and the migration sequence against DAT-01–11. | Database, authentication, seed and adapter implementation begin in Phase 01. |
| 2026-12-06 | 01 · DAT-01–02, DAT-07, DAT-09 | Three PostgreSQL migrations, Jaipur and Prayagraj seed, explicit public projections, media registry and restricted media retrieval | `npm.cmd run db:migrate`, `npm.cmd run db:setup` twice, and `npm.cmd run test:data` passed on PGlite 0.5.2. The first seed created five fixture accounts. The replay created zero accounts. | Live local HTTP checks returned four listing types and public image bytes. Restricted image URLs and private fields were checked separately. | Connect public discovery pages to the catalogue projections in Phase 02. |
| 2026-12-06 | 01 · DAT-03–06, DAT-08 | Local password sessions, recovery, four workspace entry routes, database role/ownership/assignment rules and scoped story review | Chrome production smoke verified registration, role routing through Account, anonymous and mismatched-role access, assignment checks, one-use recovery, private review and correction. Integration tests verified expiry, revocation, role integrity, ownership and assignment removal. | Inspected registration screenshots at 1440×900 and 320×800 CSS pixels in Chrome. The mobile viewport was emulated. | Hosted Supabase Auth and email delivery need separate service setup. The local demonstration uses the verified recovery outbox. |
| 2026-12-06 | 01 · DAT-10–11 | Labelled deterministic success/failure adapters, source/translation fidelity, append-only audit and idempotent transactions | Integration checks verified payment, payout, telephone, translation, notification, fulfilment, shipping and storage scenarios, a single audit event under duplicate requests, rejection of mismatched retries and rollback. | Consequential unknown text stayed in review with its original text and language. | Later commerce and commission phases will connect these primitives to their workflows. |

Phase 01 gates passed with `npm.cmd run format:check`, `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run test:data` (7 passed), `npm.cmd run build` and `npm.cmd test` against `npm run start -- --port 3100` (16 passed, 8 redundant mobile cases skipped). Used a persistent test database, a locally issued review link and a pending recovery link. The first browser run found an ambiguous alert selector in the recovery test. The corrected suite passed. Windows npm registry connections reset, so the canonical PGlite archive was retrieved through Debian, verified against npm SHA-512 integrity and installed from the offline cache. The standard build passed with generated-directory access after a sandbox `EPERM` on `.next/server/app/api/media`.

### Verification fixes and limitations

- Fontsource 5.3 tarball resolution returned HTTP 404 for Manrope. Constraining the font packages to the published 5.2 releases resolved the install. `npm.cmd ci --dry-run --ignore-scripts --no-audit --no-fund --fetch-retries=0 --fetch-timeout=30000` passed. npm reports peer-range warnings because three packages bundled with the Next.js lint configuration still declare ESLint 9 ranges. The ESLint 10 lint run passes.
- Turbopack's PostCSS subprocesses reported `connect EACCES` on loopback during build. The supported Webpack runner passes build and development smoke checks with the same application stack. Playwright required local loopback access in the verification environment.
- The first lint run found an anonymous default export in the PostCSS configuration. The first browser run exposed navigation timing issues in the tests. The named export and navigation waits were verified on rerun.
- The non-demo configuration check exited with `KARIGAR_MODE must be demo during Phase 00.` Git ignore checks covered local environment files, dependencies and generated output. `.env.example` stays tracked.

## Decision log
- Creative direction and stack proposed in docs, not approved business policy.
- Architecture v1.0 takes precedence over historical v0.1; v0.4 primary requirements. Moderation UI deferred; safeguards retained.
- Course beta simulation mode; no real operational commitments. All OD-01–13 open.
- Phase 00 uses Next.js 16.5 with Webpack, npm with a lockfile, and Tailwind/CSS tokens. The public shell uses native controls, self-hosted Latin and Devanagari fonts and a CSS textile motif. Cinematic media, asset production and motion experiments retain their roadmap gates.
- English is the default preview locale. The site language preference persists in an HTTP-only cookie and becomes the document language. Authenticated preferences and commission source/translated records belong to later phases. Hindi wording is draft pending human review.
- The local demonstration uses single-process embedded PostgreSQL through PGlite and server-owned email/password sessions because Docker and Supabase Auth were unavailable. The app uses a restricted SQL role and row policies for protected reads and separate public views for anonymous reads.
- Public registration provisions Buyer. The trusted local seed provisions other roles. Role assignment and scope are server-owned. Password recovery uses one-use 30-minute links with a local outbox, and scoped story review uses expiring, revocable seven-day links issued by the local operator.

## Handoff procedure
Read this file and relevant specs before next phase. Summarize what exists, what is verified, what is blocked and the next small coherent implementation slice. Never delete remaining tasks or silently mark them complete.
