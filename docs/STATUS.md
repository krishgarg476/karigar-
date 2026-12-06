# Karigar — current development status

Phase 00 Foundation: VERIFIED on 2026-12-06
Next phase: 01 Data and access — NOT STARTED
Last verified baseline: the Phase 00 foundation in this repository
Application: Next.js App Router 16.5.0, React 19.3.1, TypeScript 5.9.3 and Tailwind CSS 4.3.5
Tests/build: formatting, lint, typecheck, production build and public-shell smoke checks passed
Assets: planned production assets are tracked in the manifest
External services: demo-only shell with no external integrations

## Next action
Start with the local PostgreSQL/Supabase migration and identity slice in [the Phase 01 plan](06_PHASE_01_PLAN.md). Use `agent-prompts/02-next-phase.md` and the Phase 01 roadmap gate.

## Evidence log (append per phase)
| Date | Phase/task IDs | Changes/commit | Commands/results | Manual checks | Blockers/next action |
|---|---|---|---|---|---|
| Initial | 00 | Planning kit only | No app commands run | Source requirements reviewed | Need repository audit and foundation implementation |
| 2026-12-06 | 00 · FND-01–04 | App Router scaffold, Git, demo environment, server/client boundaries, shared tokens and bundled fonts | `git init --initial-branch=main .`, `git check-ignore`, `Get-FileHash sources/* -Algorithm SHA256`, `npm.cmd install --no-fund --fetch-retries=0 --fetch-timeout=30000` passed after the font version fix. All four original source hashes matched the audit. npm install reported zero advisories. | Inspected the source and kit inventory. Checked English Home and Hindi Shop typography. | Continue with DAT-01 and DAT-03–07 when Phase 01 starts. |
| 2026-12-06 | 00 · FND-05–08 | Responsive public shell, localized planned routes, persistent language control and smoke suite | `npm.cmd run format:check`, `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run build`, `npm.cmd test` passed. Playwright started `npm run dev -- --port 3100`. Chrome 158.0.8127.108 ran 7 passing checks and skipped the duplicate HTTP inventory check on mobile. Browser assertions covered anonymous links, keyboard skip/focus, locale persistence and fallback, 14 planned section responses and 8 unmounted/unknown URL responses. | Inspected English Home and Hindi Shop screenshots at 1440×900 and 320×800 CSS pixels. Mobile was emulated with reduced motion. | Hindi copy review and physical-device/accessibility coverage remain later work. |
| 2026-12-06 | 00 · FND-09 | Proposed migration, role/ownership/assignment checks, scoped review, and safe adapter boundary | Reviewed `docs/06_PHASE_01_PLAN.md` against the architecture v1.0 and requirements v0.4 | Cross-checked route ownership and the migration sequence against DAT-01–11. | Database, authentication, seed and adapter implementation begin in Phase 01. |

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

## Handoff procedure
Read this file and relevant specs before next phase. Summarize what exists, what is verified, what is blocked and the next small coherent implementation slice. Never delete remaining tasks or silently mark them complete.
