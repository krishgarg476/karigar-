import type { Database, DatabaseTransaction } from "./database.ts";
import {
  charges,
  configuration,
  type OptionRules,
  type PurchaseKind,
  type Quote,
  type Selection,
  type Specification,
} from "../../lib/commerce.ts";
import { recordDemoOperation } from "./adapters.ts";
import { audit, requireDemo } from "./database.ts";
import { digest } from "./identity.ts";

const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;
export type State =
  | "held"
  | "pending"
  | "invited"
  | "rejected"
  | "expired"
  | "released"
  | "paid"
  | "preparing"
  | "packed"
  | "dispatched"
  | "delivered";
export type Snapshot = {
  version: number;
  title: string;
  terms: string;
  quote: Quote;
  specification: Specification | null;
  requestedDate: string | null;
};
type Offer = {
  slug: string;
  piece_slug: string;
  maker_slug: string;
  type: PurchaseKind;
  title: string;
  terms: string;
  version: number;
  price_minor: number;
  received_at: Date | null;
  condition_note: string | null;
  reference: string | null;
  available: boolean | null;
  rules: OptionRules | null;
  rule_version: number | null;
};
export type Order = {
  id: string;
  buyer_id: string;
  listing_slug: string;
  maker_slug: string;
  kind: PurchaseKind;
  state: State;
  until_at: Date | null;
  committed_slot: string | null;
  created_at: Date;
};
type Access = "buyer" | "artisan" | "coordinator" | "admin";
type Change = { id: string; state: string; payload: Snapshot };
type Event = {
  id: string;
  event: string;
  detail: Record<string, string | number>;
  created_at: Date;
};
type ActorId = string;

const nextStage: Partial<Record<State, State>> = {
  paid: "preparing",
  preparing: "packed",
  packed: "dispatched",
  dispatched: "delivered",
};

async function offer(tx: DatabaseTransaction, slug: string) {
  return (
    await tx.query<Offer>(
      `
    SELECT l.*, s.received_at,s.available,c.condition_note,c.reference,o.rules,o.rule_version
    FROM catalogue.listings l
    LEFT JOIN karigar.demo_stock s ON s.listing_slug=l.slug
    LEFT JOIN karigar.custody_receipts c ON c.listing_slug=l.slug
    LEFT JOIN karigar.listing_configuration o ON o.listing_slug=l.slug
    WHERE l.slug=$1 AND l.type <> 'commission' AND l.price_minor IS NOT NULL`,
      [slug],
    )
  ).rows[0];
}

export function reviewedQuote(
  item: Offer,
  selected: Selection,
  requestedDate = "",
): Snapshot | null {
  const specification = item.rules && configuration(item.rules, selected);
  if (item.type === "made_for_you" && !specification) return null;
  if (
    requestedDate &&
    (!/^\d{4}-\d{2}-\d{2}$/.test(requestedDate) ||
      !Number.isFinite(Date.parse(requestedDate)) ||
      new Date(requestedDate).toISOString().slice(0, 10) !== requestedDate ||
      requestedDate < new Date().toISOString().slice(0, 10))
  )
    return null;
  return {
    version: item.version,
    title: item.title,
    terms: item.terms,
    quote: charges(item.type, item.price_minor + (specification?.extra ?? 0)),
    specification,
    requestedDate: requestedDate || null,
  };
}
export const reviewKey = (snapshot: Snapshot) =>
  digest(JSON.stringify(snapshot));

async function role(tx: DatabaseTransaction, id: ActorId) {
  return (
    await tx.query<{ role: Access }>(
      "SELECT role FROM karigar.accounts WHERE id=$1 AND NOT disabled",
      [id],
    )
  ).rows[0]?.role;
}

async function event(
  tx: DatabaseTransaction,
  order: string,
  actor: ActorId | null,
  name: string,
  detail: object = {},
) {
  await tx.query(
    "INSERT INTO karigar.order_events(order_id,actor_id,event,detail) VALUES ($1,$2,$3,$4)",
    [order, actor, name, JSON.stringify(detail)],
  );
  await audit(tx, actor, "commerce." + name, order);
}

async function expire(tx: DatabaseTransaction) {
  await tx.exec(`
    WITH expired AS (
      UPDATE karigar.orders SET state='expired',until_at=NULL WHERE until_at <= now()
      RETURNING id
    ), history AS (
      INSERT INTO karigar.order_events(order_id,event) SELECT id,'expired' FROM expired
    )
    INSERT INTO karigar.audit_events(action,target_id)
      SELECT 'commerce.expired',id::text FROM expired`);
}

