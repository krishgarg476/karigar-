# Where KARIGAR stores your information

KARIGAR uses **Next.js and PGlite**. PGlite runs PostgreSQL inside the Next.js server process and stores the database on disk. The existing application has no Supabase connection, external database host or third-party login service. `KARIGAR_DB_DIR` selects the local database directory. When unset, it points to `.karigar-db` in the repository root. Only one process should open a given on-disk cluster at a time. [Database connection code](../src/server/data/database.ts) · [Environment variables](ENVIRONMENT_VARIABLES.md)

| Information | Storage |
| --- | --- |
| Account email, optional mobile, display name, role and preferences | `karigar.accounts` in PGlite. Email is used as a sign-in identifier. It is private account information. |
| Passwords and login sessions | Passwords use salted scrypt hashes in `karigar.accounts`. The browser receives an HttpOnly session cookie. The database stores the session-token digest and expiration in `karigar.sessions`. |
| Recovery | `karigar.recovery_tokens` records account, digest, expiry and use. `karigar.demo_recovery_outbox` holds the temporary recovery token for the local operator. The link lasts 30 minutes and works once. |
| Makers, listings, orders, commissions, saved works and Help | Related `karigar` tables in the same cluster. Published catalogue views provide the anonymous website with its permitted fields. |
| Chat and in-app notifications | The order and commission message tables contain their participant-scoped text and history. Translations, transcripts and read states have their own records. Notifications live in `karigar.notifications` for the signed-in recipient. |
| Images, audio and evidence | Public static artwork images, videos and AR models are in `public/assets/`. Media relationships, labels and provenance are in PGlite. Uploaded private audio, references and case evidence are stored in database tables and served through authorized application routes. |
| Optional search by meaning | The model files stay in the ignored local model directory. Only the approved public corpus is indexed. Stored vectors are in `karigar.public_search_embeddings`. |

## Email and the local recovery inbox

There is no SMTP or email delivery provider. KARIGAR does not access Gmail or send registration, recovery or notification emails. The seeded `@karigar.test` identifiers belong to fictional local accounts. The Recover form queues a link in the local database. In-app notifications are available in the account workspace.

1. Submit the account address in [Recover](http://127.0.0.1:3000/recover).
2. Stop the web process that uses the intended cluster. In a private PowerShell terminal, run `npm.cmd run demo:inbox -- buyer@karigar.test`, substituting the account address as needed. Use the same `KARIGAR_DB_DIR` as the web process.
3. Restart the app with `npm.cmd run dev`. Open the printed `/recover/...` path on the same local origin. Treat that path like a password.

Use `npm.cmd run demo:reset-passwords` with the app stopped to set a new password for the six main seeded accounts in one operation. It expires their previous sessions and recovery links. [Accounts and dashboard URLs](DEMO_ACCESS_GUIDE.md)

## Separate databases and a future hosted setup

The populated showcase produced by `npm.cmd run demo:showcase` uses `.karigar-local/operational-showcase`. The verification copy is `.karigar-local/operational-showcase-verification`. Browser tests use in-memory databases or temporary isolated copies. Local database directories, archived contents and private outputs are ignored by Git. Track schema migrations and fixture source with the code. [Backup and restore](BACKUP_AND_RECOVERY.md)

Hosted PostgreSQL or Supabase would require a staged connection adapter, separately provisioned roles, migration and recovery drills, and authorized private storage. Supabase Auth and live email are separate decisions. The current application does not upload the local database to a cloud account. The optional external order-message processor can send a message or recording to OpenAI only when the server operator configures it and the author consents. The default phrasebook and in-app notices stay local. [Deployment readiness](DEPLOYMENT_READINESS.md) · [Communication boundaries](07_COMMUNICATION.md)
