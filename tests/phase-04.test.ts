import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import type { PGlite } from "@electric-sql/pglite";
import {
  sampleBuyerMessage,
  sampleMakerReply,
  type Brief,
  type ProposalInput,
} from "../src/lib/commission.ts";
import {
  actOnCommission,
  commissionDetail,
  commissionMedia,
  createCommission,
  scopedReferences,
  type CommissionCommand,
  type Project,
} from "../src/server/data/commissions.ts";
import { asActor, openDatabase } from "../src/server/data/database.ts";
import { seed } from "../src/server/data/seed.ts";

let db: PGlite;
const actor: Record<string, string> = {};
const listing = "woven-wall-study";
const brief: Brief = {
  object: "Study in indigo",
  dimensions: "50 × 60 cm",
  materials: "Natural cotton",
  requirements: "Wall mounting",
  flexibility: "Border may vary",
  budgetMin: 100000,
  budgetMax: 300000,
  date: "",
};
let image: Uint8Array;
const makerTerms = {
  design: "दीवार की सजावट",
  specification: "सूती, 50 × 60 सेमी",
  variation: "रंग थोड़ा बदल सकता है",
  timing: "बनाने में 15 दिन, भेजने में 2 दिन",
  revisions: "एक बदलाव",
  cancellation: "बनाने से पहले समीक्षा",
};
const input: ProposalInput = {
  ...makerTerms,
  language: "hi",
  artwork: 200000,
  service: 10000,
  shipping: 16000,
  advance: 80000,
  materialsAdvance: 40000,
  buyerText: {
    design: "Wall hanging",
    specification: "Natural cotton, 50 × 60 cm",
    variation: "Some indigo variation",
    timing: "15 making days, 2 dispatch days",
    revisions: "One included revision",
    cancellation: "Review before making starts",
  },
};

before(async () => {
  db = await openDatabase("memory://");
  await seed(db, "fictional-commission-password");
  for (const row of (
    await db.query<{ email: string; id: string }>(
      "SELECT id,email FROM karigar.accounts",
    )
  ).rows)
    actor[row.email.split("@")[0]] = row.id;
  image = await readFile("database/fixtures/thread-study.png");
});
after(async () => db?.close());

const action = (id: string, who: string, command: CommissionCommand) =>
  actOnCommission(db, actor[who], id, command);
async function change(
  id: string,
  who: string,
  command: CommissionCommand,
  result = "saved",
) {
  assert.equal((await action(id, who, command)).code, result);
}
async function create(
  route: "digital" | "physical" = "digital",
  hasReference = true,
) {
  const project = await createCommission(
    db,
    actor.buyer,
    listing,
    brief,
    route,
    "en",
    hasReference
      ? [
          {
            mime: "image/png",
            bytes: image,
            alt: "Indigo sample",
            note: "Use this only for the palette.",
          },
        ]
      : [],
  );
  assert.ok(project);
  return project;
}
const send = { type: "send", confirms: true, failure: false } as const;
const maker = "river-artisan",
  coordinator = "river-coordinator";
const payment = (
  type: "approve" | "advance" | "revision",
  version: number,
  note = "",
  failure = false,
) => ({ type, version, confirmed: true, note, failure }) as const;
const message = (
  body: string,
  source: "en" | "hi",
  fields: Partial<Extract<CommissionCommand, { type: "post" }>> = {},
) =>
  ({
    type: "post",
    body,
    source,
    voice: false,
    reply: "",
    relay: true,
    failure: false,
    ambiguous: false,
    ...fields,
  }) as const;
const detail = (id: string, who = "buyer") =>
  commissionDetail(db, actor[who], id);

test("A phone-assisted commission can exercise a labelled scripted response without maker sign-in", async () => {
  const id = await create();
  await change(id, "buyer", send);
  await change(
    id,
    "buyer",
    message(sampleBuyerMessage, "en", { failure: true }),
  );
  const first = (await detail(id))?.messages[0];
  assert.ok(first);
  const simulate = { type: "simulate-phone-reply", message: first.id } as const;
  await change(id, "buyer", simulate, "blocked");
  await change(id, "buyer", {
    type: "retry",
    message: first.id,
    failure: false,
  });
  await change(id, maker, simulate, "blocked");
  await change(id, "buyer", simulate);
  await change(id, "buyer", simulate, "blocked");
  const project = await detail(id);
  assert.equal(project?.messages[0].call_state, "responded");
  assert.equal(project?.messages[1].original, sampleMakerReply);
  assert.equal(project?.messages[1].simulated_by, actor.buyer);
  assert.equal(
    project?.messages[1].translation,
    "Yes, I can make a wall hanging in indigo and natural cotton.",
  );
  assert.equal((await detail(id, "admin"))?.messages.length, 0);
  assert.equal(project?.approvals.length, 0);
});

