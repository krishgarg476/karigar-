# Local demonstration accounts

Use Node.js 24 LTS or 26 and npm 11 or later. From the repository directory in PowerShell, run `npm.cmd ci`, `npm.cmd run db:setup` and `npm.cmd run dev`. Open the app on `http://127.0.0.1:3000`. The setup command prints a password for newly created accounts when `KARIGAR_DEMO_PASSWORD` is unset. Store the password privately.

| Login | Workspace | Authority |
| --- | --- | --- |
| `buyer@karigar.test` | `/buyer` | Own orders, saved work, submissions, messages, commissions and Help |
| `artisan@karigar.test` | `/studio` | Courtyard Clay offers, capacity, terms and buyer requests |
| `river-artisan@karigar.test` | `/studio` | River Loom offers and commission review, proposal and acceptance |
| `coordinator@karigar.test` | `/coordinator` | Courtyard Clay and independently assigned Jaipur field records |
| `river-coordinator@karigar.test` | `/coordinator` | River Loom and independently assigned Prayagraj field records |
| `admin@karigar.test` | `/admin` | Operations, custody, assignment, Help, finance and authorized oversight |

The full catalogue adds operational Studio accounts for Kiln Margin, Carved Grain, Ochre Repeat and Hammer & Hollow. Paper Window participates through the limited story route. Use separate browser profiles or separate private contexts for each participant. Sign-in returns to the homepage and **Account** opens the role workspace.

`@karigar.test` identifies fictional accounts in a local database. Recover queues a temporary link for the operator, and account notifications stay inside the app. [Backend storage and email behavior](LOCAL_BACKEND_AND_EMAIL.md)

For a forgotten password, stop the app serving the cluster. Run `npm.cmd run demo:reset-passwords` and enter the new password in the terminal. This updates the six main accounts and invalidates their active sessions. A single account can use the Recover form and the operator can retrieve its pending link with `npm.cmd run demo:inbox -- buyer@karigar.test`. Run that command only in a private operator terminal. The recovery link works once within 30 minutes.

To create a separate operational showcase, run `npm.cmd run demo:showcase`. Start it with `$env:KARIGAR_DB_DIR = '.karigar-local/operational-showcase'` followed by `npm.cmd run dev -- --port 3001`. The six core roles retain their addresses in this cluster and 15 additional fictional buyers use `showcase-01@karigar.test` through `showcase-15@karigar.test`. Start the standard app with `Remove-Item Env:KARIGAR_DB_DIR` after stopping the showcase process. Each database directory needs only one running process. [Walkthrough](BETA_DEMO_GUIDE.md)
