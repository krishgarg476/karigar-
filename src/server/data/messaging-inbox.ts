import type { PGlite } from "@electric-sql/pglite";
import { uuid } from "./operations.ts";

export type ConversationSummary = {
  id: string;
  kind: "order" | "commission";
  title: string;
  maker: string;
  counterpart: string;
  state: string;
  art: string | null;
  last_at: Date;
  unread: number;
};

export async function messagingInbox(db: PGlite, actor: string) {
  if (!uuid.test(actor)) return [];
  return (
    await db.query<ConversationSummary>(
      `
    SELECT 'order' AS kind,o.id,s.payload->>'title' AS title,m.name AS maker,
      CASE WHEN a.role='buyer' THEN m.name ELSE b.display_name END AS counterpart,o.state,
      (SELECT asset_path FROM catalogue.media WHERE piece_slug=o.piece_slug AND asset_path IS NOT NULL ORDER BY slug LIMIT 1) AS art,
      COALESCE((SELECT max(created_at) FROM karigar.order_messages WHERE order_id=o.id),o.created_at) AS last_at,
      (SELECT count(*)::int FROM karigar.order_messages p WHERE p.order_id=o.id AND p.actor_id<>a.id AND p.id>coalesce(r.last_message_id,0)) AS unread
    FROM karigar.orders o JOIN karigar.makers m ON m.slug=o.maker_slug
      JOIN karigar.accounts b ON b.id=o.buyer_id JOIN karigar.accounts a ON a.id=$1 AND NOT a.disabled
      JOIN karigar.order_snapshots s ON s.order_id=o.id AND s.revision=1
      LEFT JOIN karigar.order_thread_read r ON r.order_id=o.id AND r.account_id=a.id
    WHERE (a.role='buyer' AND o.buyer_id=a.id OR a.role='artisan' AND m.account_id=a.id)
    UNION ALL
    SELECT 'commission',p.id,p.brief->>'object',m.name,
      CASE WHEN a.role='buyer' THEN m.name ELSE b.display_name END,p.status,
      (SELECT asset_path FROM catalogue.media WHERE piece_slug=l.piece_slug AND asset_path IS NOT NULL ORDER BY slug LIMIT 1),
      COALESCE((SELECT max(created_at) FROM karigar.commission_messages WHERE project_id=p.id),p.created_at),
      (SELECT count(*)::int FROM karigar.commission_messages v WHERE v.project_id=p.id AND v.actor_id<>a.id
        AND (r.read_at IS NULL OR v.created_at>r.read_at))
    FROM karigar.commissions p JOIN karigar.makers m ON m.slug=p.maker_slug
      JOIN karigar.listings l ON l.slug=p.listing_slug
      JOIN karigar.accounts b ON b.id=p.buyer_id JOIN karigar.accounts a ON a.id=$1 AND NOT a.disabled
      LEFT JOIN karigar.commission_thread_read r ON r.project_id=p.id AND r.account_id=a.id
    WHERE (a.role='buyer' AND p.buyer_id=a.id OR a.role='artisan' AND m.account_id=a.id AND p.status<>'draft')
    ORDER BY last_at DESC,id LIMIT 200`,
      [actor],
    )
  ).rows;
}

export async function commissionMessageCursor(
  db: PGlite,
  actor: string,
  id: string,
  seen?: string,
) {
  if (!uuid.test(actor) || !uuid.test(id) || (seen && !uuid.test(seen)))
    return null;
  return db.transaction(async (tx) => {
    const allowed = (
      await tx.query(
        `
      SELECT 1 FROM karigar.commissions p JOIN karigar.makers m ON m.slug=p.maker_slug
      JOIN karigar.accounts a ON a.id=$1 AND NOT a.disabled
      WHERE p.id=$2 AND (a.role='buyer' AND p.buyer_id=a.id OR a.role='artisan' AND m.account_id=a.id AND p.status<>'draft')`,
        [actor, id],
      )
    ).rows.length;
    if (!allowed) return null;
    if (seen)
      await tx.query(
        `INSERT INTO karigar.commission_thread_read(project_id,account_id,read_at)
      SELECT project_id,$1,created_at FROM karigar.commission_messages WHERE project_id=$2 AND id=$3
      ON CONFLICT(project_id,account_id) DO UPDATE SET read_at=GREATEST(commission_thread_read.read_at,excluded.read_at)`,
        [actor, id, seen],
      );
    const {
      rows: [cursor],
    } = await tx.query<{ latest: string | null; event: string | null }>(
      `
      SELECT (SELECT id FROM karigar.commission_messages WHERE project_id=$1 ORDER BY created_at DESC,id DESC LIMIT 1) AS latest,
        (SELECT max(id)::text FROM karigar.commission_events WHERE project_id=$1) AS event`,
      [id],
    );
    return cursor;
  });
}