test("COM-01–06 reviewed brief, image security, expiring reference links, physical delivery and refund", async () => {
  const id = await create();
  assert.equal((await detail(id))?.project.status, "draft");
  assert.equal(await detail(id, maker), null);
  assert.equal(await detail(id, "reader"), null);
  await change(id, "buyer", { ...send, confirms: false }, "blocked");
  const asset = (await detail(id))!.assets[0].id;
  assert.ok(
    await commissionMedia(db, { actor: actor.buyer, project: id }, asset),
  );
  assert.equal(
    await commissionMedia(db, { actor: actor.reader, project: id }, asset),
    null,
  );
  await change(id, "buyer", send);
  assert.equal(await detail(id, coordinator), null);
  const link = (await action(id, "buyer", { type: "new-link" })).token;
  assert.ok(link);
  assert.equal(
    (await scopedReferences(db, link))?.assets[0].note,
    "Use this only for the palette.",
  );
  const next = await create();
  const unrelated = (await detail(next))!.assets[0].id;
  assert.equal(await commissionMedia(db, { token: link }, unrelated), null);
  assert.deepEqual(
    Buffer.from((await commissionMedia(db, { token: link }, asset))!.content),
    image,
  );
  await db.exec(
    "UPDATE karigar.commission_reference_links SET expires_at=now()-interval '1 hour'",
  );
  assert.equal(await scopedReferences(db, link), null);
  const second = (await action(id, maker, { type: "new-link" })).token!;
  await change(id, "buyer", { type: "revoke-link" });
  assert.equal(await scopedReferences(db, second), null);
  await change(id, maker, { type: "interested" });
  await change(id, maker, { type: "draft", edit: 0, input }, "review-required");
  await change(
    id,
    maker,
    { type: "review-references", confirmed: false },
    "blocked",
  );
  await change(id, maker, { type: "review-references", confirmed: true });
  assert.ok((await detail(id))?.project.references_reviewed_at);
  assert.equal(
    await createCommission(
      db,
      actor.buyer,
      listing,
      brief,
      "physical",
      "en",
      [],
    ),
    null,
  );
  assert.equal(
    await createCommission(db, actor.buyer, listing, brief, "digital", "en", [
      {
        mime: "image/png",
        bytes: Buffer.from("fake"),
        alt: "Example",
        note: "Note",
      },
    ]),
    null,
  );
  const printed = await create("physical");
  assert.equal((await detail(printed))?.project.fee_minor, 18000);
  await change(printed, "buyer", { ...send, failure: true }, "declined");
  assert.equal((await detail(printed))?.project.status, "draft");
  await change(printed, "buyer", send);
  await change(
    printed,
    maker,
    { type: "review-references", confirmed: true },
    "blocked",
  );
  await change(
    printed,
    "coordinator",
    { type: "prepare", evidence: "Wrong scope" },
    "forbidden",
  );
  await change(printed, coordinator, {
    type: "prepare",
    evidence: "Exact pack printed",
  });
  await change(printed, coordinator, {
    type: "deliver",
    evidence: "Showed approved printouts",
  });
  assert.equal((await detail(printed))?.project.references_reviewed_at, null);
  await change(printed, maker, { type: "review-references", confirmed: true });
  assert.equal((await detail(printed, coordinator))?.messages.length, 0);
  const failed = await create("physical");
  await change(failed, "buyer", send);
  await change(failed, coordinator, {
    type: "delivery-failed",
    evidence: "Maker visit missed",
  });
  assert.ok(
    (await detail(failed))?.events.some((e) => e.kind === "fee_refunded"),
  );
  await change(
    failed,
    coordinator,
    { type: "delivery-failed", evidence: "Replay" },
    "blocked",
  );
  await change(
    failed,
    maker,
    { type: "review-references", confirmed: true },
    "blocked",
  );
});

