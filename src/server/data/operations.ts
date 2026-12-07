import type { Database, DatabaseTransaction } from "./database.ts";
import { audit } from "./database.ts";
import type { Role } from "./identity.ts";

export const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;
export const slug = /^[a-z0-9][a-z0-9-]{0,79}$/;
export const useful = (value: string, max = 1200) =>
  Boolean(value.trim()) && value.length <= max;
export const calendarDate = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value)) &&
  new Date(value).toISOString().slice(0, 10) === value;

export async function activeRole(tx: DatabaseTransaction, id: string) {
  if (!uuid.test(id)) return undefined;
  return (
    await tx.query<{ role: Role }>(
      "SELECT role FROM karigar.accounts WHERE id=$1 AND NOT disabled",
      [id],
    )
  ).rows[0]?.role;
}

export async function makerAccess(
  tx: DatabaseTransaction,
  id: string,
  maker: string,
) {
  if (!uuid.test(id)) return undefined;
  return (
    await tx.query<{ role: Role }>(
      `
    SELECT a.role FROM karigar.accounts a JOIN karigar.makers m ON m.slug=$2
    WHERE a.id=$1 AND NOT a.disabled AND (a.role='admin' OR
      a.role='artisan' AND m.account_id=a.id OR
      a.role='coordinator' AND EXISTS (SELECT 1 FROM karigar.assignments x WHERE x.coordinator_id=a.id AND x.maker_slug=m.slug))`,
      [id, maker],
    )
  ).rows[0]?.role;
}

export async function notify(
  tx: DatabaseTransaction,
  recipient: string,
  kind: string,
  entity: "order" | "commission" | "case" | "task" | "maker",
  target: string,
) {
  await tx.query(
    "INSERT INTO karigar.notifications(recipient,kind,entity,target) SELECT id,$2,$3,$4 FROM karigar.accounts WHERE id=$1 AND NOT disabled",
    [recipient, kind, entity, target],
  );
}

export async function adminNotice(
  tx: DatabaseTransaction,
  actor: string,
  kind: string,
  entity: "case" | "task" | "maker",
  target: string,
) {
  await tx.query(
    "INSERT INTO karigar.notifications(recipient,kind,entity,target) SELECT id,$2,$3,$4 FROM karigar.accounts WHERE role='admin' AND NOT disabled AND id<>$1",
    [actor, kind, entity, target],
  );
}

export type SupportCase = {
  id: string;
  opened_by: string;
  maker_slug: string | null;
  order_id: string | null;
  project_id: string | null;
  owner_id: string | null;
  owner: string | null;
  category: string;
  reason: string;
  priority: string;
  status: string;
  next_action: string;
  due_at: Date | null;
  resolution: string | null;
  created_at: Date;
  access: Role;
};
export const caseCategories = [
  "damage",
  "wrong-item",
  "non-delivery",
  "scope",
  "translation",
  "payment",
  "other",
] as const;
export const priorities = ["low", "normal", "high", "urgent"] as const;
export const caseStates = [
  "open",
  "in-progress",
  "waiting",
  "resolved",
] as const;

const caseScope = `
  FROM karigar.support_cases c
  JOIN karigar.accounts a ON a.id=$1 AND NOT a.disabled
  LEFT JOIN karigar.accounts owner ON owner.id=c.owner_id
  WHERE (a.role='admin' OR a.role='coordinator' AND EXISTS(
    SELECT 1 FROM karigar.assignments x WHERE x.maker_slug=c.maker_slug AND x.coordinator_id=a.id
      AND EXISTS (SELECT 1 FROM karigar.field_tasks f WHERE f.case_id=c.id AND f.coordinator_id=a.id)
  ) OR a.role IN ('buyer','artisan') AND (c.opened_by=a.id OR
    a.role='artisan' AND EXISTS(SELECT 1 FROM karigar.makers m WHERE m.slug=c.maker_slug AND m.account_id=a.id) OR
    a.role='buyer' AND (EXISTS(SELECT 1 FROM karigar.orders o WHERE o.id=c.order_id AND o.buyer_id=a.id)
      OR EXISTS(SELECT 1 FROM karigar.commissions p WHERE p.id=c.project_id AND p.buyer_id=a.id))
  ))`;

async function scopedCase(
  tx: DatabaseTransaction,
  actor: string,
  id: string,
  lock = false,
) {
  return (
    await tx.query<SupportCase>(
      `SELECT c.*,a.role AS access,owner.display_name AS owner ${caseScope} AND c.id=$2 ${lock ? "FOR UPDATE OF c" : ""}`,
      [actor, id],
    )
  ).rows[0];
}

