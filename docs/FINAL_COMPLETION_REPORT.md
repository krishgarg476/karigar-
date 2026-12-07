# Karigar local beta completion report

The release preserves the story-led public website, the four distinct commerce paths, buyer and maker communication, and the Buyer, Artisan, Coordinator and Central Admin workspaces. The local product uses the same PGlite records throughout. The roadmap’s external-service, physical-device and content-volume gates remain open where verification or assets are unavailable. [Current status](STATUS.md) · [QA evidence](FINAL_QA_REPORT.md)

## Product inventory

| Area | Included in the local release |
| --- | --- |
| Public discovery | Nine homepage chapters, Explore and contribution, attribution and engagement, typed search, 22 artwork listings, six curated collections, seven public maker profiles and five crafts in Jaipur and Prayagraj. The 16 journal entries include two source-attributed features. |
| Commerce | Store custody and unique stock reservation, maker-held availability, maker-approved configuration and revision, and guided commission. Studio authors all four offer types. Central custody receipt and maker terms are separate actions. |
| Communication | Scoped messaging and attachments, local sample translation, optional consented translation and transcription for orders, voice recording, read receipts and simulated phone delivery. A scripted phone-only commission can run without Studio. The new phone sandbox verifies signed events and replays without dialing out. |
| Operations | All four role workspaces, private review, independent story and selling decisions, tasks and field visits, Help ownership and evidence, fulfilment, notifications and finance views. |
| Creative | Seven browser video and poster pairs, four ceramic forms in a procedural gallery, a 48-frame clay interaction, three opt-in ambience tracks, artwork inspection, scale and shared visuals. M01–M21 retain their evidence in the traceability register. |
| Optional experiences | Navigable pottery room and illustrated fallback, native AR entry and five scaled models, textile study, on-device narration and transcripts, genuine local model search and printable QR story cards. Camera placement and authentic photographic panorama acceptance remain open. |

The local asset directory contains eight original and seven browser MP4 files, 138 WebP files, two PNG source illustrations, three MP3 ambience files and ten GLB/USDZ model files. The asset manifest identifies other procedural sources and pending media. The separate showcase contains 17 buyers, 32 orders, 12 commission projects, 106 messages, 20 coordinator tasks, 12 field visits, 10 outreach leads, 12 Help cases, 644 notifications and four simulated payouts.

The reconciled register reports 155 Done and ten Partial out of 165 tasks, or 93.94% Done. The continuous discovery-to-sale test closes QA-02. Model-based local discovery closes OPT-05. The other release gates remain defined in the twenty-row acceptance matrix. [Acceptance report](FINAL_ACCEPTANCE_REPORT.md) · [Performance](PERFORMANCE_REPORT.md) · [Accessibility](ACCESSIBILITY_REPORT.md) · [Rights](MEDIA_PERMISSIONS_REPORT.md)

## Workspace inventory

- **Buyer** has overview, orders, commissions, messages, saved records, contributions, Help, settings and notifications.
- **Artisan Studio** has overview, artwork, orders and requests, commissions, messages, stories, availability and pricing, earnings and payouts, Help, settings and notifications.
- **Local Coordinator** has overview, assigned makers, onboarding, field visits, tasks, visual brief delivery, activity and notifications.
- **Central Admin** has overview, buyers, artisans, maker listings, orders, commissions, messaging status, support, payments and payouts, coordinator management, reports, settings, notifications and operational search.

## Browser screenshots

The final captures come from the local production build. Mobile uses a Chrome viewport emulation. The role snapshots use a private copy of the populated operational showcase. Final screenshots are under [`.karigar-local/release-screenshots/`](../.karigar-local/release-screenshots/). The previous checkpoint’s full-size captures remain available below for reference.

