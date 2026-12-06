import type { PGlite } from "@electric-sql/pglite";
import { audit } from "./database.ts";
import {
  activeRole,
  calendarDate,
  fieldEvent,
  useful,
  uuid,
} from "./operations.ts";
import { channels } from "./maker-operations.ts";

export async function accountSettings(db: PGlite, id: string) {
  return (
    await db.query<{
      email: string;
      display_name: string;
      mobile: string | null;
      locale: "en" | "hi";
      maker_slug: string | null;
      phone: string | null;
      language: string | null;
      channel: string | null;
    }>(
      `
    SELECT a.email,a.display_name,a.mobile,a.locale,m.slug AS maker_slug,p.phone,p.language,p.channel
    FROM karigar.accounts a LEFT JOIN karigar.makers m ON m.account_id=a.id
    LEFT JOIN karigar.maker_private p ON p.maker_slug=m.slug WHERE a.id=$1 AND NOT a.disabled`,
      [id],
    )
  ).rows[0];
}

export async function updateSettings(
  db: PGlite,
  id: string,
  input: {
    name: string;
    mobile: string;
    locale: string;
    channel: string;
    language: string;
    phone: string;
  },
) {
  if (
    !useful(input.name, 100) ||
    input.mobile.length > 32 ||
    input.phone.length > 32 ||
    !["en", "hi"].includes(input.locale)
  )
    return false;
  return db.transaction(async (tx) => {
    const role = await activeRole(tx, id);
    if (!role) return false;
    if (
      role === "artisan" &&
      (!channels.some((v) => v === input.channel) ||
        !["en", "hi"].includes(input.language))
    )
      return false;
    await tx.query(
      "UPDATE karigar.accounts SET display_name=$2,mobile=$3,locale=$4 WHERE id=$1",
      [id, input.name, input.mobile || null, input.locale],
    );
    if (role === "artisan")
      await tx.query(
        `
      INSERT INTO karigar.maker_private(maker_slug,phone,language,channel)
      SELECT slug,$2,$3,$4 FROM karigar.makers WHERE account_id=$1
      ON CONFLICT(maker_slug) DO UPDATE SET phone=excluded.phone,language=excluded.language,channel=excluded.channel`,
        [id, input.phone || null, input.language, input.channel],
      );
    await audit(tx, id, "account.preferences-updated", id);
    return true;
  });
}

export async function notificationInbox(db: PGlite, actor: string) {
  return (
    await db.query<{
      id: string;
      kind: string;
      entity: string;
      target: string;
      read_at: Date | null;
      created_at: Date;
    }>(
      `
    SELECT n.id,n.kind,n.entity,n.target,n.read_at,n.created_at FROM karigar.notifications n
    JOIN karigar.accounts a ON a.id=n.recipient AND NOT a.disabled WHERE n.recipient=$1 ORDER BY n.id DESC LIMIT 80`,
      [actor],
    )
  ).rows;
}

export async function readNotifications(db: PGlite, actor: string) {
  await db.query(
    "UPDATE karigar.notifications SET read_at=now() WHERE recipient=$1 AND read_at IS NULL AND EXISTS(SELECT 1 FROM karigar.accounts WHERE id=$1 AND NOT disabled)",
    [actor],
  );
}

export async function savedRecords(db: PGlite, actor: string) {
  return (
    await db.query<{ slug: string; title: string; kind: "Story" | "Artwork" }>(
      `
    SELECT p.slug,p.title,'Story' AS kind FROM catalogue.stories p JOIN karigar.story_signals s ON s.story_slug=p.slug
    WHERE s.buyer_id=$1 AND s.kind='save' AND EXISTS(SELECT 1 FROM karigar.accounts WHERE id=$1 AND role='buyer' AND NOT disabled)
    UNION ALL
    SELECT p.slug,p.title,'Artwork' AS kind FROM catalogue.listings p JOIN karigar.saved_artwork s ON s.listing_slug=p.slug
    WHERE s.buyer_id=$1 AND EXISTS(SELECT 1 FROM karigar.accounts WHERE id=$1 AND role='buyer' AND NOT disabled)
    ORDER BY title`,
      [actor],
    )
  ).rows;
}

export async function contributions(db: PGlite, actor: string) {
  return (
    await db.query<{
      slug: string;
      title: string;
      published: boolean;
      created_at: Date;
    }>(
      `
    SELECT s.slug,s.title,s.published,s.created_at FROM karigar.stories s JOIN karigar.contributions c ON c.story_slug=s.slug
    JOIN karigar.accounts a ON a.id=c.contributor_id AND a.role='buyer' AND NOT a.disabled
    WHERE c.contributor_id=$1 ORDER BY s.created_at DESC`,
      [actor],
    )
  ).rows;
}

