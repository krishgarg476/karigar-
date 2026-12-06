# Verification plan

Map FR-01–18 from architecture §17 and acceptance §20 into tests. Use Vitest or equivalent for domain transitions and Playwright for actual routes; add DB integration/concurrency tests. No live service calls during tests. Keep test data fictional and distinguish demo environments.

| ID | Verification |
|---|---|
| T01 | Anonymous home/explore/shop/makers/search works; saving/commenting/interested/contributing/checkout/commission/case management requires login; successful email/password registration/sign-in returns home; account opens correct workspace. |
| T02 | Typed search and filters combine, URL persists, craft links filter Shop; community story not in inventory; maker/profile and artwork links accurate. |
| T03 | Story attribution and confirmation/partner distinction displayed; private lead not leaked; story-only link scoped and cannot reach Studio/earnings. |
| T04 | All four listing labels and matching CTA paths; exact pictured piece vs example; custody, fees, timing, terms visible. |
| T05 | Two concurrent reservations for one store piece cannot both succeed; failed/abandoned demo checkout releases reservation per demo rule; payment idempotent. |
| T06 | Maker-held availability request cannot trigger payment before maker confirmation; unavailable/timeout have clear states. |
| T07 | Made-for-you rejects invalid combos server-side; reviewed config/charges and accepted terms remain immutable after listing edits; structured change requires maker acceptance; normal acceptance before payment. |
| T08 | Commission brief/references, distinct thread per project, physical fee/route disclosures, actual reference review required before image-dependent definitive proposal; failed delivery simulation refunded per proposed rule. |
| T09 | Call simulator produces source-language and translated records; missed call/retry/help, translation concern and ambiguous high-impact term handling; no AI authorization. |
| T10 | Issued proposals immutable; buyer v1 + maker v2 cannot authorize advance; same-version approvals required; revisions invalidate applicability of old approvals to new version; milestone and Help linked. |
| T11 | Buyer can view all eight sections and only own records; artisan all ten sections and only authorized maker records; no dual-role workspace access. |
| T12 | Coordinator all seven sections, assignment-only access including direct URL/API and evidence uploads; cannot accept maker terms; central all twelve sections, search and notifications; no unrestricted coordinator finance access. |
| T13 | Help cases have owner/reason/priority/next action/status/evidence/history; central routes field tasks; updates visible across relevant authorized roles. |
| T14 | Public DTO/API never leaks private phone/address/payout/contributor leads; scoped story token; role escalation rejected; test unauthorized read/write for every domain. |
| T15 | All demo external events, sample people/locations/prices visibly labeled; AI/media provenance; no fictional interview represented as fact; no unapproved policy text treated as live. |
| T16 | English/Hindi demo language selector persists as proposed; original/translated message associated; readable Devanagari; final languages open. |
| T17 | Responsive mobile/desktop, keyboard focus, navigation, forms, screenreader labels, contrast, captions/transcripts, reduced motion, sound off by default; no scroll trap or inaccessible canvas-only content. |
| T18 | LCP/INP/CLS measurements on representative devices, no eager expensive 3D or video, offscreen suspend, static fallback and route cleanup; document actual metrics. |
| T19 | Journeys A/B/C across roles on one authoritative DB record, plus both exact-piece purchase paths and support failure. |
| T20 | Build/lint/typecheck/test and deployment smoke; no secrets, no real adapter active in beta; document OD/DP open decisions, policy placeholders and known bugs. |

## Phase gate evidence
Record command, result, test name, browser/device if relevant, commit SHA, and unresolved issues in STATUS.md. Use evidence-backed status only. If an effect is blocked by missing video/model, keep it blocked and use honest static fallback. If no environment is available to run a test, mark not run, not pass.
