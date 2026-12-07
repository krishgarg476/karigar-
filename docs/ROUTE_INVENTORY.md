# Route and interaction inventory

| Route family | Entry and interactions | Scope and verification |
| --- | --- | --- |
| `/`, `/explore`, `/explore/[slug]`, `/explore/contribute` | Nine chapters, gallery and film controls, journal facets, attribution, saves, comments, reactions, interest, share, report and submission | Browse anonymously. Buyer session for journal records. `cinematic`, `creative`, `discovery` |
| `/shop`, `/shop/[slug]`, `/shop/[slug]/[intent]` | Filters, typed craft links, artwork inspection, reserve, request availability, configure and review | Anonymous listing details. Buyer owns checkout. `discovery`, `commerce` |
| `/makers`, `/makers/[slug]`, `/search` | Maker search and work-first pages, linked work and stories, typed search and craft links | Published catalogue fields. `discovery`, `showcase` |
| `/about`, `/how-it-works`, `/contact`, `/contact/[audience]`, `/faq`, `/help`, `/privacy`, `/terms` | Supporting information and role-specific contact routes | Anonymous help and draft policy text. `public-shell`, `discovery` |
| `/workshop`, `/story-card/[kind]/[slug]`, `/api/story-card/[kind]/[slug]` | Illustrated workshop, procedural textile controls, printable cards and QR downloads | Published records only. `release` |
| `/register`, `/sign-in`, `/recover`, `/recover/[token]` | Account, session and recovery forms | Email/password and one-use recovery. `data-access`, `phase-01` |
| `/buyer`, `/buyer/[section]`, `/studio`, `/studio/[section]` | Orders, commissions, messages, saved and contributed work, maker listings, stories, availability, earnings, Help, settings and notifications | Distinct roles, buyer ownership and maker account association. `workspaces`, `messaging` |
| `/coordinator`, `/coordinator/[section]`, `/admin`, `/admin/[section]` | Assigned makers, fieldwork and evidence, reference delivery, central case queue, finance, maker directories, search and notifications | Assigned coordinator scope and central role. `workspaces`, `commission` |
| `/orders/[id]`, `/order-messages/[id]`, `/api/order-messages/[id]`, `/api/order-messages/[id]/[asset]` | Checkout, commercial steps, read receipts, original/translated text, voice and image attachments | Participant communication and scoped role-specific operations. `commerce`, `messaging` |
| `/commission/new`, `/commissions/[id]`, `/api/commission-thread/[id]`, `/api/commissions/[id]/[kind]/[asset]` | Brief, reference send, chat, telephone options, proposal, approval, advance, progress and Help | Participant, assigned handoff and central oversight scopes differ. `commission`, `phase-04` |
| `/commission-reference/[token]`, `/commission-reference/[token]/asset/[asset]`, `/story-review/[token]`, `/story-review/[token]/media/[slug]` | Token-scoped visual pack and story correction | Limited to the named record, expiring and revocable. `commission`, `data-access`, `phase-01` |
| `/help/cases`, `/cases/[id]`, `/field-tasks/[id]`, `/operations/makers/[maker]` | Case intake, status, owner, evidence, visits, profile, terms and maker approval | Help/case, task assignment and maker record checks. `workspaces`, `phase-05` |
| `/api/catalogue`, `/api/media/[slug]`, `/api/cases/[id]/evidence/[asset]`, `/api/field-tasks/[id]/evidence/[asset]` | Data projections, public/private media and evidence resource reads | Published DTOs, participant and assignment gates, non-cached private data. `data-access`, `phase-05`, `workspaces` |

Detailed test results are in the release QA report. The dynamic supporting and workspace routes use explicit permitted sections, and unknown section names use the shared not-found response.
