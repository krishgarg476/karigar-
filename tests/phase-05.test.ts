import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { conversationExamples } from "../src/lib/message-language.ts";
import { messagingInbox } from "../src/server/data/messaging-inbox.ts";
import {
  acknowledgeOrder,
  orderAttachment,
  orderMessageAction,
  updateCommunicationLanguage,
} from "../src/server/data/order-communication.ts";
import { after, before, test } from "node:test";
import type { PGlite } from "@electric-sql/pglite";
import {
  actOnOrder,
  beginPurchase,
  commitSlots,
  makerCommitments,
  orderDetail,
  purchaseOffer,
  reviewedQuote,
  reviewKey,
} from "../src/server/data/commerce.ts";
import {
  actOnCommission,
  commissionList,
  createCommission,
} from "../src/server/data/commissions.ts";
import { asActor, openDatabase } from "../src/server/data/database.ts";
import {
  requestRecovery,
  resetPassword,
  sessionActor,
  signIn,
} from "../src/server/data/identity.ts";
import {
  assistedPhone,
  decideListing,
  draftListing,
  receiveStoreArtwork,
  listingAvailability,
  makerConsent,
  makerDetail,
  onboarding,
  profileDraft,
  provisionMaker,
  recordOutreachMatch,
  saveArtwork,
  storyDraft,
} from "../src/server/data/maker-operations.ts";
import type { OptionRules } from "../src/lib/commerce.ts";
import {
  assignment,
  assignTask,
  attachFieldEvidence,
  caseDetail,
  evidenceMedia,
  fieldDetail,
  fieldEvidence,
  openHelp,
  supportQueue,
  updateCase,
  updateFieldwork,
} from "../src/server/data/operations.ts";
import {
  issueReview,
  readReview,
  submitReview,
} from "../src/server/data/review.ts";
import { seed } from "../src/server/data/seed.ts";
import {
  createCandidate,
  financeOverview,
  notificationInbox,
  operationalTrend,
  orderConversation,
  outreach,
  queueNote,
  readNotifications,
  savedRecords,
  sendOrderMessage,
  updateSettings,
} from "../src/server/data/workspace-queries.ts";

let db: PGlite;
let image: Buffer;
const account: Record<string, string> = {};
const date = "2027-01-05";

before(async () => {
  db = await openDatabase("memory://");
  await seed(db, "fictional-workspace-password");
  image = await readFile("database/fixtures/thread-study.png");
  for (const row of (
    await db.query<{ email: string; id: string }>(
      "SELECT id,email FROM karigar.accounts",
    )
  ).rows)
    account[row.email.split("@")[0]] = row.id;
});
after(async () => db?.close());