export async function supportQueue(db: Database, actor: string) {
  if (!uuid.test(actor)) return [];
  return (
    await db.query<SupportCase>(
      `SELECT c.*,a.role AS access,owner.display_name AS owner ${caseScope}
    ORDER BY (c.status='resolved'),array_position(ARRAY['urgent','high','normal','low'],c.priority),c.due_at,c.created_at DESC`,
      [actor],
    )
  ).rows;
}

export async function caseDetail(db: Database, actor: string, id: string) {
  if (!uuid.test(id) || !uuid.test(actor)) return null;
  return db.transaction(async (tx) => {
    const item = await scopedCase(tx, actor, id);
    if (!item) return null;
    const internal = item.access === "admin" || item.access === "coordinator";
    const events = (
      await tx.query<{
        id: string;
        action: string;
        note: string;
        internal: boolean;
        created_at: Date;
      }>(
        `
      SELECT id,action,note,internal,created_at FROM karigar.support_events WHERE case_id=$1 AND ($2 OR NOT internal) ORDER BY id`,
        [id, internal],
      )
    ).rows;
    const evidence = (
      await tx.query<{ id: string; caption: string; internal: boolean }>(
        `
      SELECT id,caption,internal FROM karigar.support_evidence WHERE case_id=$1 AND ($2 OR NOT internal) ORDER BY created_at`,
        [id, internal],
      )
    ).rows;
    return { item, events, evidence };
  });
}

export async function evidenceMedia(
  db: Database,
  actor: string,
  id: string,
  asset: string,
) {
  if (!uuid.test(id) || !uuid.test(actor) || !uuid.test(asset)) return null;
  return db.transaction(async (tx) => {
    const item = await scopedCase(tx, actor, id);
    if (!item) return null;
    return (
      (
        await tx.query<{ mime: string; content: Uint8Array }>(
          `
      SELECT mime,content FROM karigar.support_evidence WHERE id=$1 AND case_id=$2 AND ($3 OR NOT internal)`,
          [asset, id, item.access === "admin" || item.access === "coordinator"],
        )
      ).rows[0] ?? null
    );
  });
}