export async function purchaseOffer(
  db: Database,
  slug: string,
  buyerId?: ActorId,
) {
  return db.transaction(async (tx) => {
    await expire(tx);
    const item = await offer(tx, slug);
    if (!item) return null;
    const occupied = await tx.query<{ resume_order: string | null }>(
      `SELECT CASE WHEN buyer_id=$2::uuid AND listing_slug=$3 AND kind='store'
        AND state='held' THEN id::text END AS resume_order
      FROM karigar.orders
      WHERE piece_slug=$1 AND kind IN ('store','artisan') AND state NOT IN ('expired','released','rejected')`,
      [item.piece_slug, buyerId ?? null, slug],
    );
    return {
      item,
      resumeOrder: occupied.rows[0]?.resume_order ?? null,
      unavailable: Boolean(
        occupied.rows.length ||
        (item.type === "store" &&
          (!item.available || !item.received_at || !item.reference)),
      ),
    };
  });
}

export async function beginPurchase(
  db: Database,
  id: ActorId,
  slug: string,
  key: string,
  selected: Selection,
  confirmedReview: string,
  requestedDate = "",
): Promise<
  | { order: string; error?: never }
  | { error: "forbidden" | "unavailable" | "review" | "invalid"; order?: never }
> {
  requireDemo();
  if (!uuid.test(key)) return { error: "invalid" } as const;
  return db.transaction(async (tx) => {
    if ((await role(tx, id)) !== "buyer")
      return { error: "forbidden" } as const;
    await expire(tx);
    // Serialize claims of the same physical piece and claims for this design's slots.
    await tx.query(
      `SELECT p.slug FROM karigar.pieces p JOIN karigar.listings l ON l.piece_slug=p.slug
      WHERE l.slug=$1 FOR UPDATE OF p`,
      [slug],
    );
    const previous = (
      await tx.query<Order>(
        "SELECT * FROM karigar.orders WHERE buyer_id=$1 AND request_key=$2",
        [id, key],
      )
    ).rows[0];
    if (previous)
      return previous.listing_slug === slug
        ? { order: previous.id }
        : ({ error: "invalid" } as const);
    const item = await offer(tx, slug);
    if (!item) return { error: "unavailable" } as const;
    const snapshot = reviewedQuote(item, selected, requestedDate);
    if (!snapshot || confirmedReview !== reviewKey(snapshot))
      return { error: "review" } as const;
    if (
      item.type === "store" &&
      (!item.available || !item.received_at || !item.reference)
    )
      return { error: "unavailable" } as const;
    const slot =
      item.type === "made_for_you"
        ? (
            await tx.query<{ id: string }>(
              `
      SELECT s.id FROM karigar.committed_slots s JOIN karigar.makers m ON m.slug=$2 AND m.account_id=s.maker_id
      JOIN karigar.accounts a ON a.id=s.maker_id AND NOT a.disabled
      WHERE s.listing_slug=$1 AND s.rule_version=$3 AND s.expires_at > now() AND s.count > (
        SELECT count(*) FROM karigar.orders WHERE committed_slot=s.id AND state NOT IN ('expired','released','rejected')
      ) ORDER BY s.created_at LIMIT 1`,
              [slug, item.maker_slug, item.rule_version],
            )
          ).rows[0]
        : undefined;
    const state = item.type === "store" ? "held" : slot ? "invited" : "pending";
    const order = (
      await tx.query<{ id: string }>(
        `
      INSERT INTO karigar.orders(listing_slug,piece_slug,maker_slug,buyer_id,kind,state,until_at,committed_slot,request_key)
      VALUES ($1,$2,$3,$4,$5,$6,now()+$7::interval,$8,$9)
      ON CONFLICT DO NOTHING RETURNING id`,
        [
          slug,
          item.piece_slug,
          item.maker_slug,
          id,
          item.type,
          state,
          state === "held" ? "15 minutes" : "24 hours",
          slot?.id ?? null,
          key,
        ],
      )
    ).rows[0]?.id;
    if (!order) return { error: "unavailable" } as const;
    await saveSnapshot(tx, order, 1, snapshot);
    await event(
      tx,
      order,
      id,
      state === "held" ? "reserved" : slot ? "slot_reserved" : "requested",
      state === "held"
        ? { reference: item.reference, condition: item.condition_note }
        : slot
          ? { slot: slot.id }
          : {},
    );
    if (item.type !== "store") {
      const language =
        (
          await tx.query<{ language: string }>(
            "SELECT language FROM karigar.maker_private WHERE maker_slug=$1",
            [item.maker_slug],
          )
        ).rows[0]?.language ?? "en";
      const message = await recordDemoOperation(
        tx,
        "notification",
        order + ":maker",
        { reference: order, scenario: "success" },
      );
      const call = await recordDemoOperation(
        tx,
        "telephone",
        order + ":maker",
        { reference: order, scenario: "success" },
      );
      await event(tx, order, null, "request_channels", {
        language,
        written: message.outcome,
        telephone: call.outcome,
      });
    }
    return { order };
  });
}