test("Studio authoring separates custody and maker approvals and versions configurations", async () => {
  const maker = "courtyard-clay";
  const base = {
    existing: "",
    craft: "ceramics",
    title: "Footed clay bowl study",
    material: "Terracotta",
    dimensions: "16 × 7 cm",
    description: "A broad foot supports the shallow bowl.",
    type: "store",
    price: 180000,
    terms: "Simulated delivery follows successful payment.",
  };
  assert.equal(await draftListing(db, account.coordinator, maker, base), true);
  const pending = (await makerDetail(db, account.artisan, maker))?.drafts.find(
    (item) => item.title === base.title,
  );
  assert.ok(pending);
  assert.equal(
    await decideListing(db, account.admin, maker, pending.id, true),
    false,
  );
  assert.equal(
    await decideListing(db, account.artisan, maker, pending.id, true),
    true,
  );
  const listing = "artwork-" + pending.id;
  assert.equal(await purchaseOffer(db, listing), null);
  assert.equal(
    await listingAvailability(db, account.artisan, maker, listing, true),
    false,
  );
  assert.equal(
    await receiveStoreArtwork(
      db,
      account.coordinator,
      maker,
      listing,
      "STUDIO-RCPT-01",
      "Inspected once.",
    ),
    false,
  );
  assert.equal(
    await receiveStoreArtwork(
      db,
      account.admin,
      maker,
      listing,
      "STUDIO-RCPT-01",
      "Inspected once.",
    ),
    true,
  );
  assert.equal(
    await receiveStoreArtwork(
      db,
      account.admin,
      maker,
      listing,
      "STUDIO-RCPT-02",
      "Duplicate.",
    ),
    false,
  );
  assert.equal(await purchaseOffer(db, listing), null);
  assert.equal(
    await listingAvailability(db, account.artisan, maker, listing, true),
    true,
  );
  const store = await purchaseOffer(db, listing);
  assert.ok(store && !store.unavailable);
  const quote = reviewedQuote(store.item, {});
  assert.ok(quote);
  const claims = await Promise.all(
    [account.buyer, account.reader].map((actor) =>
      beginPurchase(db, actor, listing, randomUUID(), {}, reviewKey(quote)),
    ),
  );
  assert.equal(claims.filter((item) => item.order).length, 1);

  const rules: OptionRules = {
    baseDays: 8,
    groups: [
      {
        id: "size",
        label: "Size",
        hi: "आकार",
        options: [
          { id: "small", label: "Small", hi: "छोटा", minor: 0, days: 0 },
          { id: "large", label: "Large", hi: "बड़ा", minor: 25000, days: 4 },
        ],
      },
    ],
    excluded: [],
  };
  const custom = {
    ...base,
    type: "made_for_you",
    title: "Footed form design",
    rules,
  };
  assert.equal(
    await draftListing(db, account.artisan, maker, {
      ...custom,
      rules: { ...rules, excluded: [{ size: "small" }, { size: "large" }] },
    }),
    false,
  );
  assert.equal(await draftListing(db, account.artisan, maker, custom), true);
  const design = (await makerDetail(db, account.artisan, maker))?.drafts.find(
    (item) => item.title === custom.title,
  );
  assert.ok(design);
  assert.equal(
    await decideListing(db, account.artisan, maker, design.id, true),
    true,
  );
  const key = "artwork-" + design.id;
  assert.equal(await commitSlots(db, account.artisan, key, 2), true);
  const original = await purchaseOffer(db, key);
  assert.ok(original);
  const chosen = { size: "large" };
  const former = reviewedQuote(original.item, chosen);
  assert.ok(former);
  const booked = await beginPurchase(
    db,
    account.buyer,
    key,
    randomUUID(),
    chosen,
    reviewKey(former),
  );
  assert.ok(booked.order);
  assert.equal(
    (await orderDetail(db, account.buyer, booked.order))?.record.state,
    "invited",
  );
  const revision = {
    ...custom,
    existing: key,
    rules: { ...rules, baseDays: 10, excluded: [chosen] },
  };
  assert.equal(await draftListing(db, account.artisan, maker, revision), true);
  const current = (await makerDetail(db, account.artisan, maker))?.drafts.find(
    (item) => item.listing_slug === key && item.state === "pending",
  );
  assert.ok(current);
  assert.equal(
    await decideListing(db, account.artisan, maker, current.id, true),
    true,
  );
  const revised = await purchaseOffer(db, key);
  assert.ok(revised);
  assert.equal(reviewedQuote(revised.item, chosen), null);
  assert.equal(
    (await makerCommitments(db, account.artisan)).find(
      (item) => item.slug === key,
    )?.remaining,
    0,
  );
  assert.deepEqual(
    (await orderDetail(db, account.buyer, booked.order))?.quote.payload,
    former,
  );
});

async function buyBowl() {
  const offer = await purchaseOffer(db, "low-clay-bowl");
  assert.ok(offer);
  const quote = reviewedQuote(offer.item, {});
  assert.ok(quote);
  const result = await beginPurchase(
    db,
    account.buyer,
    "low-clay-bowl",
    randomUUID(),
    {},
    reviewKey(quote),
  );
  assert.ok(result.order);
  assert.equal(
    await actOnOrder(db, account.buyer, result.order, {
      type: "pay",
      key: randomUUID(),
      accepts: true,
      failure: false,
    }),
    "saved",
  );
  return result.order;
}

