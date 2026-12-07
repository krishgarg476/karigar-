# Hosted Karigar demonstration

Use a dedicated Supabase project for fictional records and a personal Vercel Hobby scope for the non-commercial demonstration. The tracked Git repository supplies the application and assets. Default local development still uses `.karigar-db`, and the hosted setup never connects to that directory.

The current deployment passed Supabase readiness, public browsing, six fixture sign-ins, role and assignment checks, and static asset delivery. [Open the live demonstration](https://karigar-green.vercel.app)

## Set up Supabase

1. Copy the two shared-pooler PostgreSQL URIs from the Supabase **Connect** panel into `.env.supabase.setup.local` at the repository root. If the file is missing, create it with the structure below. Complete the password placeholder in both URIs. Percent-encode punctuation if preparing the URIs manually. Keep each URI on one line.
2. Save the Supabase root certificate as `.env.supabase-ca.crt` at the repository root. Use **Database → Settings → SSL Configuration** in Supabase.
3. Run `npm.cmd run db:hosted:setup`, then `npm.cmd run db:hosted:verify`. Setup checks that both URIs identify the same project before applying committed migrations. It generates separate credentials for the runtime login and each fictional account.

```dotenv
KARIGAR_SUPABASE_SESSION_URL=
KARIGAR_SUPABASE_TRANSACTION_URL=
```

The session URI uses port 5432 and is used only by database setup. The port 6543 URI identifies the runtime endpoint and project, and setup replaces its privileged username and password before any runtime connection. Both connections require TLS with certificate and hostname verification. Setup replay preserves existing passwords and records. [Supabase pooler documentation](https://supabase.com/docs/guides/database/connecting-to-postgres) · [Supabase SSL setup](https://supabase.com/docs/guides/database/psql)

The script writes `.env.supabase.runtime.local` with the Vercel values and `.env.supabase.accounts.json` with fictional account credentials. Keep both files private. Regular local commands continue to target PGlite. To preview the hosted backend locally, run `node --env-file=.env.supabase.runtime.local node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3100` after building.

## Configure Vercel

Link or import the private personal GitHub repository on the Vercel Hobby scope. Use the Next.js framework preset and a supported Node.js LTS runtime. Add only `KARIGAR_DATABASE_BACKEND`, `KARIGAR_DATABASE_URL`, and `KARIGAR_DATABASE_CA` from `.env.supabase.runtime.local` to the intended environment. Mark the database URL as sensitive. Keep database setup values and demo account credentials outside Vercel. Add `KARIGAR_PUBLIC_BASE_URL` once a canonical preview origin is known if printable story cards need a fixed origin. [Vercel GitHub setup](https://vercel.com/docs/git/vercel-for-github) · [Sensitive environment values](https://vercel.com/docs/cli/env) · [Vercel Hobby](https://vercel.com/docs/plans/hobby)

The tracked Vercel configuration uses `syd1` so functions run in the same region as this Supabase project. Update the region if the database moves. [Vercel regions](https://vercel.com/docs/regions)

After deployment, verify `/api/health`, `/api/catalogue`, a private media denial, a public artwork route, and sign-in to `/buyer`, `/studio`, `/coordinator` and `/admin`. Verify redirects and sign-out. Use isolated fictional accounts for demonstrations of protected actions and scope tests.

## Data and external services

Karigar’s schema stores hashed passwords, sessions, order and commission messages, scoped media and evidence, and the simulated recovery outbox. Public SQL views expose catalogue fields. Role checks and participant scope stay in the existing server-side services. The runtime login has table-scoped access, cannot administer database roles, and cannot modify immutable order snapshots or the migration ledger. PGlite accounts and conversations remain on the original machine.

Email recovery creates a simulated outbox entry. The authorized operator can retrieve a pending link from a private interactive PowerShell session with `npm.cmd run db:hosted:inbox -- buyer@karigar.test`. Treat the output as a credential. Payments, shipments, payout, telephone, and external notifications remain simulations. The hosted demo needs no AI service keys.
