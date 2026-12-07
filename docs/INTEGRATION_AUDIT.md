# Hosted functional audit

The audit used Chrome against the live Vercel app and production-mode regression tests against isolated local fixtures. The hosted run created a fictional buyer, made-for-you request, private messages and commission projects. It used the existing fictional staff accounts for protected workspaces. Production inventory and existing user records stayed outside mutation tests.

| Workflow | Result | Evidence |
| --- | --- | --- |
| Fresh buyer account | Pass | Public registration, Buyer workspace, sign-out, sign-in and duplicate signup rejection. A restricted Supabase query confirmed one buyer row and the expected password-hash format without exposing the hash. |
| Public and workspace navigation | Pass with a transient timeout | Swept 65 public desktop URLs, eight representative mobile URLs, and 60 workspace and linked section checks across six accounts. Lattice wood box timed out in the first sweep and loaded on independent retry. |
| Catalogue and purchase routing | Pass | Clicked the database-derived purchase link for each of the 22 published listings. Blue-run glaze vessel and Brass ripple tray passed on isolated retry. Round shoulder vessel direct checkout displayed the reservation control with a signed-in buyer. A missing slug and mismatched listing-type routes returned 404. |
| Checkout authentication handoff | Fixed | Sign-in and buyer registration now retain an allowlisted purchase or commission route. Regular login continues to open Home. Automated cases exercise a failed sign-in retry, registration from a commission, and rejection of an external return URL. |
| Live order messaging | Pass | Buyer and maker used separate sessions on a new made-for-you order. Verified bilingual sample rendering and originals, unsupported-language handling, polling, read state, image attachment scope, microphone recording and audio playback with a synthetic Chrome capture device. |
| Buyer-only commission phone simulation | Pass | Started a live fictional brief, simulated a missed call, retried it, and received the scripted response without a maker sign-in. |
| Full live buyer and maker commission | Fail | Two hosted runs stalled on different actions with the button in its pending state. One stalled around reference review and marking the call heard. The other appeared stuck when sending the missed-call sample, though the missed call later existed in Supabase. Neither project had a reference-review timestamp or proposal at the time of the database inspection. |
| Store payment, maker confirmation, fulfilment and case routing | Local regression | Simulated end-to-end flows ran against isolated fixtures. The live catalogue sweep stopped before reserving or consuming shared stock. |
| Dynamic artisan and contributor onboarding, secure owner bootstrap, staff invitations and story claims | Missing from current product | Public registration creates a buyer. Existing admin-provisioned artisans, existing coordinator assignments, buyer contributions and private story review are distinct available workflows. |
| Installed speech voices and real device checks | Device-dependent | An emulated viewport and a synthetic microphone exercise browser controls. Installed Hindi and Bengali voices, native AR, and physical microphone and assistive technology behaviour require real devices. |

See the [bug register](BROKEN_FUNCTIONALITY_REGISTER.csv) and the [listing-by-listing catalogue matrix](CATALOGUE_COMMERCE_MATRIX.csv). QA credentials are stored only in ignored local files. Any durable live fixture remains fictional and identifiable as QA.

Local checks passed with 31 data tests, 68 baseline production-mode browser tests, five targeted checkout and account browser tests, formatting, lint, type checking, and the production build. The browser suites recorded 40 baseline skips and one targeted skip for fixture requirements, opt-in runs, or duplicate viewport coverage.