test("Shared orders, inbox and case ownership enforce buyer, artisan and coordinator scope", async () => {
  const order = await buyBowl();
  assert.equal(
    await sendOrderMessage(db, account.reader, order, "Unrelated"),
    false,
  );
  assert.equal(
    await sendOrderMessage(
      db,
      account.buyer,
      order,
      "Please confirm the packing.",
    ),
    true,
  );
  assert.equal(
    await sendOrderMessage(
      db,
      account.admin,
      order,
      "Staff cannot speak as a participant.",
    ),
    false,
  );
  assert.equal(
    (await orderConversation(db, account.artisan, order))?.messages[0].body,
    "Please confirm the packing.",
  );
  assert.equal(
    await orderConversation(db, account["river-artisan"], order),
    null,
  );
  assert.equal(
    await actOnOrder(db, account.buyer, order, {
      type: "help",
      category: "damage",
      detail: "Fictional cracked rim.",
    }),
    "saved",
  );
  const item = (await supportQueue(db, account.buyer))[0];
  assert.equal(item.order_id, order);
  assert.equal(
    (await caseDetail(db, account.artisan, item.id))?.item.category,
    "damage",
  );
  assert.equal(await caseDetail(db, account.reader, item.id), null);
  assert.equal(await caseDetail(db, account.coordinator, item.id), null);
  const changes = {
    type: "update",
    owner: account.admin,
    priority: "high",
    status: "in-progress",
    next: "Check the packaging",
    due: date,
    resolution: "",
  } as const;
  assert.equal(await updateCase(db, account.buyer, item.id, changes), false);
  assert.equal(await updateCase(db, account.admin, item.id, changes), true);
  assert.equal(
    await updateCase(db, account.admin, item.id, {
      type: "note",
      note: "Internal assessment",
      internal: true,
    }),
    true,
  );
  assert.equal(
    (await caseDetail(db, account.buyer, item.id))?.events.some(
      (e) => e.note === "Internal assessment",
    ),
    false,
  );
  assert.equal(
    await updateCase(db, account.buyer, item.id, {
      type: "evidence",
      caption: "Buyer photo",
      internal: false,
      mime: "image/png",
      bytes: image,
    }),
    true,
  );
  const asset = (await caseDetail(db, account.admin, item.id))?.evidence[0].id;
  assert.ok(asset);
  assert.equal(await evidenceMedia(db, account.reader, item.id, asset), null);
  assert.ok(await evidenceMedia(db, account.admin, item.id, asset));
  const task = await assignTask(db, account.admin, {
    maker: "courtyard-clay",
    coordinator: account.coordinator,
    caseId: item.id,
    title: "Inspect packaging",
    next: "Arrange a visit",
    due: date,
  });
  assert.ok(task);
  assert.equal(await fieldDetail(db, account["river-coordinator"], task), null);
  assert.equal(
    await updateFieldwork(db, account["river-coordinator"], task, {
      mode: "plan",
      state: "",
      note: "Fictional visit",
      date,
      visitId: "",
    }),
    false,
  );
  assert.equal(
    await updateFieldwork(db, account.coordinator, task, {
      mode: "plan",
      state: "",
      note: "Fictional visit",
      date,
      visitId: "",
    }),
    true,
  );
  const visit = (await fieldDetail(db, account.coordinator, task))?.visits[0]
    .id;
  assert.ok(visit);
  assert.equal(
    await updateFieldwork(db, account.coordinator, task, {
      mode: "visit",
      state: "completed",
      note: "Checked case packaging.",
      date: "",
      visitId: visit,
    }),
    true,
  );
  assert.equal(
    await attachFieldEvidence(db, account.coordinator, task, {
      mime: "image/png",
      bytes: image,
      caption: "Visit photograph",
    }),
    true,
  );
  const fieldAsset = (await fieldDetail(db, account.admin, task))?.evidence[0]
    .id;
  assert.ok(fieldAsset);
  assert.equal(
    await fieldEvidence(db, account["river-coordinator"], task, fieldAsset),
    null,
  );
  assert.ok(await fieldEvidence(db, account.admin, task, fieldAsset));
  assert.equal(
    (await caseDetail(db, account.coordinator, item.id))?.item.owner_id,
    account.admin,
  );
  assert.equal(
    await updateCase(db, account.admin, item.id, {
      ...changes,
      status: "resolved",
      resolution: "Demo packaging claim reviewed",
    }),
    true,
  );
  assert.equal(
    (await caseDetail(db, account.buyer, item.id))?.item.status,
    "resolved",
  );
  assert.ok(
    (await notificationInbox(db, account.admin)).some((n) => n.target === task),
  );
  assert.ok(
    (await notificationInbox(db, account.buyer)).some(
      (n) => n.target === item.id && !n.read_at,
    ),
  );
  await readNotifications(db, account.buyer);
  assert.ok(
    (await notificationInbox(db, account.buyer)).every((n) => n.read_at),
  );
  assert.ok(
    (await notificationInbox(db, account.admin)).some((n) => !n.read_at),
  );
  assert.deepEqual(
    (await financeOverview(db, account.coordinator)).transactions,
    [],
  );
  assert.deepEqual(await operationalTrend(db, account.coordinator), []);
  const report = await operationalTrend(db, account.admin);
  assert.equal(report.length, 7);
  assert.ok(report.some((day) => day.orders > 0));
  assert.ok(report.some((day) => day.cases > 0));
  assert.ok(report.some((day) => day.field_tasks > 0));
  assert.equal(await queueNote(db, account.coordinator, "Unauthorized"), null);
  assert.equal(
    await queueNote(db, account.admin, "Field team planning note"),
    "Field team planning note",
  );
  assert.equal(await queueNote(db, account.admin), "Field team planning note");
  await assert.rejects(
    asActor(db, null, (tx) =>
      tx.query("SELECT reason FROM karigar.support_cases"),
    ),
    /permission denied/,
  );
});

