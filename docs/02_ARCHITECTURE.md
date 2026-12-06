# Application architecture and implementation inventory

Source: Architecture v1.0 §§2–15, 17, 20; v0.4. Route names and schema normalization are proposed implementation details. Prefer existing compatible project stack; otherwise Next.js App Router + TypeScript + PostgreSQL/Supabase, shadcn/Radix, Tailwind and CSS tokens. Use a modular monolith; isolate browser-only motion, media and 3D from server domain logic. Verify actual package APIs/versions at installation. No vendor chosen for live calls/payment.

## Public routes
| Proposed route | Required content/action |
|---|---|
| `/` | Editorial home, featured stories/crafts/regional discovery/artwork/makers/process, routes to Explore Shop Makers, search language footer |
| `/explore` | Editorial/community hybrid, filter by subject/format/origin, curated stories, contribution entry |
| `/explore/[slug]` | Attribution/trust, story content, maker/craft/listing links if known, reactions/comments/save/share/report/interested where relevant |
| `/explore/contribute` | Signed-in contribution, image rights/context, maker/craft reference, private contact lead, contributor attribution |
| `/shop` | Unified four-type catalogue; combined craft/price/region/material/maker/type filters; search, sorting, image-first cards |
| `/shop/[slug]` | Gallery, title/price/type/action, About, maker preview, piece story, specifications/care/variation, custody/availability/fees/dispatch/policy, more from maker, related work; sticky action |
| `/shop/[slug]/checkout` | Exact store-held inventory reservation, terms snapshot, demo payment |
| `/shop/[slug]/request` | Maker-held availability request; payment only after confirmation |
| `/shop/[slug]/configure` and `/review` | One-page maker-approved choices and compatible combinations, price/time, separate review, submit request |
| `/commission/new` | Guided brief from maker or artwork, images, review, send |
| `/makers` and `/makers/[slug]` | Searchable directory, curated features; work-first profile, unified filtered artwork, options/commission availability, stories/process, detailed biography |
| `/search` | Typed Artwork, Artisans, Crafts, Stories results; craft/material/region links filter Shop |
| `/sign-in`, `/register`, `/recover` | Email/password; additional mobile contact; land on homepage; account control opens role workspace |
| `/about`, `/how-it-works`, `/contact`, `/faq`, `/help`, `/privacy`, `/terms` | Mission, explanation, separated contact routes, FAQ/support, policies marked draft/demo until approved |
| `/story-review/[token]` | Limited maker review/correction/addition/removal request; no selling or private contacts |

Header: logo home, Explore, Shop, Meet the Makers, global search, language selector, separate account. Footer: About, How It Works, Contact, FAQs, Help & Support, Privacy, Terms. All public roles browse anonymously/authenticated; sign-in required for interactions, purchases and case management.

## Workspace route inventory (each child must have meaningful content/action)
- `/buyer`: Overview; orders; commissions; messages; saved; contributions; help; settings.
- `/studio`: Overview; artwork; orders-requests; commissions; messages; stories; availability-pricing; earnings-payouts; help; settings.
- `/coordinator`: Overview; assigned-artisans; onboarding; field-visits; tasks; visual-brief-delivery; activity.
- `/admin`: Overview; buyers; artisans; maker-listings; orders; commissions; messages; support-disputes; payments-payouts; coordinator-management; reports-analytics; settings. Exactly one shared admin interface, global search and notification centre. No moderation approval UI.
- Detail routes for authorized orders, commission projects, conversations, cases, maker onboarding, task and field visit, listings and payouts. Mobile nav compact; commission panel expands fullscreen. Phone-only makers need no Studio session.

## Proposed domain modules
`identity`, `discovery`, `catalogue`, `orders`, `commissions`, `communication`, `operations`, `support`, `payments`, `media`, `notifications`. Keep state transitions and permissions server-side; UI calls service actions. Use integer minor currency units; quote fees separately; transactional writes with idempotency for payment/reservation transitions. State enum names are proposals, not policy.

