# Karigar — Product Requirements and Operating Model

**Status:** Discussion baseline, version 0.1  
**Date:** 17 October 2026  
**Product:** A website for discovering Indian artisans and their work, learning the stories behind crafts and individual pieces, and buying directly through an assisted marketplace.  
**Authority:** This document records decisions reached in the product discussion. Items marked **Open decision** are deliberately unresolved and must be decided before the dependent feature is launched. A proposed implementation detail is never silently treated as an approved business rule.

## 1. Purpose and product promise

Karigar exists to make the people, effort, technique, and history behind handmade work visible while creating practical sales opportunities for the makers. It combines a public gallery of stories with a functioning marketplace. The story is central to the experience; commerce must be real, understandable, and dependable. A beautiful gallery without a workable path to payment, fulfilment, and maker support would not satisfy the product goal.

**Promise to visitors:** Discover work through its craft, maker, and particular story; understand whether a pictured item is purchasable and what buying it entails; receive clear terms and support.

**Promise to makers:** Participate in a way that suits their devices, language, literacy, and preference; approve what Karigar says and sells on their behalf; know the amount they will receive and the work they have agreed to do.

**Principles**

1. Stories about a craft, a maker, and a particular piece are different kinds of information and must be attributed accordingly.
2. Community discovery can be public without implying that a maker has approved a post or agreed to sell.
3. Makers retain authority over their official story, prices, availability commitments, commission terms, and choice to participate.
4. Interfaces adapt to makers. Voice assistance is an option, not a judgment about a maker's ability.
5. The buyer knows the listing type, custody, payment moment, making and dispatch expectations, fees, and return policy before committing.
6. Routine transactions should proceed without a local coordinator approving every step. Human work concentrates on onboarding, physical tasks, trust, and exceptions.
7. AI may assist with transcription, translation, summarisation, accessibility, and recommendations. It does not independently verify a story, accept a commission, set a maker's price, or change agreed terms.
8. The maker's work and Karigar's services are explained separately. Karigar's charges reflect services it actually provides; they do not judge the artistic value of a maker's work.

## 2. Terms and roles

| Term | Precise meaning |
| --- | --- |
| User | A public website account that may browse, contribute a community post, express interest, purchase, request a commission, or open a Help case. A contributor and a buyer may be the same user. |
| Maker / artisan | The person or collective creating work. This is the **Karigar side** of the product. A maker can be featured without becoming a seller. |
| Local coordinator | A field team member assigned to an area. They onboard makers, arrange physical visual briefs, support local relationships, and handle assigned on-the-ground exceptions. |
| Central admin | The team responsible for platform oversight, moderation, buyer support, payments oversight, case routing, and coordination across areas. |
| Community post | Public, contributor-attributed content about craft or maker work. It is not a sale listing and does not imply maker approval. |
| Maker-confirmed story | Content whose maker connection and relevant account the maker has reviewed and confirmed. Confirmation does not imply partnership. |
| Official partner | A maker onboarded and approved for marketplace selling. |
| Official listing | A purchasable or orderable offer approved by the maker with an explicit listing type and terms. |
| Visual brief | Buyer-supplied reference images and notes for a commission, delivered digitally or physically for maker review. |
| Case | A tracked issue with an owner, reason, priority, next action, status, and history. |

There are four human-facing product sides: **user, maker, local coordinator, central admin**. Automated calls, translation, ranking, and notifications are services serving these roles, not independent parties empowered to make agreements.

### 2.1 Authority boundaries

| Action | Who may initiate | Who must authorise or resolve |
| --- | --- | --- |
| Publish a community account | User contributor | Published under the contributor's name, subject to platform moderation; no maker endorsement is inferred. |
| Confirm/correct a maker story or official profile | Maker, assisted by a coordinator if desired | Verified maker confirms the maker-attributed account; central moderation handles contested identity. |
| Draft and publish an official listing | Maker or assisting coordinator | Maker approves wording, price/payout, choices, availability model and fulfilment duties before publication. |
| Submit an order or commission request | Buyer | A request is not maker acceptance; maker accepts capacity/availability or proposal as applicable. |
| Agree to a commission | Buyer and maker | Both approve the identical proposal version. Coordinator/AI may prepare or relay it but cannot agree in their place. |
| Confirm physical receipt, collection or delivery of a visual brief | Staff or fulfilment actor performing it | The responsible actor records evidence; a call attempt or generated status cannot substitute for physical completion. |
| Resolve a post report, damage claim or payout dispute | Affected party may report; staff may open a case | Assigned central case owner resolves, obtaining local evidence where necessary and recording the reason. |

## 3. Scope and boundaries

The website supports story discovery, community contributions, maker recruitment, official catalogues, four listing types, purchase and commission flows, maker communication, local operations, central oversight, and Help. It must work on mobile screens as well as desktop screens. A separate native mobile app is not part of this baseline.