test("Order communication scopes private media, translates phrasebook examples, and records missed phone attempts", async () => {
  const offer = await purchaseOffer(db, "border-cloth");
  assert.ok(offer);
  const quote = reviewedQuote(offer.item, {});
  assert.ok(quote);
  const result = await beginPurchase(
    db,
    account.buyer,
    "border-cloth",
    randomUUID(),
    {},
    reviewKey(quote),
  );
  assert.ok(result.order);
  const order = result.order;
  const maker = account["river-artisan"];
  const buyer = account.buyer;
  const [question, reply] = conversationExamples;
  assert.equal(await updateCommunicationLanguage(db, buyer, "en"), true);
  assert.equal(await updateCommunicationLanguage(db, maker, "hi"), true);
  assert.equal(
    await updateCommunicationLanguage(db, account.admin, "bn"),
    false,
  );
  for (const [language, original] of Object.entries(question)) {
    assert.equal(await sendOrderMessage(db, buyer, order, original), true);
    const last = (await orderConversation(db, maker, order))?.messages.at(-1);
    assert.equal(last?.body, original);
    assert.equal(last?.source, language);
    assert.equal(last?.status, language === "hi" ? "original" : "translated");
    if (language !== "hi") assert.equal(last?.rendered, question.hi);
  }
  for (const [language, original] of Object.entries(reply)) {
    assert.equal(await sendOrderMessage(db, maker, order, original), true);
    const last = (await orderConversation(db, buyer, order))?.messages.at(-1);
    assert.equal(last?.body, original);
    assert.equal(last?.source, language);
    if (language !== "en") assert.equal(last?.rendered, reply.en);
  }
  const unsupported = "বিকেলে আলো বদলে যায়।";
  assert.equal(
    await sendOrderMessage(db, maker, order, unsupported, {
      mime: "image/png",
      bytes: image,
    }),
    true,
  );
  const last = (await orderConversation(db, buyer, order))?.messages.at(-1);
  assert.ok(last);
  assert.equal(last.source, "bn");
  assert.equal(last.status, "unavailable");
  assert.equal(last.rendered, null);
  assert.equal(last.body, unsupported);
  assert.equal(
    (await messagingInbox(db, buyer)).find((entry) => entry.id === order)
      ?.unread,
    5,
  );
  assert.equal(await acknowledgeOrder(db, buyer, order, last.id), true);
  assert.equal(
    (await messagingInbox(db, buyer)).find((entry) => entry.id === order)
      ?.unread,
    0,
  );
  assert.equal(
    (await orderConversation(db, maker, order))?.messages.at(-1)?.seen,
    true,
  );
  assert.equal(
    (await orderAttachment(db, buyer, order, last.id))?.mime,
    "image/png",
  );
  for (const outsider of [
    account.admin,
    account["river-coordinator"],
    account.artisan,
    account.reader,
  ]) {
    assert.equal(await orderConversation(db, outsider, order), null);
    assert.equal(await orderAttachment(db, outsider, order, last.id), null);
    assert.equal(
      await orderMessageAction(db, outsider, order, last.id, "translate", ""),
      false,
    );
  }
  assert.equal(
    await sendOrderMessage(db, maker, order, "Delivery in 4 days."),
    true,
  );
  const wording = (await orderConversation(db, buyer, order))?.messages.at(-1);
  assert.ok(wording?.needs_confirmation);
  assert.equal(
    await orderMessageAction(
      db,
      buyer,
      order,
      wording.id,
      "confirm",
      "Four days from dispatch",
    ),
    false,
  );
  assert.equal(
    await orderMessageAction(
      db,
      buyer,
      order,
      wording.id,
      "concern",
      "From which date?",
    ),
    true,
  );
  assert.equal(
    await orderMessageAction(
      db,
      maker,
      order,
      wording.id,
      "confirm",
      "Four days from dispatch",
    ),
    true,
  );
  assert.equal(
    (await orderConversation(db, buyer, order))?.messages.at(-1)?.confirmation,
    "Four days from dispatch",
  );
  const relay = (await orderConversation(db, buyer, order))?.messages[0];
  assert.ok(relay);
  assert.equal(
    await orderMessageAction(db, buyer, order, relay.id, "relay", "missed"),
    true,
  );
  assert.equal(
    await orderMessageAction(db, buyer, order, relay.id, "respond", ""),
    false,
  );
  assert.equal(
    await orderMessageAction(db, buyer, order, relay.id, "retry", "success"),
    true,
  );
  assert.equal(
    await orderMessageAction(db, buyer, order, relay.id, "respond", ""),
    true,
  );
  const completed = await orderConversation(db, buyer, order);
  assert.deepEqual(
    completed?.messages[0].relays.map((attempt) => attempt.state),
    ["missed", "responded"],
  );
  assert.equal(completed?.messages.at(-1)?.simulated, true);
  assert.equal(completed?.messages.at(-1)?.rendered, reply.en);
});