const orderParticipants = `FROM karigar.orders o JOIN karigar.makers m ON m.slug=o.maker_slug
    JOIN karigar.accounts a ON a.id=$1 AND NOT a.disabled WHERE o.id=$2 AND
    (a.role='buyer' AND o.buyer_id=a.id OR a.role='artisan' AND m.account_id=a.id OR a.role='admin')`;

export async function orderConversation(
  db: PGlite,
  actor: string,
  order: string,
) {
  if (!uuid.test(order)) return null;
  return db.transaction(async (tx) => {
    const record = (
      await tx.query<{ id: string; role: string; title: string }>(
        `SELECT o.id,a.role,
      (SELECT payload->>'title' FROM karigar.order_snapshots s WHERE s.order_id=o.id AND revision=1) AS title ${orderParticipants}`,
        [actor, order],
      )
    ).rows[0];
    if (!record) return null;
    const messages = (
      await tx.query<{
        id: string;
        author: string;
        body: string;
        created_at: Date;
      }>(
        `
      SELECT p.id,a.display_name AS author,p.body,p.created_at FROM karigar.order_messages p
      JOIN karigar.accounts a ON a.id=p.actor_id WHERE p.order_id=$1 ORDER BY p.id`,
        [order],
      )
    ).rows;
    return { record, messages };
  });
}

export async function sendOrderMessage(
  db: PGlite,
  actor: string,
  order: string,
  body: string,
) {
  if (!uuid.test(order) || !useful(body)) return false;
  return db.transaction(async (tx) => {
    const access = (
      await tx.query<{ role: string }>(`SELECT a.role ${orderParticipants}`, [
        actor,
        order,
      ])
    ).rows[0];
    if (!access || !["buyer", "artisan"].includes(access.role)) return false;
    await tx.query(
      "INSERT INTO karigar.order_messages(order_id,actor_id,body) VALUES ($1,$2,$3)",
      [order, actor, body],
    );
    await audit(tx, actor, "order.message", order);
    return true;
  });
}

export async function financeOverview(db: PGlite, actor: string) {
  return db.transaction(async (tx) => {
    const role = await activeRole(tx, actor);
    if (role !== "admin" && role !== "artisan")
      return { payouts: [], transactions: [], materials: [] };
    const payouts = (
      await tx.query<{
        order_id: string;
        reference: string;
        amount_minor: number;
        created_at: Date;
        title: string;
        maker: string;
      }>(
        `
      SELECT p.order_id,p.reference,p.amount_minor,p.created_at,m.name AS maker,
        (SELECT payload->>'title' FROM karigar.order_snapshots s WHERE s.order_id=o.id AND revision=1) AS title
      FROM karigar.order_payouts p JOIN karigar.orders o ON o.id=p.order_id JOIN karigar.makers m ON m.slug=o.maker_slug
      WHERE $2 OR m.account_id=$1 ORDER BY p.created_at DESC`,
        [actor, role === "admin"],
      )
    ).rows;
    const materials = (
      await tx.query<{
        id: string;
        title: string;
        advance: number;
        maker: string;
      }>(
        `
      SELECT c.id,c.brief->>'object' AS title,(p.terms->>'materialsAdvance')::int AS advance,m.name AS maker
      FROM karigar.commissions c JOIN karigar.commission_proposals p ON p.project_id=c.id AND p.version=c.paid_version
      JOIN karigar.makers m ON m.slug=c.maker_slug WHERE ($2 OR m.account_id=$1)
      AND EXISTS(SELECT 1 FROM karigar.demo_operations d WHERE d.operation='payout' AND d.result->>'reference'=c.id::text)`,
        [actor, role === "admin"],
      )
    ).rows;
    const transactions =
      role === "admin"
        ? (
            await tx.query<{
              operation: string;
              reference: string;
              outcome: string;
              created_at: Date;
            }>(`
      SELECT operation,result->>'reference' AS reference,result->>'outcome' AS outcome,created_at FROM karigar.demo_operations
      WHERE operation IN ('payment','payout') ORDER BY created_at DESC LIMIT 80`)
          ).rows
        : [];
    return { payouts, transactions, materials };
  });
}