async function saveSnapshot(
  tx: DatabaseTransaction,
  order: string,
  version: number,
  payload: Snapshot,
) {
  await tx.query(
    "INSERT INTO karigar.order_snapshots(order_id,revision,payload) VALUES ($1,$2,$3)",
    [order, version, JSON.stringify(payload)],
  );
}

async function snapshot(tx: DatabaseTransaction, order: string) {
  return (
    await tx.query<{ revision: number; payload: Snapshot; accepted_at: Date }>(
      "SELECT revision,payload,accepted_at FROM karigar.order_snapshots WHERE order_id=$1 ORDER BY revision DESC LIMIT 1",
      [order],
    )
  ).rows[0];
}

const scope = `
  (a.role='buyer' AND o.buyer_id=a.id OR
   a.role='artisan' AND m.account_id=a.id OR
   a.role='coordinator' AND EXISTS (SELECT 1 FROM karigar.assignments WHERE maker_slug=o.maker_slug AND coordinator_id=a.id) OR
   a.role='admin')`;
const scopedOrders = `FROM karigar.orders o JOIN karigar.makers m ON m.slug=o.maker_slug
  JOIN karigar.accounts a ON a.id=$1 AND NOT a.disabled WHERE ${scope}`;

async function scopedOrder(
  tx: DatabaseTransaction,
  id: ActorId,
  order: string,
  lock = false,
) {
  return (
    await tx.query<Order & { access: Access }>(
      `SELECT o.*,a.role AS access ${scopedOrders} AND o.id=$2 ${lock ? "FOR UPDATE OF o" : ""}`,
      [id, order],
    )
  ).rows[0];
}

export async function orderList(db: Database, id: ActorId) {
  return db.transaction(async (tx) => {
    await expire(tx);
    return (
      await tx.query<Order & { title: string }>(
        `SELECT o.*,
      (SELECT payload->>'title' FROM karigar.order_snapshots WHERE order_id=o.id AND revision=1) AS title
      ${scopedOrders} ORDER BY o.created_at DESC`,
        [id],
      )
    ).rows;
  });
}

export async function orderDetail(db: Database, id: ActorId, order: string) {
  if (!uuid.test(order)) return null;
  return db.transaction(async (tx) => {
    await expire(tx);
    const record = await scopedOrder(tx, id, order);
    if (!record) return null;
    const quote = await snapshot(tx, order);
    const history = (
      await tx.query<Event>(
        "SELECT id,event,detail,created_at FROM karigar.order_events WHERE order_id=$1 ORDER BY id",
        [order],
      )
    ).rows;
    const change = (
      await tx.query<Change>(
        "SELECT id,state,payload FROM karigar.order_changes WHERE order_id=$1 ORDER BY created_at DESC,id DESC LIMIT 1",
        [order],
      )
    ).rows[0];
    const support = (
      await tx.query<{ id: string; category: string }>(
        "SELECT id,category FROM karigar.order_help WHERE order_id=$1 ORDER BY created_at",
        [order],
      )
    ).rows;
    const payout =
      record.access === "artisan" || record.access === "admin"
        ? (
            await tx.query<{ amount_minor: number; reference: string }>(
              "SELECT amount_minor,reference FROM karigar.order_payouts WHERE order_id=$1",
              [order],
            )
          ).rows[0]
        : undefined;
    const item =
      record.kind === "made_for_you"
        ? await offer(tx, record.listing_slug)
        : null;
    return {
      record,
      quote,
      history,
      change,
      support,
      payout,
      rules: item?.rules,
    };
  });
}

export type OrderCommand =
  | { type: "accept" | "reject" | "callback" | "release" | "withdraw" }
  | { type: "pay"; key: string; failure: boolean; accepts: boolean }
  | { type: "advance"; from: State; failure: boolean }
  | { type: "propose"; selected: Selection }
  | { type: "offer-change" | "reject-change" | "accept-change"; change: string }
  | { type: "help"; category: string; detail: string };