The initial operating model is **hybrid custody**: selected pieces may be physically held at a Karigar store or collection/dispatch point; other pieces remain with their maker. A label may claim a piece is at a Karigar store only after physical receipt and inventory confirmation. A storage/dispatch point need not be a walk-in retail gallery. Expansion into customer-facing stores, additional locations, dedicated printers, or fax delivery is possible later; it is not assumed to exist at launch.

The first operating rollout should be geographically and operationally constrained enough to verify real maker visits, order handoffs, translation quality, packing, and support. Exact launch geography and scale are **Open decisions** (§16).

## 4. Product information model

The following objects must have distinct identities and relationships. Their public views can link to each other, but one cannot silently stand in for another.

| Object | Required meaning and relationships |
| --- | --- |
| Craft | A technique or tradition, with contextual history and sources/attribution for factual claims. Can link to many makers and pieces. |
| Maker | Identity or collective, preferred language and contact method, local coordinator/area, story and confirmation state, selling status, capabilities, payout setup, and consent/approval records. Private contact and payout details are not public. |
| Community post | Contributor, content, media provenance statements, craft/maker references where known, approximate place, moderation status, interest signals, reports, and claim/correction history. |
| Piece/design | The particular object or maker-approved repeatable design, media, materials, dimensions, process story, maker, and descriptive attributes. |
| Listing | Offer associated with a piece/design, one of four listing types, approved maker terms, custody/availability, price rules, production and dispatch expectations, and publication state. |
| Custom option set | Maker-approved choices, constraints, compatibility, price/time effects, and an immutable buyer selection snapshot on each order. |
| Commission | Buyer brief and images, actual image-delivery route and fee if applicable, communication turns, proposal versions, both parties' approvals, advance, milestones, and final disposition. |
| Order | Buyer, maker, exact terms snapshot, payments, inventory reservation/acceptance, custody events, fulfilment, payout, and linked Help cases. |
| Case/task | Origin, owner, assigned area/person, reason, priority, status, next action, timestamps, evidence, resolution, and escalation history. |

**Categorisation is multi-dimensional, not a single exclusive tree.** Official listings record object type, craft/technique, material, region of practice, maker, listing/availability type, and useful story themes. A piece can appear under several exploration paths. The maker and responsible staff confirm craft and material labels; image AI may suggest but cannot authoritatively assign cultural provenance. Region refers to the maker's practice or verified craft context, not a guessed origin based on appearance. Community tags remain contributor-supplied or provisional until checked.

## 5. Public discovery and community contribution

### 5.1 Exploration

The website offers three connected entry paths:

- **Explore stories:** visual posts, craft context, maker accounts, and stories of particular pieces.
- **Shop artwork:** actual offers searchable by object, craft, maker, material, region, price, and listing/availability type. Product cards visibly state their type.
- **Meet the makers:** maker profiles, their work and account, available listings, and whether they accept commissions.

The home page leads with stories and provides direct routes for visitors with practical shopping intent, such as exploring crafts, finding work for a use or space, finding makers in a region, and browsing ready pieces. A story should link to its maker, related craft context, and official listings where they exist. A listing should link back to the maker and the relevant process or piece story. Search and filters must not treat a community post as an in-stock item.