export async function staffDirectory(db: PGlite, actor: string) {
  return (
    await db.query<{
      id: string;
      name: string;
      email: string;
      role: string;
      maker_count: number;
      makers: { slug: string; name: string }[];
      open_tasks: number;
      disabled: boolean;
    }>(
      `
    SELECT a.id,a.display_name AS name,a.email,a.role,a.disabled,
      (SELECT count(*)::int FROM karigar.assignments WHERE coordinator_id=a.id) AS maker_count,
      coalesce((SELECT jsonb_agg(jsonb_build_object('slug',m.slug,'name',m.name) ORDER BY m.name)
        FROM karigar.assignments x JOIN karigar.makers m ON m.slug=x.maker_slug WHERE x.coordinator_id=a.id),'[]') AS makers,
      (SELECT count(*)::int FROM karigar.field_tasks WHERE coordinator_id=a.id AND state<>'completed') AS open_tasks
    FROM karigar.accounts a WHERE a.role IN ('buyer','coordinator','admin')
    AND EXISTS(SELECT 1 FROM karigar.accounts WHERE id=$1 AND role='admin' AND NOT disabled) ORDER BY a.display_name`,
      [actor],
    )
  ).rows;
}

export async function operationalTrend(db: PGlite, actor: string) {
  return (
    await db.query<{
      day: string;
      orders: number;
      commissions: number;
      cases: number;
      field_tasks: number;
    }>(
      `
    WITH days AS (
      SELECT ((now() AT TIME ZONE 'Asia/Kolkata')::date-i) AS day FROM generate_series(0,6) i
    ), events AS (
      SELECT created_at,'order' AS kind FROM karigar.orders UNION ALL
      SELECT sent_at,'commission' FROM karigar.commissions WHERE sent_at IS NOT NULL UNION ALL
      SELECT created_at,'case' FROM karigar.support_cases UNION ALL
      SELECT created_at,'task' FROM karigar.field_tasks
    )
    SELECT d.day::text AS day,
      count(*) FILTER (WHERE e.kind='order')::int AS orders,
      count(*) FILTER (WHERE e.kind='commission')::int AS commissions,
      count(*) FILTER (WHERE e.kind='case')::int AS cases,
      count(*) FILTER (WHERE e.kind='task')::int AS field_tasks
    FROM days d LEFT JOIN events e ON (e.created_at AT TIME ZONE 'Asia/Kolkata')::date=d.day
    WHERE EXISTS(SELECT 1 FROM karigar.accounts WHERE id=$1 AND role='admin' AND NOT disabled)
    GROUP BY d.day ORDER BY d.day DESC`,
      [actor],
    )
  ).rows;
}

export async function unreadCount(db: PGlite, actor: string) {
  return (
    await db.query<{ count: number }>(
      `
    SELECT count(*)::int AS count FROM karigar.notifications n JOIN karigar.accounts a ON a.id=n.recipient AND NOT a.disabled
    WHERE n.recipient=$1 AND n.read_at IS NULL`,
      [actor],
    )
  ).rows[0].count;
}

export async function visitQueue(db: PGlite, actor: string) {
  return (
    await db.query<{
      id: string;
      task_id: string;
      planned_on: Date;
      purpose: string;
      state: string;
      outcome: string | null;
      maker: string;
    }>(
      `
    SELECT v.*,m.name AS maker FROM karigar.field_visits v JOIN karigar.field_tasks t ON t.id=v.task_id
    JOIN karigar.makers m ON m.slug=t.maker_slug JOIN karigar.accounts a ON a.id=$1 AND NOT disabled
    WHERE a.role='admin' OR a.role='coordinator' AND t.coordinator_id=a.id AND EXISTS(
      SELECT 1 FROM karigar.assignments x WHERE x.coordinator_id=a.id AND x.maker_slug=t.maker_slug)
    ORDER BY (v.state<>'planned'),v.planned_on`,
      [actor],
    )
  ).rows;
}

export async function fieldActivity(db: PGlite, actor: string) {
  return (
    await db.query<{
      id: string;
      task_id: string | null;
      maker_slug: string;
      maker: string;
      kind: string;
      note: string;
      created_at: Date;
    }>(
      `
    SELECT e.id,e.task_id,e.maker_slug,m.name AS maker,e.kind,e.note,e.created_at FROM karigar.field_events e
    JOIN karigar.makers m ON m.slug=e.maker_slug JOIN karigar.accounts a ON a.id=$1 AND NOT disabled
    WHERE a.role='admin' OR a.role='coordinator' AND EXISTS (
       SELECT 1 FROM karigar.assignments x WHERE x.coordinator_id=a.id AND x.maker_slug=e.maker_slug
    ) ORDER BY e.id DESC LIMIT 100`,
      [actor],
    )
  ).rows;
}

