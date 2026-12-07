import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import type { PGlite } from "@electric-sql/pglite";
import {
  actOnOrder,
  beginPurchase,
  commitSlots,
  orderDetail,
  orderList,
  purchaseOffer,
  reviewedQuote,
  reviewKey,
  type State,
} from "../src/server/data/commerce.ts";
import { asActor, openDatabase } from "../src/server/data/database.ts";
import { seed } from "../src/server/data/seed.ts";

let db: PGlite;
const actors: Record<string, string> = {};
const pay = (key = randomUUID(), failure = false) =>
  ({ type: "pay", key, failure, accepts: true }) as const;

before(async () => {
  db = await openDatabase("memory://");
  await seed(db, "fictional-commerce-passphrase");
  for (const { id, email } of (
    await db.query<{ id: string; email: string }>(
      "SELECT id,email FROM karigar.accounts",
    )
  ).rows) {
    actors[email.split("@")[0]] = id;
  }
});
after(async () => db?.close());

async function request(
  slug: string,
  buyer = actors.buyer,
  selected: Record<string, string> = {},
  key = randomUUID(),
) {
  const details = await purchaseOffer(db, slug);
  assert.ok(details);
  const quote = reviewedQuote(details.item, selected);
  assert.ok(quote);
  return beginPurchase(db, buyer, slug, key, selected, reviewKey(quote));
}

async function order(
  slug: string,
  buyer = actors.buyer,
  selected: Record<string, string> = {},
) {
  const result = await request(slug, buyer, selected);
  assert.ok(result.order);
  return result.order;
}

test("ORD-01–03/11/13–14 custody, concurrent reservation, expiry, release, duplicate payment and fulfilment", async () => {
  const info = await purchaseOffer(db, "low-clay-bowl");
  assert.ok(
    info?.item.received_at && info.item.reference && info.item.condition_note,
  );
  const [a, b] = await Promise.all([
    request("low-clay-bowl"),
    request("low-clay-bowl", actors.reader),
  ]);
  assert.equal([a, b].filter((r) => r.order).length, 1);
  const held = a.order ?? b.order!;
  const owner = a.order ? actors.buyer : actors.reader;
  const stranger = a.order ? actors.reader : actors.buyer;
  assert.equal(
    (await purchaseOffer(db, "low-clay-bowl", owner))?.resumeOrder,
    held,
  );
  assert.equal(
    (await purchaseOffer(db, "low-clay-bowl", stranger))?.resumeOrder,
    null,
  );
  assert.equal((await purchaseOffer(db, "low-clay-bowl"))?.resumeOrder, null);
  assert.equal(await orderDetail(db, stranger, held), null);
  assert.equal(await actOnOrder(db, stranger, held, pay()), "forbidden");
  assert.equal(
    await actOnOrder(db, owner, held, { ...pay(), accepts: false }),
    "blocked",
  );
  await db.query(
    "UPDATE karigar.orders SET until_at=now()-interval '1 second' WHERE id=$1",
    [held],
  );
  assert.equal((await orderDetail(db, owner, held))?.record.state, "expired");
  assert.equal(
    (await purchaseOffer(db, "low-clay-bowl", owner))?.resumeOrder,
    null,
  );
  const cancelled = await order("low-clay-bowl");
  assert.equal(
    await actOnOrder(db, actors.buyer, cancelled, { type: "release" }),
    "saved",
  );
  assert.equal(
    (await orderDetail(db, actors.buyer, cancelled))?.record.state,
    "released",
  );
  const failed = await order("low-clay-bowl");
  assert.equal(
    await actOnOrder(db, actors.buyer, failed, pay(randomUUID(), true)),
    "declined",
  );
  assert.equal(
    (await orderDetail(db, actors.buyer, failed))?.record.state,
    "released",
  );
  const key = randomUUID();
  const first = await request("low-clay-bowl", actors.buyer, {}, key);
  assert.ok(first.order);
  assert.equal(
    (await request("low-clay-bowl", actors.buyer, {}, key)).order,
    first.order,
  );
  const debit = pay();
  const paid = await Promise.all([
    actOnOrder(db, actors.buyer, first.order, debit),
    actOnOrder(db, actors.buyer, first.order, debit),
  ]);
  assert.deepEqual(paid, ["saved", "saved"]);
  assert.equal(
    await actOnOrder(db, actors.buyer, first.order, pay()),
    "blocked",
  );
  assert.equal(
    (await request("low-clay-bowl", actors.reader)).error,
    "unavailable",
  );
  const detail = await orderDetail(db, actors.buyer, first.order);
  assert.equal(
    detail?.history.filter((entry) => entry.event === "paid").length,
    1,
  );
  assert.deepEqual(detail?.quote.payload.quote, {
    artwork: 180000,
    service: 12000,
    shipping: 14000,
    tax: 0,
    total: 206000,
  });
  assert.equal(
    await actOnOrder(db, actors.artisan, first.order, {
      type: "advance",
      from: "paid",
      failure: false,
    }),
    "blocked",
  );
  assert.equal(
    await actOnOrder(db, actors.admin, first.order, {
      type: "advance",
      from: "paid",
      failure: true,
    }),
    "operation-failed",
  );
  for (const from of ["paid", "preparing", "packed", "dispatched"] as State[]) {
    assert.equal(
      await actOnOrder(db, actors.admin, first.order, {
        type: "advance",
        from,
        failure: false,
      }),
      "saved",
    );
  }
  assert.equal(
    (await orderDetail(db, actors.admin, first.order))?.payout?.amount_minor,
    180000,
  );
  assert.equal(
    (await orderDetail(db, actors.buyer, first.order))?.payout,
    undefined,
  );
  assert.ok(
    (await orderList(db, actors.buyer)).some(
      (item) => item.id === first.order && item.state === "delivered",
    ),
  );
  assert.equal(
    await actOnOrder(db, actors.buyer, first.order, {
      type: "help",
      category: "non-delivery",
      detail: "Fictional case",
    }),
    "saved",
  );
  assert.equal(
    (await orderDetail(db, actors.buyer, first.order))?.support.length,
    1,
  );
  await assert.rejects(
    asActor(db, null, (tx) => tx.query("SELECT * FROM karigar.order_payouts")),
    /permission denied/,
  );
});

