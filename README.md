# Karigar

Karigar is a story-led Indian craft discovery and marketplace project. The Phase 00 application is a bilingual public preview with planned pages for later capabilities. Consult [current status](docs/STATUS.md) for verified work and [the roadmap](docs/01_ROADMAP.md) for the ordered phases. Keep the original sources intact.

## Run locally

Use Node.js 24 LTS or Node.js 26 and npm 11 or later.

```sh
npm ci
npm run dev
```

Open [the local preview](http://127.0.0.1:3000). The app defaults to demo mode. Optionally copy `.env.example` to `.env.local` to set it explicitly. The preview requires zero credentials or external services. For a production-mode preview, run `npm run build` followed by `npm start`.

## Verify changes

```sh
npm run format:check
npm run lint
npm run typecheck
npm run build
npx playwright install chromium
npm test
```

Playwright starts its own development server on port 3100. Set `PLAYWRIGHT_CHANNEL` to `chrome` or `msedge` to use an installed browser instead of downloading Chromium. On Windows PowerShell, use `$env:PLAYWRIGHT_CHANNEL = 'chrome'` before `npm.cmd test`.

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
- `docs/06_PHASE_01_PLAN.md`: proposed route boundaries, migrations, authorization and demo setup for data and access
- `src/` and `tests/`: application source and browser smoke tests
- `agent-prompts/`: copyable prompts for phased development
- `sources/`: the four original uploaded documents, unchanged in content

The cinematic chapters, assets and effects remain tracked under their own roadmap gates.