test("COM-07–10 exact translations, bounded missed-call retry, private consented audio and concerns", async () => {
  const id = await create("digital", false);
  await change(id, "buyer", send);
  await change(id, maker, { type: "interested" });
  await change(
    id,
    "buyer",
    message(sampleBuyerMessage, "en", { failure: true }),
  );
  const turn = (await detail(id))!.messages[0];
  assert.equal(turn.call_state, "missed");
  assert.equal(turn.original, sampleBuyerMessage);
  assert.match(turn.translation ?? "", /प्राकृतिक सूत/);
  await change(
    id,
    maker,
    { type: "heard", message: turn.id, failure: false },
    "blocked",
  );
  await change(id, "buyer", {
    type: "retry",
    message: turn.id,
    failure: false,
  });
  await change(id, maker, { type: "heard", message: turn.id, failure: false });
  const wav = Buffer.from("RIFF0000WAVEfmt 0000", "ascii");
  await change(
    id,
    maker,
    message(sampleMakerReply, "hi", {
      voice: true,
      reply: turn.id,
      relay: false,
      audio: { mime: "audio/wav", bytes: wav },
    }),
  );
  const reply = (await detail(id))!.messages.find(
    (row) => row.author === "artisan",
  )!;
  assert.equal(reply.original, sampleMakerReply);
  assert.match(reply.translation ?? "", /natural cotton/);
  assert.equal(reply.has_audio, true);
  assert.ok(
    await commissionMedia(
      db,
      { actor: actor.buyer, project: id },
      reply.id,
      true,
    ),
  );
  assert.equal(
    await commissionMedia(
      db,
      { actor: actor.reader, project: id },
      reply.id,
      true,
    ),
    null,
  );
  await assert.rejects(
    asActor(db, null, (tx) =>
      tx.query("SELECT * FROM karigar.commission_messages"),
    ),
    /permission denied/,
  );
  await change(id, "buyer", {
    type: "concern",
    message: reply.id,
    detail: "Please verify the material.",
  });
  await change(id, maker, { type: "draft", edit: 0, input }, "review-required");
  await change(
    id,
    "buyer",
    { type: "resolve", message: reply.id, detail: "Wrong authority" },
    "blocked",
  );
  await change(id, maker, {
    type: "resolve",
    message: reply.id,
    detail: "The material is natural cotton.",
  });
  await change(
    id,
    "buyer",
    message("Could the price be approximately 4 or 14 thousand?", "en"),
  );
  const uncertain = (await detail(id))!.messages.find(
    (item) => item.needs_review,
  )!;
  assert.equal(uncertain.call_state, "held");
  await change(
    id,
    "buyer",
    { type: "retry", message: uncertain.id, failure: false },
    "blocked",
  );
  await change(id, maker, { type: "draft", edit: 0, input }, "review-required");
  await change(id, "buyer", {
    type: "resolve",
    message: uncertain.id,
    detail: "रकम केवल बजट का सवाल है, 14000 रुपये।",
  });
  assert.equal(
    (await detail(id))?.messages.find((m) => m.id === uncertain.id)
      ?.translation,
    null,
  );
  for (let attempt = 0; attempt < 3; attempt++)
    await change(id, "buyer", {
      type: "retry",
      message: uncertain.id,
      failure: true,
    });
  await change(
    id,
    "buyer",
    { type: "retry", message: uncertain.id, failure: false },
    "blocked",
  );
});

test("COM-11–16 corrected readback, immutable versions, mismatched approvals, advance and fulfilment", async () => {
  const id = await create("digital", false);
  await change(id, "buyer", send);
  await change(id, maker, { type: "interested" });
  await change(id, "admin", { type: "draft", edit: 0, input }, "blocked");
  await change(id, maker, { type: "draft", edit: 0, input });
  const edit = (await detail(id, maker))!.draft!.edit;
  assert.equal((await detail(id))?.draft, undefined);
  await change(id, maker, { type: "issue", edit, confirmed: false }, "blocked");
  await change(id, maker, {
    type: "draft",
    edit,
    input: { ...input, shipping: 15000 },
  });
  await change(id, maker, { type: "issue", edit, confirmed: true }, "stale");
  await change(id, maker, { type: "issue", edit: edit + 1, confirmed: true });
  await change(id, "buyer", payment("approve", 1));
  await change(id, "buyer", payment("advance", 1), "approval-required");
  await change(id, "buyer", payment("revision", 1, sampleBuyerMessage));
  await change(id, maker, payment("approve", 1), "stale");
  await change(id, maker, {
    type: "draft",
    edit: 0,
    input: { ...input, advance: 75000 },
  });
  await change(id, maker, {
    type: "issue",
    edit: (await detail(id, maker))!.draft!.edit,
    confirmed: true,
  });
  await assert.rejects(
    db.query(
      "UPDATE karigar.commission_proposals SET terms='{}' WHERE project_id=$1 AND version=1",
      [id],
    ),
    /immutable/,
  );
  assert.equal((await detail(id))?.proposals[1].terms.shipping, 15000);
  await change(id, maker, payment("approve", 2));
  await change(id, "buyer", payment("advance", 2), "approval-required");
  await change(id, "buyer", payment("approve", 1), "stale");
  await change(id, "admin", payment("approve", 2), "blocked");
  await change(id, "buyer", payment("approve", 2));
  await change(id, "buyer", payment("advance", 2, "", true), "declined");
  await change(id, "buyer", payment("advance", 2));
  await change(id, "buyer", payment("advance", 2), "blocked");
  const checkpoint = {
    type: "progress",
    from: "making",
    note: "Sample woven",
    failure: false,
  } as const;
  await change(id, "buyer", checkpoint, "blocked");
  await change(id, maker, checkpoint);
  await change(
    id,
    maker,
    { ...checkpoint, from: "ready", failure: true },
    "operation-failed",
  );
  await change(id, maker, { ...checkpoint, from: "ready" });
  await change(id, maker, { ...checkpoint, from: "dispatched" });
  await change(id, "buyer", {
    type: "help",
    note: "Question about the simulated delivery",
  });
  const completed = await detail(id);
  assert.equal(
    completed?.project.status,
    "delivered" satisfies Project["status"],
  );
  assert.equal(completed?.project.paid_version, 2);
  assert.ok(completed?.events.find((e) => e.kind === "help_open"));
  assert.equal(
    (
      await db.query(
        "SELECT 1 FROM karigar.demo_operations WHERE operation='payment' AND request_key=$1",
        [id + ":advance:2"],
      )
    ).rows.length,
    1,
  );
});
