# Karigar

Karigar is a story-led Indian craft discovery and marketplace project. The bilingual public preview connects an editorial journal, maker profiles, the illustrative catalogue and local demo accounts. Consult [current status](docs/STATUS.md) for verified work and [the roadmap](docs/01_ROADMAP.md) for the ordered phases. Keep the original sources intact.

The hosted demonstration runs on Vercel and Supabase. [Open the Karigar demonstration](https://karigar-green.vercel.app)

## Features and architecture

- Browse a cinematic homepage, a craft journal, maker profiles, and 22 illustrative works. Shop links, typed search, and filters share the published catalogue. The 3D gallery, navigable workshop, audio guides, and AR previews have accessible alternatives.
- Discover local specialties on Home and the unfiltered Shop. Choose a region or opt into browser location to spotlight published crafts and pieces within 100 km of Jaipur or Prayagraj. Only the region preference is stored on the device; coordinates stay in the browser. Regional promotions link to the existing filtered catalogue.
- Explore those specialties on a draggable, zoomable street map. City pins and discovery circles select the same regional collection, with local crafts and maker/piece counts. Zoom controls, keyboard navigation, a reset view and manual region selection work alongside touch gestures. Map tiles are served by OpenStreetMap; browser tests use a labelled local tile fixture.
- Follow four distinct commercial paths. Store-held pieces have a reservation flow, maker-held pieces require availability confirmation, made-for-you works use maker-approved options, and commissions use versioned proposals and mutual approval.
- Buyers and makers share private messages, attachments, order history, and Help cases. Operational workspaces use the same records with role and assignment checks.

The application uses Next.js App Router, React, and TypeScript. Tailwind CSS and local styles define the editorial and workspace interfaces. GSAP, Three.js, and React Three Fiber support motion and on-demand 3D. The Next.js server uses PGlite locally and can use Supabase PostgreSQL for the hosted demonstration. Route handlers and server actions call the same domain services under `src/server/data`. The database holds private records and publishes a limited catalogue projection. Playwright and Node’s test runner verify routing, permissions, data integrity, and workflows. [Architecture](docs/02_ARCHITECTURE.md)

| Role | Workspace | Example address |
| --- | --- | --- |
| Buyer | `/buyer` | `buyer@karigar.test` |
| Artisan | `/studio` | `artisan@karigar.test` or `river-artisan@karigar.test` |
| Local Coordinator | `/coordinator` | `coordinator@karigar.test` or `river-coordinator@karigar.test` |
| Central Admin | `/admin` | `admin@karigar.test` |

## Run locally

Use Node.js 24 LTS or Node.js 26 and npm 11 or later.

```sh
npm ci
npm run db:setup
npm run dev
```

Open [the local preview](http://127.0.0.1:3000). The embedded PostgreSQL database lives in the ignored `.karigar-db` directory by default. Setup applies the SQL migrations and loads fictional records. The first seed prints a generated password for the new demo accounts. Set `KARIGAR_DEMO_PASSWORD` in the environment or your ignored `.env.local` before setup if you want to choose the password. Rerunning seed preserves existing passwords.

See [where KARIGAR stores accounts, messages, and recovery emails](docs/LOCAL_BACKEND_AND_EMAIL.md) for the local database paths and the distinction between the recovery queue and live email delivery.

Sign in as `buyer@karigar.test`, `artisan@karigar.test`, `coordinator@karigar.test` or `admin@karigar.test`. After sign-in, use Account in the header to open the corresponding workspace. The anonymous `/api/catalogue` endpoint shows the linked example records. A production-mode local preview uses `npm run build` followed by `npm start`.

Start public discovery with [Clay and light](http://127.0.0.1:3000/explore/clay-and-light), then visit Courtyard Clay and Low clay bowl. The journal also accepts public demo stories and comments from a buyer account. Use the supplied image pack [manifest](Karigar_Web_Images/image-manifest.csv) for the source and dimensions of the rendered stills.

As a buyer, reserve and simulate payment for Low clay bowl, request Border cloth, or configure and review Fluted planter. Open Account to find orders, accepted terms, status and order Help. Use the maker accounts in separate browser profiles to respond in Studio. `artisan@karigar.test` represents Courtyard Clay and `river-artisan@karigar.test` represents River Loom. Central Admin advances simulated store fulfilment.

For a commission, start from Woven wall study, review the brief and reference pack, then open the project from Account. The conversation’s Simulation options contain English and Hindi lines with built-in demo translations. For other cross-language text, the sender confirms the wording before the project can advance. Use River Loom’s artisan account for reference review, readback and maker approval, and `river-coordinator@karigar.test` for the assigned print-delivery route. Buyer and maker approve the same issued version before the simulated advance becomes available.

For a workspace walkthrough, open Help as a Buyer or Artisan and submit a case with a reason and optional evidence. Use Central Admin to select an owner, priority and next action. Open Coordinator Management to assign a maker and route a field task. The assigned coordinator can record a visit and upload evidence from Assigned Tasks. Studio contains the maker's separate story, selling, profile and listing decisions. Each participant can follow their own case and notifications from Account.

Central Admin can provision an Artisan account from a maker's operational record. The maker sets their password through the existing recovery form and local demo outbox. The outbox is an operator command for this local preview.

Run `npm run db:setup` after updating an existing database to apply pending forward migrations and retain the demo fixtures. Seed replay preserves existing passwords, holds and orders. A successful simulated payment for either finished piece consumes its unique stock in that database. Use the decline or release action to demonstrate checkout while keeping the piece available.

Standard setup also loads the public showcase of 22 artworks, seven fictional maker profiles and 16 journal entries. Two researched textile features include links to their sources. Run `npm run db:setup -- --canonical` with a fresh, separate `KARIGAR_DB_DIR` for browser fixtures that expect the original four-item catalogue. The canonical flag leaves previously expanded databases intact.

For populated workspaces, run `npm.cmd run demo:showcase` in PowerShell. The command creates its own ignored database and preserves it when rerun. Use the [account guide](docs/DEMO_ACCESS_GUIDE.md) to start it and the [walkthrough](docs/BETA_DEMO_GUIDE.md) to present it. Configure `KARIGAR_PUBLIC_BASE_URL` when a printed story card will be scanned from another device.

The homepage opens with a poster and optional silent films. **Enter the 3D gallery** loads the procedural sandstone room on demand. Use the scroll path or the gallery position buttons. On an artwork page, use **Magnify illustration**, **Inspect in 3D** and, where available, **View in your space**. Native camera placement needs a supported Android or iOS device and reachable HTTPS. Visit `/workshop` for the navigable pottery room, narrated process stops and the textile study. Use `/device-check` for the physical acceptance walkthrough.

The database uses a single application process. Stop that process before running a command against the same on-disk database, then restart the application to open the printed path.

- `npm run db:migrate` applies pending schema migrations.
- `npm.cmd run db:backup -- <archive.tar.gz>` archives the stopped local cluster. `npm.cmd run db:restore -- <archive.tar.gz> <new-directory>` reopens a trusted archive in a new directory. See [backup and recovery](docs/BACKUP_AND_RECOVERY.md).
- `npm.cmd run demo:reset-passwords` prompts twice for a new hidden password for the six main seeded accounts. Stop the local server first and run it in the same project directory with the same `KARIGAR_DB_DIR`. The command expires their active sessions and recovery links and clears their current login cooldown.
- `npm run demo:review -- a-window-of-cloth` issues a seven-day private link for the story-only fixture. Treat the printed path as a credential.
- `npm run demo:review -- revoke <token>` revokes a previously issued link.
- After submitting the Recover form, run `npm run demo:inbox -- buyer@karigar.test` to retrieve a pending recovery link from the local demo outbox. Links expire after 30 minutes and work once.

Payment, telephone, notification and fulfilment use deterministic simulations. The phrasebook remains available by default. Optional server configuration enables author-consented message translation and transcription for orders. Optional local model setup enables search by meaning without sending public search queries off-device. See the [release setup guide](docs/PRODUCTION_SETUP_GUIDE.md) and [communication boundaries](docs/07_COMMUNICATION.md).

## Environment and deployment

Use `.env.example` as the reference for local configuration. The default `KARIGAR_MODE` is `demo`. `KARIGAR_DB_DIR` selects the local PGlite folder. `KARIGAR_PUBLIC_BASE_URL` changes the destination encoded on printable story cards. Configure credentials only in an ignored `.env.local` file or a deployment secret store. The site runs without a language API key or model download. `npm run search:index` refreshes the optional indexed public search, and `npm run media:export-ar` regenerates the AR files that ship with the repository. [Environment reference](docs/ENVIRONMENT_VARIABLES.md)

The local beta runs in one Node.js process with persistent local storage. For a Vercel demonstration, initialize a separate Supabase project with `npm run db:hosted:setup` and run `npm run db:hosted:verify` with the generated restricted login. Vercel uses that login for durable records and private attachments. The privileged migration URI stays on the operator’s machine. Real email, calls, payments, payouts, and shipment delivery require separately approved services. Device-level AR, native accessibility, and broader media permissions remain open. [Hosted setup](docs/HOSTED_DEMO_SETUP.md) · [Deployment readiness](docs/DEPLOYMENT_READINESS.md) · [Known limitations](docs/KNOWN_LIMITATIONS.md)

## Repository and licensing

No project software license has been selected. Dependencies and other third-party assets retain their own terms. The private repository preserves the original development sources and media history. Review research, authorship, source-media terms, and distribution permissions before changing repository visibility or distributing the project. [Media permissions](docs/MEDIA_PERMISSIONS_REPORT.md) · [Third-party notices](docs/THIRD_PARTY_NOTICES.md)

## Verify changes

```sh
npm run format:check
npm run lint
npm run typecheck
npm run test:data
npm run build
npx playwright install chromium
npm test
```

Playwright starts its own development server on port 3100. Set `PLAYWRIGHT_CHANNEL` to `chrome` or `msedge` to use an installed browser instead of downloading Chromium. On Windows PowerShell, use `$env:PLAYWRIGHT_CHANNEL = 'chrome'` before `npm.cmd test`.

When running suites concurrently, give each its own `KARIGAR_TEST_PORT` and PGlite fixture. The creative catalogue suite uses `KARIGAR_SHOWCASE_TEST=1` with the expanded seed. Run public discovery, commerce and workspace regressions against separate canonical fixtures so a completed purchase or a newly published listing cannot change another suite’s starting conditions.

## Continue development

1. Read `AGENTS.md`, `docs/00_CONTROL.md`, `docs/STATUS.md` and the relevant specs.
2. Use `agent-prompts/02-next-phase.md` and the next gate in `docs/01_ROADMAP.md`. Review `docs/06_PHASE_01_PLAN.md` before data and access work.
3. Follow `docs/04_ASSETS.md` for approved media production and record actual paths and provenance in the manifest.
4. Record verified commands, checks and blockers in `docs/STATUS.md` and `docs/backlog.csv`.

## Authority order
- Architecture & Functional Specification v1.0 (3 Nov 2026): latest implementation baseline, proposed for verification.
- Requirements v0.4 (20 Oct 2026): primary product source and decision log. Unratified DP and open OD decisions remain open.
- Requirements v0.1: historical reference only.
- Karigar.pptx: narrative and visual foundation; illustrative interviews are not actual research.
- This kit: implementation and creative proposals, not new approved business policies.

## Files
- `AGENTS.md`: persistent agent instructions
- `docs/00_CONTROL.md`: non-negotiables, source hierarchy and scope
- `docs/01_ROADMAP.md`: ordered phases with exit gates
- `docs/02_ARCHITECTURE.md`: full page/workspace inventory, contracts and data plan
- `docs/03_DESIGN_MOTION.md`: visual system, homepage storyboard, motion registry and reference URLs
- `docs/04_ASSETS.md`: generation prompts, production pipeline and asset targets
- `docs/05_TESTS.md`: acceptance and negative tests
- `docs/backlog.csv`: feature, creative and QA register
- `docs/asset-manifest.csv`: planned assets and provenance tracking
- `docs/STATUS.md`: handoff state, current phase and evidence log
- `docs/FINAL_COMPLETION_REPORT.md`: release scope, evidence and screenshots
- `docs/FEATURE_TRACEABILITY.csv`: original backlog and acceptance cross-reference
- `docs/06_PHASE_01_PLAN.md`: proposed route boundaries, migrations, authorization and demo setup for data and access
- `src/` and `tests/`: application source and browser smoke tests
- `agent-prompts/`: copyable prompts for phased development
- `sources/`: the four original uploaded documents, unchanged in content

The cinematic chapters, assets and effects remain tracked under their own roadmap gates.