test("Outreach and onboarding preserve independent story, profile and selling authority", async () => {
  for (const source of ["unmatched-first", "unmatched-second"]) {
    await db.query(
      `INSERT INTO karigar.stories(slug,title,body,attribution,origin,region_slug,published)
      VALUES ($1,'Fictional textile lead','Sample','Demo buyer','community','prayagraj',true)`,
      [source],
    );
    await db.query(
      "INSERT INTO karigar.contributions(story_slug,contributor_id,provenance) VALUES ($1,$2,'Demo origin')",
      [source, account.buyer],
    );
  }
  const candidateInput = {
    story: "unmatched-first",
    name: "Fictional textile candidate",
    region: "prayagraj",
    craft: "textiles",
    reason: "Verified by local team",
  };
  assert.equal(
    await createCandidate(db, account.coordinator, candidateInput),
    null,
  );
  const candidate = await createCandidate(db, account.admin, candidateInput);
  assert.ok(candidate);
  assert.equal(
    await recordOutreachMatch(
      db,
      account.admin,
      "unmatched-second",
      candidate,
      "Matching workshop contact",
    ),
    true,
  );
  assert.equal(
    (await outreach(db, account.admin)).filter(
      (entry) => entry.maker_slug === candidate,
    ).length,
    2,
  );
  assert.equal(
    (await outreach(db, account.coordinator)).some(
      (entry) => entry.maker_slug === candidate,
    ),
    false,
  );
  assert.ok(
    (await outreach(db, account.admin)).some(
      (item) =>
        item.slug === "a-window-of-cloth" && item.maker_slug === "paper-window",
    ),
  );
  assert.equal(
    await makerDetail(db, account.coordinator, "paper-window"),
    null,
  );
  assert.equal(
    await assignment(db, account.coordinator, {
      maker: "paper-window",
      coordinator: account.coordinator,
      move: false,
    }),
    false,
  );
  assert.equal(
    await assignment(db, account.admin, {
      maker: "paper-window",
      coordinator: account.coordinator,
      move: false,
    }),
    true,
  );
  assert.equal(
    await onboarding(db, account.coordinator, "paper-window", {
      stage: "interested",
      story: "interested",
      selling: "unknown",
      device: "basic-phone",
      hours: "10–12 IST",
      note: "Fictional first conversation",
      phone: "DEMO",
      language: "hi",
      channel: "phone",
    }),
    true,
  );
  assert.equal(
    await assistedPhone(
      db,
      account.coordinator,
      "paper-window",
      "Story review assistance",
      true,
    ),
    true,
  );
  const token = await issueReview(db, "a-window-of-cloth", account.coordinator);
  assert.ok(await readReview(db, token));
  await assert.rejects(
    issueReview(db, "a-window-of-cloth", account["river-coordinator"]),
  );
  assert.equal(
    await submitReview(
      db,
      token,
      "correction",
      "Clarify how the pattern is folded.",
    ),
    true,
  );
  assert.ok(
    (await makerDetail(db, account.coordinator, "paper-window"))?.storyRequests
      .length,
  );
  assert.equal(
    await provisionMaker(
      db,
      account.admin,
      "paper-window",
      "paper-demo@karigar.test",
    ),
    true,
  );
  const maker = (await makerDetail(db, account.admin, "paper-window"))?.profile
    .account_id;
  assert.ok(maker);
  assert.equal(
    await signIn(db, "paper-demo@karigar.test", "fictional-artisan-password"),
    null,
  );
  await requestRecovery(db, "paper-demo@karigar.test");
  const activation = (
    await db.query<{ token: string }>(
      `SELECT b.token FROM karigar.demo_recovery_outbox b
    JOIN karigar.recovery_tokens r ON r.digest=b.digest WHERE r.account_id=$1`,
      [maker],
    )
  ).rows[0].token;
  assert.equal(
    await resetPassword(db, activation, "fictional-artisan-password"),
    true,
  );
  const makerSession = await signIn(
    db,
    "paper-demo@karigar.test",
    "fictional-artisan-password",
  );
  assert.ok(makerSession);
  assert.equal((await sessionActor(db, makerSession))?.role, "artisan");
  assert.equal(
    await profileDraft(
      db,
      account.coordinator,
      "paper-window",
      "An illustrative maker profile.",
    ),
    true,
  );
  const profile = (await makerDetail(db, maker, "paper-window"))?.draft;
  assert.ok(profile);
  assert.equal(
    await makerConsent(
      db,
      account.coordinator,
      "paper-window",
      "profile",
      profile.revision,
    ),
    false,
  );
  assert.equal(
    await makerConsent(db, maker, "paper-window", "profile", profile.revision),
    true,
  );
  assert.equal(
    await storyDraft(
      db,
      account.coordinator,
      "paper-window",
      "The workshop story",
      "Fictional maker story.",
      "textiles",
    ),
    true,
  );
  const story = (await makerDetail(db, maker, "paper-window"))?.stories.find(
    (s) => s.title === "The workshop story",
  );
  assert.ok(story);
  assert.equal(
    await makerConsent(db, maker, "paper-window", "story", story.slug),
    true,
  );
  assert.equal(
    (await makerDetail(db, maker, "paper-window"))?.profile.selling,
    false,
  );
  const input = {
    existing: "",
    craft: "textiles",
    title: "New dye study",
    material: "Cotton",
    description: "A fictional artwork.",
    type: "artisan",
    price: 190000,
    terms: "Demo maker proceeds INR 1900.",
  };
  assert.equal(
    await draftListing(db, account.coordinator, "paper-window", input),
    true,
  );
  const draft = (await makerDetail(db, maker, "paper-window"))?.drafts[0].id;
  assert.ok(draft);
  assert.equal(
    await decideListing(db, account.admin, "paper-window", draft, true),
    false,
  );
  assert.equal(
    await decideListing(db, maker, "paper-window", draft, true),
    false,
  );
  assert.equal(
    await makerConsent(db, maker, "paper-window", "selling", ""),
    true,
  );
  assert.equal(
    await decideListing(db, maker, "paper-window", draft, true),
    true,
  );
  const listing = "artwork-" + draft;
  const offer = await purchaseOffer(db, listing);
  assert.ok(offer);
  const quote = reviewedQuote(offer.item, {});
  assert.ok(quote);
  const order = (
    await beginPurchase(
      db,
      account.buyer,
      listing,
      randomUUID(),
      {},
      reviewKey(quote),
    )
  ).order;
  assert.ok(order);
  assert.equal(
    await actOnOrder(db, account.buyer, order, {
      type: "pay",
      key: randomUUID(),
      failure: false,
      accepts: true,
    }),
    "blocked",
  );
  assert.equal(await actOnOrder(db, maker, order, { type: "accept" }), "saved");
  assert.equal(
    await actOnOrder(db, account.buyer, order, {
      type: "pay",
      key: randomUUID(),
      failure: false,
      accepts: true,
    }),
    "saved",
  );
  for (const from of ["paid", "preparing", "packed", "dispatched"] as const)
    assert.equal(
      await actOnOrder(db, maker, order, {
        type: "advance",
        from,
        failure: false,
      }),
      "saved",
    );
  assert.equal(
    (await orderDetail(db, maker, order))?.payout?.amount_minor,
    190000,
  );
  assert.equal(
    await actOnOrder(db, account.buyer, order, {
      type: "help",
      category: "scope",
      detail: "Please check the sizing note on the delivered sample.",
    }),
    "saved",
  );
  assert.ok(
    (await supportQueue(db, account.admin)).some(
      (item) => item.order_id === order,
    ),
  );
});

