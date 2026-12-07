# KARIGAR acceptance results

The service journey runs in production Chrome with independent Buyer, Artisan, Local Coordinator and Central Admin sessions. A second coordinator exercises assignment denials. An anonymous review session uses only the scoped review link. The test creates an isolated PGlite directory, restarts the app for the local recovery handoff and reopens the database after the browser flow to verify the joined records and immutable order snapshot.

The buyer contributes a story. Central Admin creates the outreach candidate and assigns fieldwork. The coordinator records the visit and attaches evidence. The maker requests a correction on a scoped link, sets a Studio password via local recovery and confirms the public profile, a story, selling and the listing separately. The buyer requests the exact maker-held bowl, waits for availability, simulates payment, follows delivery and receives a Help decision. Store custody is covered by the separate store path and authoring checks, since this artwork remains with its maker.

| Acceptance area | Evidence |
| --- | --- |
| T01–T04 | Public discovery, typed filters, role destinations, scoped review, private leads and distinct artwork actions are exercised by the public, access and journey browser suites. |
| T05–T10 | Commerce and commission integration tests verify reservation races, release, idempotency, maker-held confirmation, configuration constraints, immutable terms, reference review and same-version approval. Browser tests exercise both exact-piece paths, made for you and commission. |
| T11–T14 | All four workspaces and section links are covered. Field evidence denials and scoped access are tested in the connected journey and domain checks. |
| T15–T18 | Provenance is recorded. Public distribution rights, full Hindi review, native assistive technology, physical device coverage and field performance remain open. |
| T19 | Journey A passed as one browser test. Journeys B and C and the exact-piece paths have existing browser and data coverage. Support failure and eligibility assertions remain in the domain suites. |
| T20 | The local production-mode build and health check are covered. A hosted staging smoke test remains open. |

See [the criterion matrix](FINAL_ACCEPTANCE_MATRIX.csv), [the status log](STATUS.md) and the [remaining external gates](FINAL_REMAINING_TASKS.md).

## Local semantic discovery

The pinned multilingual E5 model ran on CPU. The incrementally refreshed index contains 54 published records. Nine judged natural-language queries cover English, Devanagari Hindi, Bengali and Roman Hindi. The keyword baseline had no relevant match in the returned results for this long-query set. The hybrid mean reciprocal rank was .707 and precision at three was .444. Roman Hindi remains weaker in this sample. Typing and filters continue to use the same published catalogue. The index does not consume private conversations, accounts or evidence. [Model and evaluation commands](PRODUCTION_SETUP_GUIDE.md)

```powershell
npm.cmd run build
$env:PLAYWRIGHT_CHANNEL = 'chrome'
$env:KARIGAR_TEST_PRODUCTION = '1'
$env:KARIGAR_TEST_PORT = '3141'
$env:KARIGAR_JOURNEY = '1'
npm.cmd test -- tests/discovery-to-sale.spec.ts --project desktop --workers=1 --trace off --output .karigar-local/final-journey
```

Leave tracing off for this test because its local recovery and story review URLs contain temporary credentials. Screenshots are optional with `KARIGAR_CAPTURE_SHELL=1` and remain in the ignored output directory.