Current screenshots include [the film homepage](../.karigar-local/release-screenshots/home-desktop.jpg), [mobile Home](../.karigar-local/release-screenshots/home-mobile.jpg), [journal](../.karigar-local/release-screenshots/journal-desktop.jpg), [typed search](../.karigar-local/release-screenshots/global-search-desktop.jpg), [semantic results](../.karigar-local/release-screenshots/semantic-results-desktop.png), [AR entry and fallback](../.karigar-local/release-screenshots/ar-entry-and-fallback-mobile.png), [immersive workshop](../.karigar-local/release-screenshots/immersive-workshop-desktop.png), [textile study](../.karigar-local/release-screenshots/textile-desktop.jpg), [audio guide](../.karigar-local/release-screenshots/workshop-audio-controls-desktop.png), [order messages](../.karigar-local/release-screenshots/order-messaging-desktop.png) and [commission workspace](../.karigar-local/release-screenshots/commission-desktop.png).

| View | Desktop | Tablet or mobile |
| --- | --- | --- |
| Complete homepage | [Desktop](../.karigar-local/master-screenshots/home-desktop.jpg) | [Tablet](../.karigar-local/master-screenshots/home-tablet.jpg) · [Mobile](../.karigar-local/master-screenshots/home-mobile.jpg) |
| Explore | [Desktop](../.karigar-local/master-screenshots/explore-desktop.jpg) | [Mobile](../.karigar-local/master-screenshots/explore-mobile.jpg) |
| Shop | [Desktop](../.karigar-local/master-screenshots/shop-desktop.jpg) | [Mobile](../.karigar-local/master-screenshots/shop-mobile.jpg) |
| Artwork | [Desktop](../.karigar-local/master-screenshots/artwork-desktop.jpg) | [Mobile](../.karigar-local/master-screenshots/artwork-mobile.jpg) |
| Maker profile | [Desktop](../.karigar-local/master-screenshots/maker-desktop.jpg) | [Mobile](../.karigar-local/master-screenshots/maker-mobile.jpg) |
| 3D gallery | [Desktop](../.karigar-local/master-screenshots/gallery-desktop.jpg) | [Mobile](../.karigar-local/master-screenshots/gallery-mobile.jpg) |
| Configurator | [Desktop](../.karigar-local/master-screenshots/configurator-desktop.png) | [Mobile](../.karigar-local/master-screenshots/configurator-mobile.png) |
| Messages | [Desktop](../.karigar-local/master-screenshots/messaging-desktop.png) | [Mobile](../.karigar-local/master-screenshots/messaging-mobile.png) |
| Commission workspace | [Desktop](../.karigar-local/master-screenshots/commission-desktop.png) | [Mobile](../.karigar-local/master-screenshots/commission-mobile.png) |
| Buyer workspace | [Desktop](../.karigar-local/master-screenshots/buyer-desktop.jpg) | [Mobile](../.karigar-local/master-screenshots/buyer-mobile.jpg) |
| Artisan Studio | [Desktop](../.karigar-local/master-screenshots/studio-desktop.jpg) | [Mobile](../.karigar-local/master-screenshots/studio-mobile.jpg) |
| Coordinator | [Desktop](../.karigar-local/master-screenshots/coordinator-desktop.jpg) | [Mobile](../.karigar-local/master-screenshots/coordinator-mobile.jpg) |
| Central Admin | [Desktop](../.karigar-local/master-screenshots/admin-desktop.jpg) | [Mobile](../.karigar-local/master-screenshots/admin-mobile.jpg) |
| Illustrated workshop | [Desktop](../.karigar-local/master-screenshots/workshop-desktop.jpg) | [Mobile](../.karigar-local/master-screenshots/workshop-mobile.jpg) |

## Run and present

Use `npm.cmd ci`, `npm.cmd run db:setup` and `npm.cmd run dev` from the workspace. The operational showcase is a separate command and cluster. Keep the committed content separate from the ignored database and browser artifacts. [Access guide](DEMO_ACCESS_GUIDE.md) · [Walkthrough](BETA_DEMO_GUIDE.md) · [Open release gates](FINAL_REMAINING_TASKS.md) · [Deployment boundaries](DEPLOYMENT_READINESS.md)