export async function openHelp(
  db: Database,
  actor: string,
  input: { category: string; reason: string; order: string; project: string },
) {
  return db.transaction(async (tx) => {
    const role = await activeRole(tx, actor);
    if (
      (role !== "buyer" && role !== "artisan") ||
      !caseCategories.some((v) => v === input.category) ||
      !useful(input.reason) ||
      (input.order && (!uuid.test(input.order) || input.project)) ||
      (input.project && !uuid.test(input.project))
    )
      return null;
    const related = input.order || input.project;
    const maker = related
      ? (
          await tx.query<{ maker_slug: string }>(
            `
      SELECT r.maker_slug FROM karigar.${input.order ? "orders" : "commissions"} r JOIN karigar.makers m ON m.slug=r.maker_slug
      WHERE r.id=$1 AND ${role === "buyer" ? "r.buyer_id" : "m.account_id"}=$2
      ${input.project ? "AND r.status<>'draft'" : ""}`,
            [related, actor],
          )
        ).rows[0]?.maker_slug
      : role === "artisan"
        ? (
            await tx.query<{ slug: string }>(
              "SELECT slug FROM karigar.makers WHERE account_id=$1",
              [actor],
            )
          ).rows[0]?.slug
        : null;
    if (related && !maker) return null;
    const { id } = (
      await tx.query<{ id: string }>(
        `
      INSERT INTO karigar.support_cases(opened_by,order_id,project_id,maker_slug,category,reason)
      VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
        [
          actor,
          input.order || null,
          input.project || null,
          maker ?? null,
          input.category,
          input.reason,
        ],
      )
    ).rows[0];
    await tx.query(
      "INSERT INTO karigar.support_events(case_id,actor_id,action,note) VALUES ($1,$2,'opened','Request received')",
      [id, actor],
    );
    await adminNotice(tx, actor, "New Help request", "case", id);
    await audit(tx, actor, "case.opened", id);
    return id;
  });
}

type CaseCommand =
  | {
      type: "update";
      owner: string;
      priority: string;
      status: string;
      next: string;
      due: string;
      resolution: string;
    }
  | { type: "note"; note: string; internal: boolean }
  | {
      type: "evidence";
      caption: string;
      internal: boolean;
      mime: string;
      bytes: Uint8Array;
    };

function validEvidence(mime: string, bytes: Uint8Array) {
  const content = Buffer.from(bytes);
  if (content.length > 1048576) return false;
  if (mime === "image/png")
    return content
      .subarray(0, 8)
      .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (mime === "image/jpeg")
    return content[0] === 255 && content[1] === 216 && content[2] === 255;
  return (
    mime === "image/webp" &&
    content.toString("ascii", 0, 4) === "RIFF" &&
    content.toString("ascii", 8, 12) === "WEBP"
  );
}

export async function updateCase(
  db: Database,
  actor: string,
  id: string,
  cmd: CaseCommand,
) {
  if (!uuid.test(actor) || !uuid.test(id)) return false;
  return db.transaction(async (tx) => {
    const item = await scopedCase(tx, actor, id, true);
    if (!item) return false;
    let note: string,
      internal = false;
    if (cmd.type === "update") {
      if (
        item.access !== "admin" ||
        !uuid.test(cmd.owner) ||
        !priorities.some((p) => p === cmd.priority) ||
        !caseStates.some((s) => s === cmd.status) ||
        !useful(cmd.next) ||
        (cmd.due && !calendarDate(cmd.due)) ||
        cmd.resolution.length > 1200 ||
        (cmd.status === "resolved" && !useful(cmd.resolution))
      )
        return false;
      if ((await activeRole(tx, cmd.owner)) !== "admin") return false;
      await tx.query(
        `UPDATE karigar.support_cases SET owner_id=$2,priority=$3,status=$4,next_action=$5,due_at=$6,resolution=$7 WHERE id=$1`,
        [
          id,
          cmd.owner,
          cmd.priority,
          cmd.status,
          cmd.next,
          cmd.due || null,
          cmd.resolution || null,
        ],
      );
      note =
        "Status: " +
        cmd.status +
        " · Priority: " +
        cmd.priority +
        " · " +
        cmd.next;
      if (cmd.owner !== item.owner_id) {
        await notify(tx, cmd.owner, "Help case assigned", "case", id);
        await tx.query(
          "INSERT INTO karigar.support_events(case_id,actor_id,action,note,internal) SELECT $1,$2,'owner-assigned',display_name,true FROM karigar.accounts WHERE id=$3",
          [id, actor, cmd.owner],
        );
      }
    } else {
      if (
        item.status === "resolved" ||
        (cmd.internal &&
          item.access !== "admin" &&
          item.access !== "coordinator")
      )
        return false;
      internal = cmd.internal;
      note = cmd.type === "note" ? cmd.note : cmd.caption;
      if (!useful(note)) return false;
      if (cmd.type === "evidence") {
        if (!validEvidence(cmd.mime, cmd.bytes)) return false;
        await tx.query(
          "INSERT INTO karigar.support_evidence(case_id,actor_id,caption,internal,mime,content) VALUES ($1,$2,$3,$4,$5,$6)",
          [id, actor, note, internal, cmd.mime, cmd.bytes],
        );
      }
    }
    await tx.query(
      "INSERT INTO karigar.support_events(case_id,actor_id,action,note,internal) VALUES ($1,$2,$3,$4,$5)",
      [id, actor, cmd.type, note, internal],
    );
    if (!internal && actor !== item.opened_by)
      await notify(tx, item.opened_by, "Help case updated", "case", id);
    if (item.owner_id && actor !== item.owner_id)
      await notify(tx, item.owner_id, "Help case updated", "case", id);
    if (!item.owner_id && item.access !== "admin")
      await adminNotice(tx, actor, "Help case updated", "case", id);
    await audit(tx, actor, "case." + cmd.type, id);
    return true;
  });
}

export type FieldTask = {
  id: string;
  maker_slug: string;
  maker: string;
  coordinator_id: string;
  coordinator: string;
  case_id: string | null;
  title: string;
  next_action: string;
  due_on: Date;
  state: string;
  created_at: Date;
};
const taskScope = `
  FROM karigar.field_tasks t
  JOIN karigar.makers m ON m.slug=t.maker_slug
  JOIN karigar.accounts owner ON owner.id=t.coordinator_id
  JOIN karigar.accounts a ON a.id=$1 AND NOT a.disabled
  WHERE (a.role='admin' OR a.role='coordinator' AND t.coordinator_id=a.id AND EXISTS(
    SELECT 1 FROM karigar.assignments x WHERE x.maker_slug=t.maker_slug AND x.coordinator_id=a.id
  ))`;
const taskColumns = "t.*,m.name AS maker,owner.display_name AS coordinator";

export async function taskQueue(db: Database, actor: string) {
  if (!uuid.test(actor)) return [];
  return (
    await db.query<FieldTask>(
      `SELECT ${taskColumns} ${taskScope} ORDER BY (t.state='completed'),t.due_on,t.created_at DESC`,
      [actor],
    )
  ).rows;
}

export async function fieldDetail(db: Database, actor: string, id: string) {
  if (!uuid.test(id) || !uuid.test(actor)) return null;
  return db.transaction(async (tx) => {
    const task = (
      await tx.query<FieldTask>(
        `SELECT ${taskColumns} ${taskScope} AND t.id=$2`,
        [actor, id],
      )
    ).rows[0];
    if (!task) return null;
    const visits = (
      await tx.query<{
        id: string;
        planned_on: Date;
        purpose: string;
        state: string;
        outcome: string | null;
      }>(
        `
      SELECT id,planned_on,purpose,state,outcome FROM karigar.field_visits WHERE task_id=$1 ORDER BY planned_on`,
        [id],
      )
    ).rows;
    const events = (
      await tx.query<{
        id: string;
        kind: string;
        note: string;
        created_at: Date;
      }>(
        `
      SELECT id,kind,note,created_at FROM karigar.field_events WHERE task_id=$1 ORDER BY id`,
        [id],
      )
    ).rows;
    const evidence = (
      await tx.query<{ id: string; caption: string }>(
        "SELECT id,caption FROM karigar.field_evidence WHERE task_id=$1 ORDER BY created_at",
        [id],
      )
    ).rows;
    return { task, visits, events, evidence };
  });
}

export async function fieldEvidence(
  db: Database,
  actor: string,
  id: string,
  asset: string,
) {
  if (!uuid.test(id) || !uuid.test(asset) || !uuid.test(actor)) return null;
  return (
    (
      await db.query<{ mime: string; content: Uint8Array }>(
        `
    SELECT f.mime,f.content FROM karigar.field_evidence f
    WHERE f.id=$3 AND EXISTS (SELECT 1 ${taskScope} AND t.id=$2 AND t.id=f.task_id)`,
        [actor, id, asset],
      )
    ).rows[0] ?? null
  );
}

export async function attachFieldEvidence(
  db: Database,
  actor: string,
  id: string,
  input: { mime: string; bytes: Uint8Array; caption: string },
) {
  if (
    !uuid.test(id) ||
    !uuid.test(actor) ||
    !useful(input.caption) ||
    !validEvidence(input.mime, input.bytes)
  )
    return false;
  return db.transaction(async (tx) => {
    const task = (
      await tx.query<FieldTask>(
        `SELECT ${taskColumns} ${taskScope} AND t.id=$2 FOR UPDATE OF t`,
        [actor, id],
      )
    ).rows[0];
    if (!task || (await activeRole(tx, actor)) !== "coordinator") return false;
    await tx.query(
      "INSERT INTO karigar.field_evidence(task_id,actor_id,caption,mime,content) VALUES ($1,$2,$3,$4,$5)",
      [id, actor, input.caption, input.mime, input.bytes],
    );
    await fieldEvent(
      tx,
      actor,
      task.maker_slug,
      id,
      "Evidence attached",
      input.caption,
    );
    await adminNotice(tx, actor, "Field evidence attached", "task", id);
    return true;
  });
}

export async function assignment(
  db: Database,
  actor: string,
  input: { maker: string; coordinator: string; move: boolean },
) {
  if (!uuid.test(input.coordinator) || !slug.test(input.maker)) return false;
  return db.transaction(async (tx) => {
    if (
      (await activeRole(tx, actor)) !== "admin" ||
      (await activeRole(tx, input.coordinator)) !== "coordinator"
    )
      return false;
    if (
      !(
        await tx.query(
          "SELECT 1 FROM karigar.makers WHERE slug=$1 FOR UPDATE",
          [input.maker],
        )
      ).rows.length
    )
      return false;
    await tx.query(
      "INSERT INTO karigar.assignments(coordinator_id,maker_slug) VALUES ($1,$2) ON CONFLICT DO NOTHING",
      [input.coordinator, input.maker],
    );
    if (input.move) {
      await tx.query(
        "UPDATE karigar.field_tasks SET coordinator_id=$1 WHERE maker_slug=$2 AND state<>'completed'",
        [input.coordinator, input.maker],
      );
      await tx.query(
        "UPDATE karigar.commissions SET coordinator_id=$1 WHERE maker_slug=$2 AND coordinator_id IS NOT NULL AND delivery_state IN ('pending','queued','prepared')",
        [input.coordinator, input.maker],
      );
      await tx.query(
        "DELETE FROM karigar.assignments WHERE maker_slug=$1 AND coordinator_id<>$2",
        [input.maker, input.coordinator],
      );
    }
    await fieldEvent(
      tx,
      actor,
      input.maker,
      null,
      input.move ? "Reassigned" : "Assigned",
      "Coordinator assignment recorded",
    );
    await notify(
      tx,
      input.coordinator,
      "Artisan assigned",
      "maker",
      input.maker,
    );
    return true;
  });
}

export async function fieldEvent(
  tx: DatabaseTransaction,
  actor: string,
  maker: string,
  task: string | null,
  kind: string,
  note: string,
) {
  await tx.query(
    "INSERT INTO karigar.field_events(maker_slug,task_id,actor_id,kind,note) VALUES ($1,$2,$3,$4,$5)",
    [maker, task, actor, kind, note],
  );
  await audit(tx, actor, "field." + kind, task ?? maker);
}

export async function assignTask(
  db: Database,
  actor: string,
  input: {
    maker: string;
    coordinator: string;
    caseId: string;
    title: string;
    next: string;
    due: string;
  },
) {
  if (
    !uuid.test(input.coordinator) ||
    (input.caseId && !uuid.test(input.caseId)) ||
    !calendarDate(input.due) ||
    !useful(input.title, 120) ||
    !useful(input.next)
  )
    return null;
  return db.transaction(async (tx) => {
    if (
      (await activeRole(tx, actor)) !== "admin" ||
      (await makerAccess(tx, input.coordinator, input.maker)) !== "coordinator"
    )
      return null;
    if (
      input.caseId &&
      !(
        await tx.query(
          "SELECT 1 FROM karigar.support_cases WHERE id=$1 AND maker_slug=$2 AND status<>'resolved'",
          [input.caseId, input.maker],
        )
      ).rows.length
    )
      return null;
    const { id } = (
      await tx.query<{ id: string }>(
        `
      INSERT INTO karigar.field_tasks(maker_slug,coordinator_id,case_id,title,next_action,due_on)
      VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
        [
          input.maker,
          input.coordinator,
          input.caseId || null,
          input.title,
          input.next,
          input.due,
        ],
      )
    ).rows[0];
    await fieldEvent(tx, actor, input.maker, id, "Task assigned", input.next);
    await notify(tx, input.coordinator, "Field task assigned", "task", id);
    if (input.caseId)
      await tx.query(
        "INSERT INTO karigar.support_events(case_id,actor_id,action,note,internal) VALUES ($1,$2,'field-task',$3,true)",
        [input.caseId, actor, input.title],
      );
    return id;
  });
}

