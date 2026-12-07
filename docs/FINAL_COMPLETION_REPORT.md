# Karigar local beta completion report

The release preserves the story-led public website, the four distinct commerce paths, buyer and maker communication, and the Buyer, Artisan, Coordinator and Central Admin workspaces. The local product uses the same PGlite records throughout. The roadmap’s external-service, physical-device and content-volume gates remain open where verification or assets are unavailable. [Current status](STATUS.md) · [QA evidence](FINAL_QA_REPORT.md)

## Product inventory

| Area | Included in the local release |
| --- | --- |
| Public discovery | Nine homepage chapters, Explore and contribution, attribution and engagement, typed search, 20 artwork listings, six curated collections, seven public maker profiles and five crafts in Jaipur and Prayagraj. The 14 journal entries include two source-attributed features. |
| Commerce | Store custody and unique stock reservation, maker-held availability, maker-approved configuration and revision, and guided commission. Studio authors all four offer types. Central custody receipt and maker terms are separate actions. |
| Communication | Scoped messaging and attachments, local sample translation, voice recording, installed-device narration, read receipts, notification links and simulated phone delivery. A scripted phone-only commission can run without Studio. |
| Operations | All four role workspaces, private review, independent story and selling decisions, tasks and field visits, Help ownership and evidence, fulfilment, notifications and finance views. |
| Creative | Seven browser video and poster pairs, four ceramic forms in a procedural gallery, a 48-frame clay interaction, three opt-in ambience tracks, artwork inspection, scale and shared visuals. M01–M21 retain their evidence in the traceability register. |
| Optional experiences | Illustrated workshop, procedural textile study, installed-device artwork narration, lexical search alternatives and printable QR story cards. Physical AR and immersive panorama remain open. |

The local asset directory contains eight original and seven browser MP4 files, 136 WebP files, two PNG source illustrations and three MP3 ambience files. The asset manifest also identifies procedural sources and pending media. The separate showcase contains 17 buyers, 32 orders, 12 commission projects, 106 messages, 20 coordinator tasks, 12 field visits, 10 outreach leads, 12 Help cases, 644 notifications and four simulated payouts.

## Workspace inventory

- **Buyer** has overview, orders, commissions, messages, saved records, contributions, Help, settings and notifications.
- **Artisan Studio** has overview, artwork, orders and requests, commissions, messages, stories, availability and pricing, earnings and payouts, Help, settings and notifications.
- **Local Coordinator** has overview, assigned makers, onboarding, field visits, tasks, visual brief delivery, activity and notifications.
- **Central Admin** has overview, buyers, artisans, maker listings, orders, commissions, messaging status, support, payments and payouts, coordinator management, reports, settings, notifications and operational search.

## Browser screenshots

The captures come from the local production build. Mobile uses a Chrome viewport emulation. The four dashboard captures use the populated operational showcase. The full captures are stored under `.karigar-local/master-screenshots/`.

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

Use `npm.cmd ci`, `npm.cmd run db:setup` and `npm.cmd run dev` from the workspace. The operational showcase is a separate command and cluster. The latest checkpoint is the commit named **Verify the local Karigar beta and document release gates**. Keep the committed content separate from the ignored database and browser artifacts. [Access guide](DEMO_ACCESS_GUIDE.md) · [Walkthrough](BETA_DEMO_GUIDE.md) · [Open release gates](FINAL_REMAINING_TASKS.md) · [Deployment boundaries](DEPLOYMENT_READINESS.md)