export async function actOnOrder(
  db: Database,
  id: ActorId,
  order: string,
  command: OrderCommand,
): Promise<string> {
  requireDemo();
  if (!uuid.test(order)) return "forbidden";
  return db.transaction(async (tx) => {
    await expire(tx);
    const record = await scopedOrder(tx, id, order, true);
    if (!record) return "forbidden";
    const { state, access, kind } = record;
    const quote = await snapshot(tx, order);
    const buyer = access === "buyer";
    const maker = access === "artisan";
    const operator = kind === "store" ? access === "admin" : maker;
    const set = (to: State, interval: string | null = null) =>
      tx.query(
        "UPDATE karigar.orders SET state=$2,until_at=now()+$3::interval WHERE id=$1",
        [order, to, interval],
      );
    switch (command.type) {
      case "accept":
      case "reject":
      case "callback": {
        if (!maker || state !== "pending" || kind === "store") return "blocked";
        if (command.type === "callback") {
          await event(tx, order, id, "callback_requested");
          return "saved";
        }
        await set(
          command.type === "accept" ? "invited" : "rejected",
          command.type === "accept" ? "24 hours" : null,
        );
        await event(
          tx,
          order,
          id,
          command.type === "accept" ? "maker_confirmed" : "maker_declined",
        );
        await recordDemoOperation(tx, "notification", order + ":buyer", {
          reference: order,
          scenario: "success",
        });
        return "saved";
      }
      case "release":
        if (!buyer || !["held", "pending", "invited"].includes(state))
          return "blocked";
        await set("released");
        await event(tx, order, id, "released");
        return "saved";
      case "pay": {
        if (!buyer || !command.accepts || !uuid.test(command.key))
          return "blocked";
        const key = order + ":" + command.key;
        const previous = (
          await tx.query<{ result: { outcome: string } }>(
            "SELECT result FROM karigar.demo_operations WHERE request_key=$1 AND operation='payment'",
            [key],
          )
        ).rows[0];
        if (previous)
          return previous.result.outcome === "declined" ? "declined" : "saved";
        if (state !== "held" && state !== "invited") return "blocked";
        const result = await recordDemoOperation(tx, "payment", key, {
          reference: order,
          scenario: command.failure ? "failure" : "success",
          amountMinor: quote.payload.quote.total,
        });
        if (result.outcome === "declined") {
          if (kind === "store") await set("released");
          await event(tx, order, id, "payment_declined");
          return "declined";
        }
        await set("paid");
        if (kind === "store")
          await tx.query(
            "UPDATE karigar.demo_stock SET available=false WHERE listing_slug=$1",
            [record.listing_slug],
          );
        await event(tx, order, id, "paid", {
          reference: key,
          total: quote.payload.quote.total,
          revision: quote.revision,
        });
        return "saved";
      }
      case "advance": {
        if (!operator || state !== command.from || !nextStage[state])
          return "blocked";
        if (
          (
            await tx.query(
              "SELECT 1 FROM karigar.order_changes WHERE order_id=$1 AND state IN ('pending','offered')",
              [order],
            )
          ).rows.length
        )
          return "change-open";
        const next = nextStage[state];
        const operation =
          next === "dispatched" || next === "delivered"
            ? "shipping"
            : "fulfilment";
        const reference = order + ":" + next;
        const result = await recordDemoOperation(
          tx,
          operation,
          reference + (command.failure ? ":failure" : ""),
          { reference, scenario: command.failure ? "failure" : "success" },
        );
        if (command.failure) {
          await event(tx, order, id, "fulfilment_failed", { checkpoint: next });
          return "operation-failed";
        }
        await set(next);
        await event(tx, order, id, next, {
          reference,
          outcome: result.outcome,
        });
        if (next === "delivered") {
          const amount = quote.payload.quote.artwork;
          await recordDemoOperation(tx, "payout", order, {
            reference: order,
            scenario: "success",
            amountMinor: amount,
          });
          await tx.query(
            "INSERT INTO karigar.order_payouts(order_id,amount_minor,reference) VALUES ($1,$2,$3)",
            [order, amount, "DEMO-PAYOUT-" + order],
          );
        }
        return "saved";
      }
      case "propose": {
        if (!buyer || kind !== "made_for_you" || state !== "paid")
          return "blocked";
        const item = await offer(tx, record.listing_slug);
        const revised = item && reviewedQuote(item, command.selected);
        if (
          !revised ||
          JSON.stringify(revised.specification?.selected) ===
            JSON.stringify(quote.payload.specification?.selected)
        )
          return "invalid";
        revised.requestedDate = quote.payload.requestedDate;
        const change = (
          await tx.query<{ id: string }>(
            `INSERT INTO karigar.order_changes(order_id,payload) VALUES ($1,$2)
          ON CONFLICT DO NOTHING RETURNING id`,
            [order, JSON.stringify(revised)],
          )
        ).rows[0];
        if (!change) return "change-open";
        await event(tx, order, id, "change_requested");
        return "saved";
      }
      case "offer-change":
      case "reject-change":
      case "accept-change":
      case "withdraw": {
        if (kind !== "made_for_you" || state !== "paid") return "blocked";
        const change = (
          await tx.query<Change>(
            "SELECT id,state,payload FROM karigar.order_changes WHERE order_id=$1 AND state IN ('pending','offered')",
            [order],
          )
        ).rows[0];
        if (!change || ("change" in command && command.change !== change.id))
          return "blocked";
        if (command.type === "withdraw" && buyer) {
          await tx.query(
            "UPDATE karigar.order_changes SET state='withdrawn' WHERE id=$1",
            [change.id],
          );
          await event(tx, order, id, "change_withdrawn");
          return "saved";
        }
        if (
          maker &&
          change.state === "pending" &&
          (command.type === "offer-change" || command.type === "reject-change")
        ) {
          await tx.query(
            "UPDATE karigar.order_changes SET state=$2 WHERE id=$1",
            [
              change.id,
              command.type === "offer-change" ? "offered" : "rejected",
            ],
          );
          await event(
            tx,
            order,
            id,
            command.type === "offer-change"
              ? "change_maker_approved"
              : "change_declined",
          );
          return "saved";
        }
        if (
          buyer &&
          command.type === "accept-change" &&
          change.state === "offered"
        ) {
          const adjustment =
            change.payload.quote.total - quote.payload.quote.total;
          if (adjustment)
            await recordDemoOperation(tx, "payment", change.id, {
              reference: order,
              scenario: "success",
              amountMinor: adjustment,
            });
          await saveSnapshot(tx, order, quote.revision + 1, change.payload);
          await tx.query(
            "UPDATE karigar.order_changes SET state='accepted' WHERE id=$1",
            [change.id],
          );
          await event(tx, order, id, "change_accepted", {
            adjustment,
            revision: quote.revision + 1,
          });
          return "saved";
        }
        return "blocked";
      }
      case "help":
        if (
          !buyer ||
          !["paid", "preparing", "packed", "dispatched", "delivered"].includes(
            state,
          ) ||
          !["damage", "wrong-item", "non-delivery", "scope", "other"].includes(
            command.category,
          ) ||
          !command.detail ||
          command.detail.length > 1200
        )
          return "invalid";
        await tx.query(
          "INSERT INTO karigar.order_help(order_id,category,detail) VALUES ($1,$2,$3)",
          [order, command.category, command.detail],
        );
        await audit(tx, id, "commerce.help", order);
        return "saved";
    }
  });
}