export async function updateFieldwork(
  db: Database,
  actor: string,
  id: string,
  input: {
    mode: string;
    state: string;
    note: string;
    date: string;
    visitId: string;
  },
) {
  if (!uuid.test(id) || !uuid.test(actor) || !useful(input.note)) return false;
  return db.transaction(async (tx) => {
    const task = (
      await tx.query<FieldTask>(
        `SELECT ${taskColumns} ${taskScope} AND t.id=$2 FOR UPDATE OF t`,
        [actor, id],
      )
    ).rows[0];
    if (
      !task ||
      (await activeRole(tx, actor)) !== "coordinator" ||
      task.state === "completed"
    )
      return false;
    let kind: string;
    if (input.mode === "plan") {
      if (!calendarDate(input.date)) return false;
      await tx.query(
        "INSERT INTO karigar.field_visits(task_id,planned_on,purpose) VALUES ($1,$2,$3)",
        [id, input.date, input.note],
      );
      kind = "Visit scheduled";
    } else if (input.mode === "visit") {
      if (
        !uuid.test(input.visitId) ||
        !["completed", "missed"].includes(input.state)
      )
        return false;
      const result = await tx.query(
        "UPDATE karigar.field_visits SET state=$3,outcome=$4 WHERE id=$1 AND task_id=$2 AND state='planned' RETURNING id",
        [input.visitId, id, input.state, input.note],
      );
      if (!result.rows.length) return false;
      kind = "Visit " + input.state;
    } else {
      if (
        input.mode !== "task" ||
        !["in-progress", "completed", "escalated"].includes(input.state)
      )
        return false;
      await tx.query(
        "UPDATE karigar.field_tasks SET state=$2,next_action=$3 WHERE id=$1",
        [id, input.state, input.note],
      );
      kind = "Task " + input.state;
    }
    await fieldEvent(tx, actor, task.maker_slug, id, kind, input.note);
    await adminNotice(tx, actor, kind, "task", id);
    if (task.case_id)
      await tx.query(
        "INSERT INTO karigar.support_events(case_id,actor_id,action,note,internal) VALUES ($1,$2,$3,$4,true)",
        [task.case_id, actor, kind, input.note],
      );
    return true;
  });
}