test("Saved work, preferences and commission Help link to scoped shared records", async () => {
  assert.equal(
    await saveArtwork(db, account.artisan, "woven-wall-study", true),
    false,
  );
  assert.equal(
    await saveArtwork(db, account.buyer, "woven-wall-study", true),
    true,
  );
  assert.ok(
    (await savedRecords(db, account.buyer)).some(
      (row) => row.slug === "woven-wall-study",
    ),
  );
  assert.equal((await savedRecords(db, account.reader)).length, 0);
  assert.equal(
    await updateSettings(db, account["river-artisan"], {
      name: "River Artisan",
      mobile: "",
      locale: "hi",
      channel: "mixed",
      language: "hi",
      phone: "DEMO",
    }),
    true,
  );
  const project = await createCommission(
    db,
    account.buyer,
    "woven-wall-study",
    {
      object: "Demo work",
      dimensions: "40 cm",
      materials: "Cotton",
      requirements: "Indigo",
      flexibility: "Size",
      budgetMin: 10000,
      budgetMax: 100000,
      date: "",
    },
    "physical",
    "en",
    [
      {
        mime: "image/png",
        bytes: image,
        alt: "Sample",
        note: "Palette reference",
      },
    ],
  );
  assert.ok(project);
  assert.equal(
    (
      await actOnCommission(db, account.buyer, project, {
        type: "send",
        confirms: true,
        failure: false,
      })
    ).code,
    "saved",
  );
  assert.ok(
    (await commissionList(db, account["river-coordinator"])).some(
      (item) => item.id === project,
    ),
  );
  assert.equal(
    (await commissionList(db, account.coordinator)).some(
      (item) => item.id === project,
    ),
    false,
  );
  const id = await openHelp(db, account["river-artisan"], {
    category: "scope",
    reason: "Clarify demo project scope",
    order: "",
    project,
  });
  assert.ok(id);
  assert.equal(
    (await caseDetail(db, account.buyer, id))?.item.project_id,
    project,
  );
  assert.equal(await caseDetail(db, account.reader, id), null);
});