## Logical data model (not an executed migration)
| Record | Key relationships / invariants |
|---|---|
| accounts, profiles | One role per account; locale/contact preference; private contact separate from public projections |
| makers, maker_private, maker_approvals | Optional account; coordinator/area, device/language/channel, confirmation vs partnership, approved terms; no public phone/address/payout |
| crafts, maker_crafts, regions | Attributed cultural context; multidimensional tags; no guessed provenance |
| stories, story_media, story_links, contributions | Contributor/maker/curator origin, confirmation, sources, provenance, reports/correction requests, engagement/interested; no implicit listing |
| outreach_candidates, candidate_sources, coordinator_assignments | Explainable recommendation, uncertain merge requires human, assigned scope, demo scoring not final |
| pieces, piece_media, piece_attributes | Maker, craft, material, dimensions, process story; distinguish exact piece vs repeatable design |
| listings, listing_versions, option_sets, option_values, option_constraints | Four offer types, maker-approved terms, price/time and custody/capacity; publication requires authority |
| inventory, reservations, custody_events | Exact store piece unique reservation/sale; demo physical events clearly labelled |
| orders, order_terms_snapshots, configuration_snapshots, change_requests, fulfillment_events | Buyer/maker/listing, immutable accepted terms, change requests approved explicitly; shared across roles |
| commissions, briefs, reference_assets, visual_brief_deliveries | Scope, budget/date requests, images and review/route/fee, actual review before image-dependent quote |
| proposal_versions, proposal_approvals, milestones | Issued versions immutable; maker and buyer approvals target same version; no advance beforehand |
| conversations, messages, call_attempts, translation_reviews | Order/commission context, original audio/text, translated text and language, delivery/missed status, consent/retention gate |
| payments, payout_records, fee_items | Demo adapter, separate maker artwork price and service charge; idempotency and status; real compliance open |
| cases, case_events, tasks, visits, evidence | Owner, reason, priority, next action, state, timestamps, evidence, resolution/escalation; coordinator assignment restrictions |
| saved_items, reactions, comments, interest_signals, notifications | User-scoped, distinct from order, provenance retained |
| media_assets, story_review_tokens, audit_events | License, attribution, AI/illustrative status, alt/captions, variants, visibility; scoped expiring token proposed; auditable actions |

Use FK/check/unique constraints, transactional state transitions and authorization policies as appropriate. Do not merely hide links client-side. Derive public DTOs with explicit allowed fields. Test direct URL and API access. Keep one authoritative order/project; never duplicate data per dashboard.

## Workflow contracts
- Store held: listed/available → reserved for checkout → simulated paid → preparing → packed → dispatched → delivered. Reservation failure/release; no second sale. Only confirmed receipt in demo data can justify store label.
- Maker held: request → awaiting response → available/unavailable/timeout; available response permits payment invitation; request not a reservation or sale. Response windows open.
- Made for you: validated choices → review snapshot → request (voice + written as applicable) → maker accepts capacity/terms or committed slot → demo payment → making/dispatch. Structured changes require maker review and accepted revision.
- Commission: reviewed brief → route actual references → async dialogue → maker-reviewed proposal → buyer review/change → versioned mutual approvals → demo advance → milestones. Physical brief fee disclosed before preparation; nonrefundable on successful delivery even if no commission; refund if failed, exact amounts/policy mechanics subject to OD/DP. Do not request definitive image-dependent proposal until reference review.
- Help: case intake → owner/priority/next action → evidence/tasks → central resolution/history. No change-of-mind policy subject to law; damage/wrong item/non-delivery/scope through Help.
- Story-only token: review specific profile/story, submit correction/addition/removal request; no orders/earnings/listing access.

## Adapters
Interfaces for Calls, Translation, Payments, Shipping, Payouts, Notifications and storage. Default local/demo adapters return deterministic labeled events and failure scenarios; no real external contact. For original audio, ensure controlled access and recording/retention gates before real recording. Low-confidence high-impact numbers/dates/material/scope are flagged; humans verify. AI output cannot mutate agreement authority.
