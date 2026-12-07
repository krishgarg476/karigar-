# Deployment readiness

The release supports a local Next.js and PGlite demonstration and a separately seeded Supabase PostgreSQL demonstration. Keep the local routes, simulations and reproducible fixtures for authoring and acceptance. Real service activation requires a separate reviewed deployment and operator authorization. [Hosted setup](HOSTED_DEMO_SETUP.md)

| Area | Production decision and verification |
| --- | --- |
| PostgreSQL | Run forward migrations via the privileged session pooler and connect the app through the restricted transaction pooler. Test the hosted preview, review connection limits, and rehearse backup and restore separately for live readiness. |
| Identity | Choose production email delivery and session custody. Keep role assignments operator-controlled and review session revocation, throttling and recovery. Use a scoped `EMAIL_API_KEY` and allowlisted sender. |
| Private media | Use separate public and restricted object storage. Private evidence needs scoped reads, file scanning and approved retention. Use `MEDIA_BUCKET`, `MEDIA_REGION` and a workload identity. |
| Language and phone | The current order processor settings and signed sandbox callback are listed in the environment guide. Evaluate approved languages, speech and high-impact wording using reviewed synthetic examples in staging. Choose the production phone vendor, secure the callback with its verified signing scheme and decide recording consent and retention. |
| Payments and fulfilment | Decide fees, tax, fund flows, payout authority, stock custody and fulfilment policy. Stage with test credentials and verified webhooks using `PAYMENT_WEBHOOK_SECRET`, `FULFILMENT_API_KEY` and provider-specific least-privilege access. |
| Hosting and resilience | Monitor queue failure, auth incidents and availability, keep private text out of logs, and exercise database backups. Use `KARIGAR_PUBLIC_BASE_URL` for a permitted public story-card origin. |

The application provides `/api/health`, safer response headers and PGlite archive and restore commands. Optional language processing and loopback embeddings have their own settings. Live payments, shipping, telephony and email delivery are separate release gates. Source decisions OD-01–13 and unresolved DP-01–07 remain subject to review. [Project control](00_CONTROL.md) · [Setup](PRODUCTION_SETUP_GUIDE.md) · [Active environment variables](ENVIRONMENT_VARIABLES.md) · [Security evidence](PRODUCTION_SECURITY_REPORT.md)
