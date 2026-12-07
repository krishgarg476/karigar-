# Deployment readiness

The current release is a local demonstration on Next.js and a single PGlite process. Keep the local routes, simulations and reproducible fixtures for authoring and acceptance. Real service activation requires a separate reviewed deployment and operator authorization.

| Area | Production decision and verification |
| --- | --- |
| PostgreSQL | Evaluate hosted PostgreSQL or Supabase, apply the forward migrations on staging, validate triggers and public views, test contention, and rehearse restore. Use server-only `DATABASE_URL` and a separate migration credential. |
| Identity | Choose production email delivery and session custody. Keep role assignments operator-controlled and review session revocation, throttling and recovery. Use a scoped `EMAIL_API_KEY` and allowlisted sender. |
| Private media | Use separate public and restricted object storage. Private evidence needs scoped reads, file scanning and approved retention. Use `MEDIA_BUCKET`, `MEDIA_REGION` and a workload identity. |
| Language and phone | The current order processor settings and signed sandbox callback are listed in the environment guide. Evaluate approved languages, speech and high-impact wording using reviewed synthetic examples in staging. Choose the production phone vendor, secure the callback with its verified signing scheme and decide recording consent and retention. |
| Payments and fulfilment | Decide fees, tax, fund flows, payout authority, stock custody and fulfilment policy. Stage with test credentials and verified webhooks using `PAYMENT_WEBHOOK_SECRET`, `FULFILMENT_API_KEY` and provider-specific least-privilege access. |
| Hosting and resilience | Monitor queue failure, auth incidents and availability, keep private text out of logs, and exercise database backups. Use `KARIGAR_PUBLIC_BASE_URL` for a permitted public story-card origin. |

The production-mode local bundle provides `/api/health`, safer response headers and PGlite archive and restore commands. Optional language processing and loopback embeddings have their own settings. Hosted database configuration, live payments, shipping, telephony and email delivery are still design boundaries. Source decisions OD-01–13 and unresolved DP-01–07 remain subject to review. [Project control](00_CONTROL.md) · [Setup](PRODUCTION_SETUP_GUIDE.md) · [Active environment variables](ENVIRONMENT_VARIABLES.md) · [Security evidence](PRODUCTION_SECURITY_REPORT.md)