The information hierarchy distinguishes: **craft history** (context and technique), **maker story** (their own practice), and **piece story** (the specific object's inspiration/process). The page identifies whose account each statement is. “How this was made” conveys materials, techniques, details requiring care, and the maker's explanation of effort. It does not impose an hourly-worth formula or fabricate a narrative. A buyer can revisit the story from the order after purchase.

### 5.2 Public posts and maker nomination

Any permitted contributor may submit a public story with photos, descriptive text, a possible maker credit, craft/location context, and optional private contact lead for Karigar. The submission asks whether they took the photos, how they know the maker, and which details came directly from the maker. The contributor is attributed. The post displays **Community story / maker has not confirmed this account** unless and until confirmation occurs. It may receive reactions, comments, saves, and a specific **I'm interested** action. Interest can distinguish wanting to learn from wanting to buy work of that kind; a like is not an order.

Ordinary submissions become public without waiting for maker onboarding or a local visit. Automated abuse checks may temporarily hold suspicious submissions and central moderation may remove reported content. The exact abuse thresholds are OD-03.

A community post has no Buy action, confirmed price, stock promise, partner badge, or implied maker endorsement. A contributor may link an existing public page. A maker's private phone number or address supplied by a contributor is stored privately for outreach and is not placed on the post. The maker can choose a public contact route after contact. The public post is allowed to exist before maker contact, subject to moderation, attribution, and the maker's later claim/correction/removal process.

### 5.3 Candidate recommendation for outreach

Posts referring to the same likely maker should be grouped into a **candidate maker record**, with uncertain matches queued for human resolution rather than automatically merging identities. A location-aware system places candidates in the relevant area queue. It recommends whom to contact using explainable signals: explicit buyer interest and substantive enquiries, distinctiveness/underrepresentation of work, quality of identifying evidence, whether private contact is available, area coverage, and time waiting. Likes alone never determine priority. A portion of outreach capacity should be available for promising low-visibility crafts. The local coordinator and central team can override a recommendation with a recorded reason.

Each suggestion shows its reasons and the underlying posts. The queue records **unassigned → assigned → contact attempted → contacted → interested / declined / unreachable → onboarding / closed**. An unavailable or declining maker is not quietly promoted to an official listing. Initial ranking is a transparent rule-based recommendation; a trained model is not required or presumed to be reliable at launch. Exact weights, capacity allocation, and retry timing are **Open decisions**.

### 5.4 Trust, claims, and moderation

Posts have visible confidence labels: **Community story**, **Maker confirmed**, and (only for selling status) **Official Karigar partner**. Confirmation and partnership are separate decisions. Contributors remain attributed to their own writing; a maker's correction or addition is attributed to the maker. Karigar must not silently reassign a contributor's words to a maker.

A **This is my work** path accepts a maker claim without demanding that the maker complete a digital form alone. Verification may involve a call, local contact, or work-specific evidence. A verified maker may confirm, add to, correct, dispute, or request removal of identifying details and photos of their work. Significant disputed content is hidden during review where appropriate. Anyone may report copied images, false attribution, inaccurate claims, spam, offensive content, or duplicates. An engagement count cannot override a substantiated maker objection. A private audit record of decisions is kept without leaving disputed public material visible merely because it is popular.

Moderation requires a central review queue with actions to publish, limit, hide, request clarification, merge duplicate references, restore, or remove; each action records a reason and actor. Automated spam/duplicate suggestions can assist. Final identity and contested-story decisions require a person. Exact publication checks, appeal timing, and retention periods are **Open decisions**.

## 6. Maker onboarding and working modes

### 6.1 First contact and visit

The local coordinator contacts a nominated maker in a language and channel they can use, explains who submitted the lead, and offers a first visit or suitable conversation. The first interaction establishes separately:

1. Whether the maker wants a story or profile featured, what can be shown, and their corrections.
2. Whether the maker wants to sell through Karigar. Feature approval does not force selling.
3. Which exact finished pieces, repeatable designs, limited variations, or commissions they wish to offer.
4. Prices or minimum desired payout, capacity, making and dispatch estimates, physical custody, packaging needs, and preferred contact times/methods.
5. Their preferred language, device capability, trusted contact if any, and whether they want voice, written, or mixed communication.

The coordinator creates a maker record and can draft a profile and catalogue. The maker sees, hears, or is shown the final story and offer details and can correct or reject them. Approval of the profile, each listing's terms, sale pricing/payout, and custom-work capability is recorded explicitly. A spoken approval with the maker's agreement to recording, or an in-person assisted confirmation, can support the workflow. The precise verification, record retention, and payment-compliance procedure requires operational and legal review before live launch; no unsupported assertion about a particular form of consent is made here.

### 6.2 Maker interfaces

There is **one maker account and one authoritative set of orders and agreements**, with two switchable views:

- **Simple view:** large, focused actions; voice playback; spoken replies; today's requests and orders; accept, decline, request callback/help; accessible written/message record. Calls can work even when the maker does not open the website.
- **Studio view:** conventional text messaging and catalogue, capacity, order, commission, progress, and payout controls.

Neither view is a separate class of maker. A maker can use Studio on a computer and still prefer calls for new orders. The same commission negotiated by voice appears in its thread and terms in Studio; text entered in Studio can be played in Simple view. Maker preference controls notifications, not the validity of an order. A trusted contact may help only within authority explicitly granted by the maker; they cannot silently accept prices or terms on the maker's behalf.

## 7. Listings and buyer purchase paths

Every product card and product page names its offer type, states what the photo represents, identifies where the item is held or whether it will be made, and uses the matching action label. The buyer receives a terms snapshot before payment.

| Type and card label | Offered object | Buyer action and payment | Required expectation |
| --- | --- | --- | --- |
| **At a Karigar store** | The exact pictured finished piece physically received into Karigar custody and available in current stock. | **Buy now**; pay during checkout after inventory reservation. | Dispatch estimate, custody/handling, full charges. Never use this label before physical receipt. |
| **With the artisan** | The exact pictured finished piece still held by its maker and potentially sold through other channels. | **Request to buy**; pay only after availability is confirmed. | Confirmation window and subsequent dispatch estimate; no implication that the request itself bought or reserved the item indefinitely. |
| **Made for you** | A newly produced piece based on a maker-approved design and bounded options. Photos are examples. | **Customize & order**; maker accepts capacity before payment unless the maker has explicitly committed available order slots. | Selected specifications, calculated price, estimated making time, allowable handmade variation, maker acceptance state. |
| **Commission a piece** | A new idea discussed and individually proposed by the maker. References are inspiration and agreed constraints, not an automatic promise to reproduce a photograph. | **Ask this maker about a commission**; request alone creates no order. Advance follows mutual approval of a proposal. | Proposal, scope, price, time, advance, included changes, and approval from both sides. |

### 7.1 Finished piece order transitions

For store-held work: **listed → reserved for checkout → paid → preparing → packed → shipped → delivered**. Failed or abandoned checkout releases the reservation. Stock cannot be sold twice. The physical receipt, condition and dispatch evidence are recorded.

For maker-held work: **listed → purchase requested → awaiting availability response → available / unavailable / timed out**. The maker receives an automated call and written message with item identity; their response or configured trusted-contact route confirms availability. If available, the buyer is invited to pay within a defined period; after payment the order moves through collection/packing/shipping/delivery. If unavailable or timed out, no payment is taken; an exception task can be raised when contact failure merits intervention. A maker-held item should be marked unavailable or pending to avoid overlapping promises while a valid request is being resolved. The exact response and payment windows are **Open decisions** and must be displayed to buyers once set.

The system may use store-held and maker-held listings concurrently. Increasing the proportion held at stores as Karigar grows changes the custody mix, not the meaning of existing labels. No local coordinator is required to approve every normal checkout.

### 7.2 Made for you configurator

During listing setup, the maker approves available option groups (for example, size, palette, personalisation and finish), values, incompatible combinations, option price effects, making-time effects, and any capacity limit. The coordinator can enter these on the maker's behalf, but maker approval is required before publication. The buyer chooses only approved combinations. Price and making estimate update from approved rules; no AI-invented choice or automatic unsupported quote appears.

The page prominently says that photos show an example and a new handmade item may vary, while specifying the details guaranteed by the selected options. Before submission it shows a **final specification card** containing each choice, total price and charges, estimated making/dispatch window, and acceptance/payment sequence. The system preserves that immutable card in the order. A later change creates a separately approved revision.

The maker receives **both an automated call in their preferred language and a written message** containing the exact specification, buyer price/maker payout as appropriate, and requested completion date. They may accept, decline, or request a callback. If they have explicitly committed a finite number of order slots, the system can reserve a slot and follow the pre-agreed acceptance/payment rules. Otherwise the buyer waits for maker acceptance before paying. The buyer sees *Waiting for maker to accept*; production cannot be shown as started before acceptance. A declined or unanswered request is not charged as an artwork order.

## 8. Commission a piece: multilingual conversation and agreement

Commissions are **opt-in per maker**, with a maker-approved limit on open requests. The buyer sees that asking is an enquiry, not a promise of acceptance. Early rollout may constrain commissions to a manageable set of willing makers and capacity while the voice flow is tested.

### 8.1 Buyer brief

A guided form collects desired object and use, dimensions/material/colour and other must-haves, what is flexible, optional reference images with per-image notes (for example, “shape only” or “colour inspiration”), budget range, and desired date. Budget and date are requests, not maker commitments. The buyer may dictate a description; AI can organise it into a draft, but the buyer reviews the final brief and exact image selection before sending. Karigar must not promise exact reproduction of references without explicit maker agreement.

### 8.2 Maker communication

The buyer's brief becomes a concise local-language outbound call. The maker hears the request and responds naturally by voice: interested, decline, ask a question, explain what they can do differently, propose a price or time, and negotiate. Their speech is recorded with appropriate notice/permission, transcribed and translated into a message in the buyer's website thread, visibly labelled **Message from the maker · translated from [language]**. The original audio and original-language text are retained in the controlled conversation record, subject to the eventual retention policy.

The buyer replies in the thread. Their message is translated and read in a subsequent local-language call; the maker responds again. The interaction is **asynchronous**, not a promise of an always-live bilingual telephone conversation. Short buyer replies can be grouped into one call; the maker's preferred call hours, missed-call retry, callback option, and written record are respected. A maker in Studio can choose to type instead; all turns remain in the same conversation. Neither a translation nor an AI-generated summary is treated as an agreement on its own.

Money amounts, dates, quantities, material, dimensions, and changes to scope are high-impact fields. Low confidence, disagreement between versions, or ambiguous phrasing creates a human review case before those terms are presented as settled. A buyer may inspect the translated thread and raise a translation concern. Calls must not endlessly repeat unanswered messages; retry and escalation limits are **Open decisions**.

### 8.3 Images for a Simple-view maker

If the maker or their chosen trusted contact has a smartphone, a message links to a **lightweight image page** showing the actual images and the buyer's note beside each one. The call states that references are present and asks the maker to inspect them before a final proposal. Viewing an AI description alone is not evidence that visual requirements have been understood.

If the maker cannot use the page, the local coordinator prepares and delivers printouts of the buyer-approved image pack, then shows or explains the notes and records **References reviewed with maker**. If no one can show visually essential references to the maker, Karigar cannot solicit a definitive quote based solely on a generated image description. Dedicated local printing or fax is a future possible delivery route, not current assumed infrastructure.

**Visual brief delivery fee:** When a physical printout route is required, the buyer sees its amount, what the work includes, and a clear warning before confirming the print request. This fee is separate from the artwork price and commission advance. The buyer reviews the exact images/notes and pays the disclosed delivery fee before Karigar prepares the physical pack. The fee becomes nonrefundable once the agreed visual brief is successfully delivered to the maker, even if either party later chooses not to commission the work. If Karigar fails to deliver it, this fee is returned. The tracker shows **brief approved / fee paid → prepared → delivered → maker reviewing**. The amount and how it is calculated are **Open decisions**; the nonrefundable-after-delivery rule is settled.

### 8.4 Proposal and binding terms

The maker may speak a proposed design, alternatives, price, timing, and revision allowance. AI can draft a structured proposal from the exchange, but it is read or played back to the maker and corrected before it is offered to the buyer. The final card states at minimum: deliverable/design and references used, guaranteed material/dimensions/choices, expected handmade variation, total artwork price and itemised Karigar charges, making and dispatch estimate, advance and balance due, included revisions, and any stage-based cancellation arrangement.

The buyer approves the final card on the website. The **same terms version** is read to the maker in their language; the maker confirms by supported voice/keypad or Studio action. Both approvals, time, language, and version are recorded. Only then may an advance be requested and production begin. A substantial change in design, cost, or date creates a new version requiring both approvals; neither a casual chat turn nor AI can overwrite the agreed card. The maker receives an agreed materials advance when the proposal calls for one, subject to the payment setup specified before the buyer pays.

The concise commission tracker is **request sent → maker interested → proposal sent → both approved / advance due → in progress → ready → dispatched → delivered**, with declined, withdrawn, expired, cancelled, and disputed terminal/exception states. Progress photos or voice updates may be shared at maker-approved stages; daily updates are not promised. The thread, approval cards, and milestone history remain visible to the appropriate parties. Cancellation before agreement differs from cancellation after materials or work have begun; the exact stage terms must be displayed and accepted in each proposal.

## 9. Pricing, charges, payout, and visibility

No maker pays to be nominated, featured, considered for partnership, or listed under this baseline. A maker approves the amount they expect to receive and the buyer-facing price/charges before an official listing goes live. A sale record explains **buyer artwork price → applicable Karigar service/platform charges → maker payout**, with delivery and optional physical-brief costs identified separately. The maker can hear this in their preferred language. The buyer sees a complete total before payment, with charges described in plain terms.

Karigar's charges may vary with the **actual Karigar services used**: for example, storage, photography/listing support where charged, packaging, pickup, dispatch, or physical reference delivery. They must be specified before the relevant commitment. An artisan-held piece and a store-held piece can have different service costs. Karigar does not impose a subjective fee based on an algorithm's opinion of the cultural or artistic value of the craft. The maker's account of process, materials, skill, and effort appears in the story; no compulsory hourly calculation is required.

For commissions, advance amount, timing of maker disbursement, balance, revisions, and stage-based cancellation treatment belong in the accepted proposal. Payment and payout records are tracked and visible to the relevant party. Whether the exact maker payout and platform margin are shown publicly to all buyers, and the actual fee schedule/payment rails, are **Open decisions**. They cannot be silently inferred from illustrative examples in the discussion.

## 10. Packing, custody, delivery, and Help

Every order has a **custody trail** recording physical handoffs, condition evidence before packing and dispatch, actor, and time. Store-held work is received into inventory, packed and dispatched through Karigar's store/point process. An artisan-held maker may pack if they choose and have appropriate materials; otherwise Karigar arranges packaging at pickup. The choice and associated cost are agreed during listing setup. Fragility, dimensions, material, dispatch estimate, delivery charges, and the relevant policy appear before purchase. Order tracking reflects confirmed events only: preparation, collection where applicable, packing, shipment, delivery.

**Return policy agreed:** Karigar does **not** accept change-of-mind returns. Damage is reported only through the order's **Help → Report damage** flow, with photos of the item and packaging. Karigar reviews the listing, handoff and packing evidence, and delivery information, then offers an appropriate resolution such as repair, replacement if feasible, or refund. The maker does not automatically lose payout for damage occurring after a correctly handed-over/packed piece leaves their custody. The exact decision and cost allocation follow the documented custody evidence and the eventual approved operating policy.

Wrong item, non-delivery, and failure to match an explicitly agreed commission scope are also Help issues requiring resolution; they are not reclassified as change-of-mind returns. Custom-work withdrawal before both parties approve a proposal, and cancellation after work/material purchase, follow the stage terms visible in the accepted proposal. The support case retains buyer updates, evidence, owner, and resolution. Report windows, remedies and liability allocation, carrier arrangements, and other legally required handling must be fixed before launch (§16); no blanket statutory claim is assumed here.

## 11. Work allocation and case management

### 11.1 Local coordinator

The local coordinator's routine work is the first maker visit/conversation, relationship maintenance, physical reference delivery/showing, and assigned local exceptions such as failed pickup or an unreachable maker. They are a point of contact in their area but not a mandatory approver of every listing purchase or ordinary order step. They may draft content and assist communication, but only the maker can approve their official story, offer and payout terms, or commission agreement.

Their view shows **today's visits, brief deliveries, and cases needing action**, with maker contact preferences, area, purpose, next action, and task history. Nearby physical tasks can be grouped into visits. An unsuccessful attempt records the reason and next attempt. Access to personal/contact/payment data is limited to what the assigned work requires.

### 11.2 Central admin

The central team oversees nomination and moderation queues, assignment across areas, buyer enquiries and Help, payment/payout exceptions, disputed claims, translation concerns, and service quality. It can create a case for local physical action; a coordinator can escalate upward. There is **one shared case history**, not isolated complaints in messages. A case has one current accountable owner while other staff can contribute. Each handoff records an assignee and next action; the buyer sees relevant progress without seeing private internal notes.

Suggested case classes: post/identity dispute, candidate outreach, maker onboarding, physical brief, availability failure, pickup/delivery, damage, payment/payout, translation/commission, and general enquiry. Severity determines routing and response priority. Routine calls, grouping/ranking, notifications, and order milestones can be automated; contested facts, unclear translations of binding terms, physical work, and dispute resolution go to people. A named maker contact can coexist with an **area team queue**, allowing coverage when that person is unavailable.

The exact staffing ratio, geographic assignment, service hours, escalation deadlines, and task capacity thresholds are **Open decisions**. The product must show queue backlog and overdue work so automation does not merely hide human load.

## 12. Notifications and channel rules

Users receive website and chosen contact-channel notifications for request receipt, maker response, proposal, approval/payment due, material order milestones, and Help updates. Makers choose voice, written, Studio, or mixed communications and preferred times. Made-for-you orders explicitly produce **both a voice call and a written message**. Commission text-to-call relays preserve a written and audio history. Physical-brief events notify the buyer when preparation/delivery actually occurs.

Notifications distinguish **request**, **availability confirmation**, **mutual agreement**, **payment**, **making**, and **dispatch**. A message sent is not a maker acceptance; a call attempt is not a successful conversation; an AI translation is not a confirmed proposal. Avoid duplicate calls and repeated pressure by honouring quiet hours, retry caps, and opt-out/help preferences. Exact channel providers, languages, call schedule and retry counts are implementation/operations decisions (§16), not promises here.

## 13. AI requirements and limits

Supported uses: draft listing/story transcription from maker speech; translation and read-aloud between buyer and maker; structured buyer brief and commission proposal drafts; suggested community tags and duplicate/candidate matches; explainable outreach ranking; accessible call and message delivery. The speaker/source and whether text is translated or AI-assisted are visible where material to trust.

Mandatory controls:

- Source audio/text and translation remain connected to the same conversation turn and terms version.
- Makers approve official wording, prices, feasible options, commission quotes, and final agreement; buyers approve their final brief and proposal.
- High-impact numbers, dates, materials, quantities, dimensions, and changed scope are checked or escalated when uncertain.
- AI cannot create an origin story, certify authenticity, claim a maker saw an image, confirm physical stock, invent progress, or issue a damage decision.
- A maker can request a human callback and a buyer can challenge a translation. Uncertain outputs enter a case queue rather than becoming a confident promise.
- The first rollout tests speech and translation with the actual languages, accents, phone conditions, and craft vocabulary of participating makers. Language availability from a vendor is not proof of adequate accuracy for agreements.

## 14. Role-level acceptance criteria

These criteria describe observable behaviour. They are not a claim that every open business parameter has already been chosen.

### User

1. A visitor can tell a community story from a maker-confirmed account and an official purchasable listing without opening a Help page.
2. Search can reach a piece through object, craft, material, maker, or region; filters distinguish the four listing types.
3. Each listing displays the correct custody/production label, button, pricing and charge information, estimated sequence, and no-change-of-mind policy before commitment.
4. A buyer does not pay for an unavailable maker-held piece. A made-for-you request without maker acceptance is not shown as production.
5. A commission buyer can submit and review a structured brief and references, see translated maker turns and proposal versions, approve exact terms, track milestones, and open Help.
6. A buyer choosing a required physical visual brief sees and approves the fee and images before printing and can track delivery; no artwork purchase is implied by paying this fee.

### Maker

1. A maker can confirm/correct a story without becoming a seller; an official profile/listing is not published without their approval.
2. A maker can understand the buyer price, Karigar charges, expected payout, and fulfilment duties before accepting an offer.
3. Simple and Studio views reflect the same orders and agreements. A maker can choose channel/view, switch, and request human assistance.
4. Made-for-you choices cannot exceed approved options; both the call and written message contain the exact order specification.
5. An image-dependent commission cannot reach final maker approval until the actual references were accessible and reviewed.
6. A commission cannot start or be charged an advance as agreed work until both parties confirm the same proposal version.

### Local coordinator and central admin

1. A candidate suggestion is assigned geographically, explains its ranking, groups probable duplicate mentions, and allows a documented human override.
2. Visits, print deliveries, failed contact, and local exceptions have an owner, next action, and traceable outcome; a local coordinator does not sit in every routine checkout path.
3. A post claim/report and an order complaint can be routed and escalated through one case history with private internal and appropriate user-facing updates.
4. A damage case can retrieve the order terms, custody events, condition photos, and delivery evidence without reconstructing them from unrelated chat.
5. Overdue calls, confirmations, brief deliveries, cases, and payouts are visible to the responsible team.

## 15. Quality and operational requirements

- **Accessibility and language:** readable mobile web, simple navigation, captions/text alongside voice where possible, local-language calls and translations, and a non-digital assistance path. Literacy or smartphone ownership is never presumed from a maker's occupation.
- **Reliability:** idempotent reservation, payment, call-result, and status handling to prevent duplicate orders or contradictory states. An unavailable communication service must not automatically imply consent or availability.
- **Traceability:** time-stamped, role-attributed content changes, approvals, inventory/custody events, fee disclosures, messages and translation versions, and case actions.
- **Privacy:** private leads, phone numbers, reference images, recordings, location details, and payout information accessible only to the people and systems needed for the task. Public profiles do not expose a contributor-supplied private contact.
- **Honest status:** no made-up real-time production progress, guaranteed dispatch promise without evidence, or unverified craft/identity badge.
- **Operational observability:** measure contact attempts to successful onboarding, low-visibility maker outreach, story-to-interest and story-to-purchase paths, stock confirmation failures, maker acceptance delays, print deliveries, commission translation escalations, damage rates, case backlog, and maker payout timeliness. Metrics guide improvements; popularity alone does not determine whose work deserves representation.

## 16. Open decisions and launch gates

The following details were **not settled in the discussion**. They are recorded explicitly so builders do not invent rules. Any affected live flow must have the applicable decision approved and documented before launch. A prototype may use clearly labelled test values and simulated payments/calls.

| ID | Decision to make | Blocks |
| --- | --- | --- |
| OD-01 | Launch area(s), initial makers/crafts, participating local team, target languages, and operating hours. | Real onboarding, calls, visits, fulfilment. |
| OD-02 | Outreach score weights, underrepresented-craft capacity, candidate merge confidence, retries and decline/contact policy. | Automated ranking and field queue. |
| OD-03 | Community publication checks, prohibited content rules, maker claim evidence, dispute review/appeal timing, and content/record retention. | Open public contribution. |
| OD-04 | Identity and payout verification procedure, assisted/spoken approvals, recording notice and retention, and applicable legal/payment requirements. | Official seller onboarding and live payments. |
| OD-05 | Exact platform/service fee schedule, who pays each service, public display of maker payout, tax treatment, and amount/calculation of the physical visual brief fee. | Live pricing and checkout. |
| OD-06 | Payment provider and fund flow, maker materials advance timing, payout timing, reversals, and failed-payment treatment. | Live orders and commissions. |
| OD-07 | Store/dispatch point locations, physical inventory acceptance, storage capacity and insurance/risk allocation. | At-a-Karigar-store listings. |
| OD-08 | Maker-held availability response window, buyer payment window, reservation expiry, made-for-you capacity slots, and nonresponse escalation. | Order promises and automatic state transitions. |
| OD-09 | Packing standards by material, pickup and carrier arrangements, service coverage, dispatch times, shipping price and evidence requirements. | Physical shipping. |
| OD-10 | Damage-report window, adjudication standard, remedy and cost allocation, non-delivery/wrong-item resolution, and required consumer-policy review. The no-change-of-mind policy remains the agreed product rule, subject to applicable obligations. | Live Help/returns policy. |
| OD-11 | Commission quote expiry, revision and cancellation templates, allowed advance ranges, image delivery service area, and progress-update expectations. | Live custom-work agreement. |
| OD-12 | Calling/message provider, actual language quality tests, phone retry and quiet-hour rules, recording/transcription security, fallback staffing, and accessibility validation. | Automated multilingual commission and order calls. |
| OD-13 | Central/local staffing, task capacity, routing priority and escalation service targets. | Sustainable rollout at chosen volume. |

The open decisions are not permission for the system to substitute defaults. Once resolved, update this document's version and decision log, then implement against the updated text.

## 17. Initial release versus expansion

**Initial release target:** a working responsive website for all four roles; story-led browsing and public community posts with trust controls; candidate outreach queue; assisted maker onboarding; Simple and Studio maker views sharing one record; a limited real catalogue using both custody types where physically supported; made-for-you options and maker acceptance; a constrained commission pilot with asynchronous multilingual voice/text exchange, image page and delivered printouts where required; explicit pricing, payment/order tracking, and shared Help cases. The initial geographic and staffing footprint is deliberately limited by OD-01 and OD-13. A flow is enabled only when its launch gates above are resolved and the physical operation exists.

**Possible later expansion:** more stores and customer-facing galleries, more languages and areas, dedicated local printing/fax, broader maker-led self-service, and more automated routing after real operational evidence exists. These are opportunities, not implied initial commitments. A complex AI shopping chatbot, auctions, social following, and an unbounded commission marketplace are not part of the initial product promise.

## 18. Representative end-to-end journeys

### A. Community discovery to an official sale

Contributor posts their own photo and story, credits a maker, and privately submits a contact lead → public post is labelled community-supplied and receives interest → candidate recommendation groups mentions and assigns an area coordinator → coordinator contacts and visits the maker → maker corrects or confirms the story and separately decides to sell → coordinator drafts approved listing, records the maker payout, custody and packing route → maker approves the offer → buyer finds the piece through story or Shop, understands the label, and follows the corresponding purchase flow → physical handoffs and payout are tracked → Help handles any delivery issue.

### B. Made for you

Maker approves design options and capacity rules → buyer selects only allowed values, sees example-photo notice and exact final specification → maker receives both a local-language call and written message and accepts (or an explicitly committed slot is used) → buyer pays according to the disclosed acceptance rule → the same specification travels through making, packing and order tracking → any change requires a revised approval.

### C. Commission with printed images

Buyer submits a reviewed brief and references → website discloses physical visual brief delivery fee before buyer confirms print delivery → coordinator prints/shows the approved image pack and marks it delivered/reviewed → maker receives local-language calls, speaks an alternative design, cost and timing → buyer sees labelled translations and replies on the website → the maker hears subsequent replies → structured proposal is read back to the maker and approved by the buyer and maker as one version → advance and materials payment follow agreed terms → confirmed progress, dispatch and Help remain in the same commission history. The visual brief fee remains payable after successful delivery even if no proposal is ultimately accepted.

## 19. Decision log

| Date | Agreed decision |
| --- | --- |
| 17 Oct 2026 | Karigar is both a story-led gallery and a real marketplace that accommodates makers with limited digital access. |
| 17 Oct 2026 | Community posts may be public before maker partnership; outreach recommendations route promising candidates to local coordinators, with more than popularity considered. |
| 17 Oct 2026 | A maker may confirm/correct a story independently of becoming an official seller. Verified makers can request correction or removal of identifying content. |
| 17 Oct 2026 | Assisted first onboarding establishes separate feature and sale approval; the maker approves story, offer and expected payout. |
| 17 Oct 2026 | Hybrid custody: store-held exact pieces can be bought now; maker-held exact pieces require availability confirmation before payment. Labels and buttons show the difference. |
| 17 Oct 2026 | Made for you uses maker-approved limited choices, final specification, and both a custom voice call and written message to the maker. |
| 17 Oct 2026 | Open commissions use translated asynchronous buyer website messages and maker local-language calls; both approve one final proposal version before an advance and production. |
| 17 Oct 2026 | Smartphone-accessible lightweight image page or delivered physical printouts provide actual references; a physical brief delivery fee is disclosed and remains payable after successful delivery even if no order results. |
| 17 Oct 2026 | Maker Simple and Studio views share one underlying account and may be switched freely. |
| 17 Oct 2026 | Discovery has Explore stories, Shop artwork, and Meet the makers with multi-dimensional categorisation and connected story/listing paths. |
| 17 Oct 2026 | Karigar's charges vary with its actual services; maker effort and process are explained without algorithmically judging artistic worth. |
| 17 Oct 2026 | No change-of-mind returns. Damage is reported through Help; wrong item, non-delivery and agreed-scope problems are also handled there. |
| 17 Oct 2026 | Local coordinators handle first visits, physical briefs and local exceptions; central admins oversee moderation, support, payments and case routing through a shared queue. |

---

**Change control:** New features, fee rules, operational promises and changes to the decisions above should be added with a date, rationale, affected flows and acceptance criteria. Resolve the applicable open decision before treating it as a live policy. This document describes the agreed product behaviour; vendor selection, UI styling and implementation architecture can evolve without changing those behaviours.