export async function outreach(db: PGlite, actor: string) {
  return (
    await db.query<{
      slug: string;
      title: string;
      maker_slug: string | null;
      maker: string | null;
      region: string | null;
      private_contact: boolean;
      buy_interest: number;
      reason: string | null;
      stage: string | null;
    }>(
      `
    SELECT s.slug,s.title,m.slug AS maker_slug,m.name AS maker,r.name AS region,c.private_contact_lead IS NOT NULL AS private_contact,
      (SELECT count(*)::int FROM karigar.story_signals z WHERE z.story_slug=s.slug AND z.kind='buy_interest') AS buy_interest,
      reviewed.reason,d.stage
    FROM karigar.contributions c JOIN karigar.stories s ON s.slug=c.story_slug
    LEFT JOIN karigar.outreach_matches reviewed ON reviewed.story_slug=s.slug
    LEFT JOIN karigar.makers m ON m.slug=coalesce(reviewed.maker_slug,s.maker_slug)
    LEFT JOIN karigar.regions r ON r.slug=coalesce(m.region_slug,s.region_slug)
    LEFT JOIN karigar.maker_onboarding d ON d.maker_slug=m.slug
    JOIN karigar.accounts a ON a.id=$1 AND NOT disabled WHERE a.role='admin' OR a.role='coordinator' AND EXISTS(
      SELECT 1 FROM karigar.assignments x WHERE x.maker_slug=m.slug AND x.coordinator_id=a.id)
    ORDER BY (m.slug IS NULL),c.private_contact_lead IS NULL,buy_interest DESC,s.created_at,s.slug`,
      [actor],
    )
  ).rows;
}

export async function createCandidate(
  db: PGlite,
  actor: string,
  input: {
    story: string;
    name: string;
    region: string;
    craft: string;
    reason: string;
  },
) {
  if (!useful(input.name, 100) || !useful(input.reason)) return null;
  return db.transaction(async (tx) => {
    if ((await activeRole(tx, actor)) !== "admin") return null;
    const source = (
      await tx.query(
        "SELECT 1 FROM karigar.contributions WHERE story_slug=$1 FOR UPDATE",
        [input.story],
      )
    ).rows[0];
    if (
      !source ||
      !(
        await tx.query(
          "SELECT 1 FROM karigar.regions r CROSS JOIN karigar.crafts c WHERE r.slug=$1 AND c.slug=$2",
          [input.region, input.craft],
        )
      ).rows.length
    )
      return null;
    const exists = (
      await tx.query(
        `
      SELECT 1 FROM karigar.outreach_matches WHERE story_slug=$1 UNION ALL SELECT 1 FROM karigar.stories WHERE slug=$1 AND maker_slug IS NOT NULL`,
        [input.story],
      )
    ).rows.length;
    if (exists) return null;
    const maker = (
      await tx.query<{ slug: string }>(
        `INSERT INTO karigar.makers(slug,region_slug,name,biography,featured)
      VALUES ('candidate-'||gen_random_uuid()::text,$1,$2,'Profile pending maker review',false) RETURNING slug`,
        [input.region, input.name],
      )
    ).rows[0].slug;
    await tx.query(
      "INSERT INTO karigar.maker_crafts(maker_slug,craft_slug) VALUES ($1,$2)",
      [maker, input.craft],
    );
    await tx.query(
      "INSERT INTO karigar.outreach_matches(story_slug,maker_slug,reason,actor_id) VALUES ($1,$2,$3,$4)",
      [input.story, maker, input.reason, actor],
    );
    await fieldEvent(
      tx,
      actor,
      maker,
      null,
      "New outreach candidate",
      input.reason,
    );
    return maker;
  });
}

export async function queueNote(db: PGlite, actor: string, note?: string) {
  return db.transaction(async (tx) => {
    if ((await activeRole(tx, actor)) !== "admin") return null;
    if (note !== undefined) {
      if (note.length > 400) return null;
      await tx.query(
        "UPDATE karigar.operational_settings SET queue_note=$1,changed_by=$2",
        [note, actor],
      );
      await audit(tx, actor, "workspace.queue-settings", "central");
    }
    return (
      await tx.query<{ queue_note: string }>(
        "SELECT queue_note FROM karigar.operational_settings WHERE singleton",
      )
    ).rows[0].queue_note;
  });
}

export function overdue(date: Date | string | null, status: string) {
  const today = new Date().toISOString().slice(0, 10);
  const day = (typeof date === "string" ? date : date?.toISOString())?.slice(
    0,
    10,
  );
  return Boolean(
    day &&
    calendarDate(day) &&
    day < today &&
    !["resolved", "completed"].includes(status),
  );
}