test("ORD-04–05 maker-held requests require the owning maker and surface decline, expiry and payment", async () => {
  const id = await order("border-cloth");
  assert.equal(
    (await request("border-cloth", actors.reader)).error,
    "unavailable",
  );
  assert.equal(await actOnOrder(db, actors.buyer, id, pay()), "blocked");
  assert.equal(await orderDetail(db, actors.artisan, id), null);
  assert.equal(await orderDetail(db, actors.coordinator, id), null);
  assert.equal(
    await actOnOrder(db, actors.admin, id, { type: "accept" }),
    "blocked",
  );
  assert.equal(
    await actOnOrder(db, actors["river-artisan"], id, { type: "reject" }),
    "saved",
  );
  assert.equal(
    (await orderDetail(db, actors.buyer, id))?.record.state,
    "rejected",
  );
  assert.equal(await actOnOrder(db, actors.buyer, id, pay()), "blocked");
  const timeout = await order("border-cloth");
  await db.query(
    "UPDATE karigar.orders SET until_at=now()-interval '1 second' WHERE id=$1",
    [timeout],
  );
  assert.equal(
    (await orderDetail(db, actors.buyer, timeout))?.record.state,
    "expired",
  );
  const next = await order("border-cloth");
  assert.equal(
    await actOnOrder(db, actors["river-artisan"], next, { type: "accept" }),
    "saved",
  );
  assert.equal(
    (await orderDetail(db, actors.buyer, next))?.record.state,
    "invited",
  );
  assert.equal(
    await actOnOrder(db, actors.buyer, next, pay(randomUUID(), true)),
    "declined",
  );
  assert.equal(await actOnOrder(db, actors.buyer, next, pay()), "saved");
});

test("ORD-06–12 approved options, immutable review and revisions, calls, and finite committed-slot capacity", async () => {
  const slug = "fluted-planter";
  const found = await purchaseOffer(db, slug);
  assert.ok(found);
  assert.equal(
    reviewedQuote(found.item, { size: "large", finish: "burnished" }),
    null,
  );
  assert.equal(
    reviewedQuote(found.item, { size: "large", finish: "invented" }),
    null,
  );
  const small = { size: "compact", finish: "natural" };
  const large = { size: "large", finish: "natural" };
  assert.equal(
    (
      await beginPurchase(
        db,
        actors.buyer,
        slug,
        randomUUID(),
        small,
        "browser-price",
      )
    ).error,
    "review",
  );
  const id = await order(slug, actors.buyer, small);
  const initial = await orderDetail(db, actors.buyer, id);
  assert.equal(initial?.quote.payload.specification?.days, 12);
  assert.equal(initial?.quote.payload.quote.total, 286000);
  assert.equal(
    initial?.history.find((entry) => entry.event === "request_channels")?.detail
      .language,
    "hi",
  );
  assert.equal(await actOnOrder(db, actors.buyer, id, pay()), "blocked");
  assert.equal(
    await actOnOrder(db, actors.artisan, id, { type: "callback" }),
    "saved",
  );
  assert.equal(
    await actOnOrder(db, actors.artisan, id, { type: "accept" }),
    "saved",
  );
  assert.equal(await actOnOrder(db, actors.buyer, id, pay()), "saved");
  await db.exec(
    "INSERT INTO karigar.listing_versions VALUES ('fluted-planter',2,270000,'Updated future offer',now())",
  );
  const unchanged = await orderDetail(db, actors.buyer, id);
  assert.deepEqual(unchanged?.quote, initial?.quote);
  await assert.rejects(
    db.query(
      "UPDATE karigar.order_snapshots SET payload='{}' WHERE order_id=$1",
      [id],
    ),
    /immutable/,
  );
  assert.equal(
    await actOnOrder(db, actors.buyer, id, {
      type: "propose",
      selected: large,
    }),
    "saved",
  );
  const change = (await orderDetail(db, actors.buyer, id))?.change;
  assert.ok(change);
  assert.equal(
    await actOnOrder(db, actors.buyer, id, {
      type: "accept-change",
      change: change.id,
    }),
    "blocked",
  );
  assert.equal(
    await actOnOrder(db, actors.artisan, id, {
      type: "offer-change",
      change: change.id,
    }),
    "saved",
  );
  assert.equal((await orderDetail(db, actors.buyer, id))?.quote.revision, 1);
  assert.equal(
    await actOnOrder(db, actors.buyer, id, {
      type: "accept-change",
      change: change.id,
    }),
    "saved",
  );
  assert.equal((await orderDetail(db, actors.buyer, id))?.quote.revision, 2);
  assert.equal(
    (await orderDetail(db, actors.buyer, id))?.quote.payload.quote.total,
    376000,
  );
  assert.equal(await commitSlots(db, actors.coordinator, slug, 1), false);
  assert.equal(await commitSlots(db, actors.artisan, slug, 1), true);
  const claims = await Promise.all([
    order(slug, actors.buyer, small),
    order(slug, actors.reader, small),
  ]);
  const states = (
    await Promise.all(
      claims.map((claim, i) =>
        orderDetail(db, i ? actors.reader : actors.buyer, claim),
      ),
    )
  )
    .map((value) => value?.record.state)
    .sort();
  assert.deepEqual(states, ["invited", "pending"]);
});
