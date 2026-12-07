# Local beta QA evidence

## Final cycle results

| Check | Result |
| --- | --- |
| `npm.cmd run format:check`, `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run build` | Passed after the final corrections. |
| `npm.cmd run test:data` | 29 passed, zero failed, zero skipped. Includes provider consent, original preservation, signed synthetic callbacks, semantic index authorization and AR model dimensions. |
| Full Playwright production Chrome regression | 71 passed, zero failed, 37 skipped. The exclusive scenarios were intentional fixture or duplicate-viewport skips. The desktop and mobile scans each checked 19 axe states with zero reported violations after fixes. |
| Targeted expanded catalogue and creative browser run | 10 passed and zero skipped. Real E5 search, the populated catalogue, workshop controls, local speech controls and screenshots ran in both projects. |
| Targeted final creative and visual browser run | 13 passed and one duplicate mobile geometry test skipped. Includes tablet review, scene fallback, sound, QR, product preview and creative motion. |
| Targeted recovery, story review and stock release browser run | Three passed and zero skipped using a separate disk fixture with newly issued temporary tokens. |
| Throttled Chrome performance | Two projects passed, with 23 sampled states per project. [Performance report](PERFORMANCE_REPORT.md) |
| Populated showcase sign-in | Eleven addresses routed correctly in an isolated copy, covering the six main accounts across four roles, four other active makers and a populated buyer. |
| Persistence | Forward migration from the original cluster preserved existing password hashes, accounts, sessions, orders, snapshots, notifications and Flower-cut vessel messages. Isolated backup and restore reopened with all 13 migrations. |
| `npm.cmd audit --omit=dev --json` | Zero production dependency advisories reported at review time. |

The 37 full-regression skips include duplicate viewport writes, access-policy or route checks, plus separately configured token, persistent database, expanded catalogue, local-model, performance and screenshot scenarios. No skipped case was counted as a pass. Live service credentials and native camera, screen-reader and voice checks remain outside the verified local scope.

```powershell
$env:KARIGAR_TEST_PRODUCTION = '1'
$env:PLAYWRIGHT_CHANNEL = 'chrome'
$env:KARIGAR_TEST_PORT = '3170'
$env:KARIGAR_JOURNEY_PORT = '3171'
$env:KARIGAR_JOURNEY = '1'
$env:KARIGAR_ACCESSIBILITY_SWEEP = '1'
node node_modules/playwright/cli.js test --workers=1 --trace off --output .karigar-local/release-verified --reporter json
```

## Test commands

| Command | Evidence |
| --- | --- |
| `npm.cmd ci --dry-run --ignore-scripts --no-audit --no-fund --fetch-retries=0 --fetch-timeout=14000` | Synchronized manifest and lockfile with registry access. ESLint 10 peer compatibility warnings remain from the existing Next.js lint stack. The sandbox-only offline attempt lacked registry metadata. |
| `npm.cmd run db:migrate` and `npm.cmd run db:setup` | Opened the existing development database after migration 010 and editorial seed replay. Existing account (14), session (5), order (3), order message (5), commission (0) and quote (3) counts and the exact saved Flower-cut vessel message content matched. |
| `npm.cmd run demo:showcase -- --verification` twice | Created the isolated operational demonstration database and reopened it with identical counts. |
| `npm.cmd run format:check`, `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run test:data`, `npm.cmd run build` | Formatting, lint, route types, build and 26 data tests passed during the release cycle. |
| `npm.cmd test -- --workers=1 --trace off --output .karigar-local/master-final-regression` | The production desktop and mobile regression run completed with a passing Playwright status and no failed test IDs. Fixture-dependent skips were checked separately where noted below. |
| `npm.cmd test -- tests/workspaces.spec.ts tests/commission.spec.ts tests/commerce.spec.ts tests/messaging.spec.ts --grep 'can open every\|bilingual conversations\|planter configuration\|translation, synchronization' --workers=1 --trace off` | 14 production Chrome checks passed on separate desktop and emulated-mobile sessions. Covers all four workspaces, order audio and attachments, planter configuration and commission approval. |
| `npm.cmd test -- tests/release.spec.ts tests/showcase.spec.ts tests/creative.spec.ts --workers=1 --trace off` | 15 passed, one repeated desktop-only 3D test skipped on mobile. Included independently decoded QR images, keyboard textile controls, public filters, playback, narration fallback and gallery rendering. |
| `npm.cmd test -- tests/authoring.spec.ts --project desktop --workers=1 --trace off` | Passed. The maker published a configurable design, selected an unavailable combination and the buyer received the authoritative price for the remaining permitted choice. |
| `node node_modules/playwright/cli.js test tests/data-access.spec.ts tests/commerce.spec.ts --grep 'pending local recovery\|private review limits\|Development database:' --project desktop --workers=1 --trace off --output .karigar-local/master-token-results` | All three passed against a temporary seeded cluster. A registered buyer released their reservation, a one-use recovery link worked exactly once and a scoped story-review link supported a recorded correction. |

All six supported account routes were also checked in production Chrome using the populated showcase copy. Temporary credentials were used only in that copy.

Browser runs set `KARIGAR_TEST_PRODUCTION=1` and `PLAYWRIGHT_CHANNEL=chrome`. Ports 3131–3133 and separately seeded clusters isolate suites. Built-in fixture skips cover redundant mobile commercial writes, optional expanded-only data, tokens when none were issued by the test operator, and tests reserved for recorded performance runs. Actual device and microphone hardware remain a separate check.

## Database and security

The inventory and proposal suites include concurrent reservations, idempotent payment, old quote integrity after maker configuration revision, same-version buyer and maker approval, typed negative cases, simulated decline and assignment-scoped evidence. The scope checks cover public catalogue data, staff and user roles, ownership of messages, recoveries, scoped asset reads and immutable audit records. Deployment security and a production authorization review remain release gates. [Database audit](DATABASE_AUDIT.md)

## Performance and accessibility

These are short, unthrottled localhost Chrome lab samples. `Layout shift sum` is the sum of layout shifts without recent input during the capture. JavaScript and media sizes use browser-reported encoded resource sizes. `INP` requires interaction samples from representative sessions and was not measured by the initial page-load probe.

| Homepage viewport | LCP | Layout shift sum | JS | Encoded media | Video requests |
| --- | ---: | ---: | ---: | ---: | ---: |
| Desktop 1440 × 900 | 316 ms | 0.0233 | 205 KB | 1.81 MB | 1 |
| Tablet 820 × 1060 | 652 ms | 0.0012 | 159 KB | 1.28 MB | 1 |
| Mobile 320 × 800, reduced motion | 340 ms | 0 | 159 KB | 154 KB | 0 |

The other sampled public pages recorded LCP of 132–208 ms and zero measured layout shift. The numbers reflect local Chrome, with the browser cache allowed between samples. Tests cover skip navigation, keyboard links, labelled filter and textile controls, reduced-motion imagery, optional sound, gallery fallback and aspect-ratio bounds. Full WCAG conformance, physical touch and screen readers require dedicated device testing. [Device checklist](FINAL_REMAINING_TASKS.md)
