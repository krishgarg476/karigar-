# Ordered implementation roadmap

No fixed dates assumed. Work in vertical slices; each phase ends with a runnable application and recorded evidence. IDs are in backlog.csv. If an existing repo has work, audit first and adapt without discarding it.

| Phase | Scope | Exit gate |
|---|---|---|
| 00 Foundation | Repository audit/scaffold, dependency selection, Git, environment example, app shell, tokens, localization shell, route plan, quality tooling, DB migration plan | Development server runs; build/lint/typecheck/test smoke passes or blockers recorded; public shell usable on desktop/mobile |
| 01 Data and access | PostgreSQL schema/migrations/seed, auth, role and ownership checks, story-review tokens, media registry and demo adapters | Seed accounts and data load; anonymous browsing, protected routes and negative role tests pass; no private fields in public responses |
| 02 Public discovery | Home static editorial composition, Explore, story detail, contributions, Shop/filter/sort, artwork detail, maker directory/profile, search, supporting pages | Connected story-maker-piece-listing navigation; filters deep-link; trust labels and four listing types shown; protected actions route to sign-in |
| 03 Commerce | Four listing types; store reservation/checkout, maker availability, bounded configurator/review, structured changes; buyer order records | Race-safe inventory test, no premature payment, option validation and immutable snapshots; demo labels and fee breakdown |
| 04 Commission and communication | Brief/review, chat-first project, references, digital/physical route, call/translation simulator, proposal versions, both approvals, advance/milestones | Cross-role project flows work on same record; reference-review and same-version checks; missed/ambiguous calls and translation concerns handled |
| 05 Workspaces | Buyer, Studio, Coordinator, Central Admin all sections; notifications, cases, activity, story-only review and operational handoffs | All sections reachable and functional at course depth; coordinator assigned scope; case owner/status/history; admin search; no moderation UI |
| 06 Creative lab | Prototype woven/ink/fabric/print/thread effects, clay scrub, 3D gallery, artwork inspect, configurator, map, audio, shared transitions separately | Each effect has standalone demo, fallback, asset provenance and performance check; approved assets selected |
| 07 Cinematic integration | Integrate homepage chapters, story/maker/gallery motion, media, scroll, optional sound, product microinteractions; add AR or panorama only if feasible | Real devices tested; no navigation blocking; reduced motion and static alternatives; one WebGL context where practical; core flows unaffected |
| 08 Beta QA | All FRs, E2E journeys, accessibility, perf, security, copy/provenance, deployment, demo guide | Acceptance checklist complete with test evidence or explicit blockers; no claim of live ops |
| 09 Optional enhancements | AR, procedural textile, virtual panorama, audio guide, semantic discovery, QR artwork stories, etc. | Separate feature review and tests; no unapproved business-policy changes; can be deferred without losing register |

## Priority within phases
Build thin vertical slices before breadth: one story + maker + listing → one complete sale → one configurable item → one commission → all role handoffs. Expand the catalogue and optional creative scenes after those work. Public website may be visually polished as soon as foundation exists, but do not let animations delay correctness.

## Core demo walkthroughs
A: contribution → attributed public story → outreach candidate → assigned coordinator → maker story confirmation and separate selling approval → official listing → purchase → fulfilment and payout simulation → Help.
B: Made for you → bounded choices → review → written message and local-language call simulation → capacity confirmation (unless explicit slot) → simulated payment → immutable order configuration → structured change request if needed.
C: commission → reviewed brief/images → digital image link or disclosed physical brief fee + simulated coordinator delivery/review → async translated conversation → maker-reviewed proposal → buyer revision → same-version approval by both → simulated advance → production milestones and Help.
Also test exact-piece maker-held request and store-held concurrency. Never equate a demo status with real-world completion.