export async function commitSlots(
  db: Database,
  id: ActorId,
  slug: string,
  count: number,
) {
  if (!Number.isInteger(count) || count < 1 || count > 5) return false;
  return db.transaction(async (tx) => {
    const result = await tx.query<{ id: string }>(
      `INSERT INTO karigar.committed_slots(listing_slug,maker_id,count,rule_version)
      SELECT o.listing_slug,a.id,$3,o.rule_version FROM karigar.listing_configuration o JOIN karigar.listings l ON l.slug=o.listing_slug
      JOIN karigar.makers m ON m.slug=l.maker_slug JOIN karigar.accounts a ON a.id=m.account_id
      WHERE a.id=$1 AND a.role='artisan' AND NOT a.disabled AND l.published AND l.type='made_for_you'
        AND o.listing_slug=$2 RETURNING id`,
      [id, slug, count],
    );
    if (!result.rows[0]) return false;
    await audit(tx, id, "commerce.slots_committed", result.rows[0].id);
    return true;
  });
}

export async function makerCommitments(db: Database, id: ActorId) {
  return (
    await db.query<{ slug: string; title: string; remaining: number }>(
      `
    SELECT l.slug,p.title,coalesce((
      SELECT sum(s.count-(SELECT count(*) FROM karigar.orders WHERE committed_slot=s.id AND state NOT IN ('expired','released','rejected')))
      FROM karigar.committed_slots s WHERE s.maker_id=$1 AND s.listing_slug=l.slug AND s.rule_version=o.rule_version AND s.expires_at > now()
    ),0)::int AS remaining
    FROM karigar.listing_configuration o JOIN karigar.listings l ON l.slug=o.listing_slug
    JOIN karigar.pieces p ON p.slug=l.piece_slug JOIN karigar.makers m ON m.slug=l.maker_slug
    JOIN karigar.accounts a ON a.id=m.account_id AND NOT a.disabled AND a.role='artisan' WHERE a.id=$1`,
      [id],
    )
  ).rows;
}
