# Environment configuration

Store server secrets outside Git. The application binds to loopback by default. Deploy with staged infrastructure credentials issued specifically for this project only after the corresponding approval.

| Variable | Current behavior |
| --- | --- |
| `KARIGAR_MODE` | `demo` is the supported application mode. Other values are rejected. |
| `KARIGAR_DB_DIR` | Defaults to `.karigar-db`. Browser harnesses may override this with a separate directory or `memory://`. A disk cluster supports one serving process at a time. |
| `KARIGAR_PUBLIC_BASE_URL` | Optional authorized origin for printable story cards and QR destinations. A reachable HTTPS preview is needed for scanning on another device and native AR. |
| `KARIGAR_DEMO_PASSWORD` | Local onboarding seed input. Existing password hashes are preserved by a seed replay. The hidden-input reset command is separate. |
| `KARIGAR_SEMANTIC_MODE` | Set to `local` to enable optional Search by meaning. Unset keeps lexical discovery. |
| `KARIGAR_EMBEDDING_ORIGIN` | Defaults to `http://127.0.0.1:8893`. Only HTTP loopback origins are permitted. Redirects are rejected. |
| `KARIGAR_EMBEDDING_MODEL` | Defaults to `intfloat/multilingual-e5-small`. A custom identifier requires a compatible local service and its own index. |
| `KARIGAR_COMMUNICATION_BACKEND` | Defaults to `phrasebook`. `openai` requires explicit processor approval, server credentials and sender consent per message. |
| `KARIGAR_APPROVED_MESSAGE_PROCESSOR` | Set to `openai` only following provider and privacy approval. |
| `KARIGAR_OPENAI_API_KEY` | Scoped server-only project key. Never use a public `NEXT_PUBLIC_` prefix. |
| `KARIGAR_TRANSLATION_MODEL`, `KARIGAR_TRANSCRIPTION_MODEL`, `KARIGAR_SPEECH_MODEL`, `KARIGAR_SPEECH_VOICE` | Optional version and voice choices for the configured provider. The service API must support the selected request and language. |
| `KARIGAR_PHONE_SANDBOX_SECRET` | Enables the local synthetic callback contract. Use a random secret of at least 32 characters. This has no dial-out transport. |
| `PLAYWRIGHT_CHANNEL`, `KARIGAR_TEST_PORT`, `KARIGAR_TEST_DB`, `KARIGAR_TEST_PRODUCTION` | Browser runner settings. Default fixture is isolated in-memory. Set the production flag after a successful build. |
| `KARIGAR_JOURNEY`, `KARIGAR_JOURNEY_PORT`, `KARIGAR_ACCESSIBILITY_SWEEP`, `KARIGAR_MEASURE_RELEASE`, `KARIGAR_SEMANTIC_BROWSER`, `KARIGAR_CAPTURE_SHELL`, `KARIGAR_CAPTURE_RELEASE` | Opt-in QA tasks. The journey uses secondary port 3140 by default. |

The current build does not consume `DATABASE_URL`, hosted identity credentials, payment credentials, storage keys, telephony signing secrets, email credentials or payout tokens. Their integration and approvals remain separate. [Deployment boundaries](DEPLOYMENT_READINESS.md)
