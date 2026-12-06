# Karigar repository instructions

Read README.md, docs/00_CONTROL.md, docs/STATUS.md, docs/01_ROADMAP.md and relevant specs before changing code. Read the corresponding original source when behavior is uncertain. Do not treat this kit as overriding source requirements. Follow the current phase only. Preserve existing working files, inspect package manifests and version compatibility, and use the existing stack if suitable; report any proposed migration first. Keep public marketing, transactional components and server domain services separate.

## Non-negotiables
- Preserve all required pages, roles and flows. Never silently drop a feature or mark it done without evidence.
- Public browsing is anonymous. Protected interactions require sign-in. Email/password; mobile is additional contact. Successful sign-in returns home. Account control opens the appropriate workspace. Buyer and Artisan are distinct account roles; no dual-role account.
- Server-side authorization on every protected resource and mutation. Coordinator assigned scope only. Never expose private maker/contributor contacts or payouts publicly. No public role escalation or demo bypass of production auth.
- Separate community attribution, maker story confirmation, partnership, and listing approval. No purchase from community posts.
- Four listing types, four purchase paths; no generic cart that erases distinctions. Keep maker-approved terms, immutable order/config snapshots, transactional inventory reservation, immutable issued proposals and same-version approvals.
- AI translates/transcribes/drafts/relays; never accepts, prices, verifies identities or agrees on someone's behalf. Preserve original and translated forms; ambiguous consequential terms require review. Phone is asynchronous, not a live bilingual call.
- External calls, payments, payouts, inventory, physical delivery and shipments are visibly DEMO until separately approved and implemented. Seed records/portraits are illustrative. No fabricated testimonials or documentary claims. No complex AI shopping bot, auctions, social graph or native mobile app. Moderation UI is deferred, but trust/report/correction principles are retained.
- No real external calls, payments, messages or publication of user data during demo tests. Use adapters and explicit simulation mode. Never commit secrets.
- Use design tokens, accessible components, localized strings and shared domain state. No random gradients, template-looking generic cards, fake data presented as real, or gratuitous animation. Respect reduced motion, keyboard, mobile, low bandwidth and opt-in audio. Load WebGL on demand.

## Working method
Inspect first; plan the smallest coherent change; implement; run lint/typecheck/tests/build and targeted browser checks when available; report exact commands, failures and files. Do not claim visual inspection if unavailable. Record task IDs and evidence in docs/STATUS.md, update backlog only for verified work. Preserve unfinished items and blockers. Record new proposed choices in the decision log. When an acceptance gate fails, repair or mark blocked before moving on. Keep changes reviewable and avoid rewriting unrelated modules.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
