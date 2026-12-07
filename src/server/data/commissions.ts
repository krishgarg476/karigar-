import type { Database, DatabaseTransaction } from "./database.ts";
import {
  audioLimit,
  briefFields,
  proposalFields,
  referenceLimit,
  sampleBuyerMessage,
  sampleMakerReply,
  visualBriefFee,
  type Brief,
  type ProposalInput,
  type ProposalTerms,
  type ReferenceRoute,
} from "../../lib/commission.ts";
import { recordDemoOperation } from "./adapters.ts";
import { audit, requireDemo } from "./database.ts";
import { digest, isSecret, secret, type Role } from "./identity.ts";

const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;
type Language = "en" | "hi";
type State =
  | "draft"
  | "sent"
  | "interested"
  | "declined"
  | "withdrawn"
  | "making"
  | "ready"
  | "dispatched"
  | "delivered";
type Delivery = "pending" | "queued" | "prepared" | "delivered" | "failed";
export type Project = {
  id: string;
  buyer_id: string;
  listing_slug: string;
  maker_slug: string;
  maker: string;
  buyer_language: Language;
  maker_language: Language;
  phone_assisted: boolean;
  brief: Brief;
  status: State;
  route: ReferenceRoute;
  delivery_state: Delivery;
  fee_minor: number;
  coordinator_id: string | null;
  references_reviewed_at: Date | null;
  proposal_stale: boolean;
  paid_version: number | null;
  access: Role;
};
type Asset = { id: string; alt: string; note: string };
export type Upload = {
  mime: string;
  bytes: Uint8Array;
  alt: string;
  note: string;
};
type Audio = { mime: string; bytes: Uint8Array };
export type Message = {
  id: string;
  actor_id: string;
  author: "buyer" | "artisan";
  channel: string;
  source_locale: Language;
  target_locale: Language;
  original: string;
  translation: string | null;
  resolution: string | null;
  needs_review: boolean;
  call_state: "written" | "held" | "queued" | "missed" | "heard" | "responded";
  call_attempts: number;
  concern: string | null;
  has_audio: boolean;
  simulated_by: string | null;
  created_at: Date;
};
type Draft = { edit: number; terms: ProposalTerms };
type Proposal = {
  version: number;
  terms: ProposalTerms;
  readback_language: Language;
  issued_at: Date;
};
type Approval = {
  version: number;
  party: "buyer" | "artisan";
  language: Language;
  accepted_at: Date;
};
type Event = {
  id: string;
  kind: string;
  detail: string | null;
  created_at: Date;
};
type Link = { project_id: string; expires_at: Date };

const participant = `
  FROM karigar.commissions p JOIN karigar.makers m ON m.slug=p.maker_slug
  JOIN karigar.accounts a ON a.id=$1 AND NOT a.disabled
  WHERE (a.role='buyer' AND p.buyer_id=a.id OR p.status <> 'draft' AND (
    a.role='artisan' AND m.account_id=a.id OR a.role='admin' OR
    a.role='coordinator' AND p.coordinator_id=a.id AND EXISTS (
      SELECT 1 FROM karigar.assignments WHERE maker_slug=p.maker_slug AND coordinator_id=a.id
    )
  ))`;

async function scoped(
  tx: DatabaseTransaction,
  actor: string,
  id: string,
  lock = false,
) {
  return (
    await tx.query<Project>(
      `SELECT p.*,m.name AS maker,a.role AS access,
        EXISTS(SELECT 1 FROM karigar.maker_private s WHERE s.maker_slug=p.maker_slug AND s.channel IN ('phone','mixed')) AS phone_assisted
        ${participant} AND p.id=$2 ${lock ? "FOR UPDATE OF p" : ""}`,
      [actor, id],
    )
  ).rows[0];
}

async function event(
  tx: DatabaseTransaction,
  actor: string,
  id: string,
  kind: string,
  detail?: string,
) {
  await tx.query(
    "INSERT INTO karigar.commission_events(project_id,actor_id,kind,detail) VALUES ($1,$2,$3,$4)",
    [id, actor, kind, detail ?? null],
  );
  await audit(tx, actor, "commission." + kind, id);
}

const text = (value: string, max = 1200) =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max;
const minor = (value: number) =>
  Number.isSafeInteger(value) && value >= 0 && value <= 100_000_000;
const locale = (value: string): value is Language =>
  value === "hi" || value === "en";
const validDate = (date: string) =>
  !date ||
  (/^\d{4}-\d{2}-\d{2}$/.test(date) &&
    Number.isFinite(Date.parse(date)) &&
    new Date(date).toISOString().slice(0, 10) === date &&
    date >= new Date().toISOString().slice(0, 10));

function validImage(upload: Upload) {
  const bytes = Buffer.from(upload.bytes);
  if (
    !bytes.length ||
    bytes.length > referenceLimit ||
    !text(upload.alt, 160) ||
    !text(upload.note, 500)
  )
    return false;
  if (upload.mime === "image/png")
    return bytes
      .subarray(0, 8)
      .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (upload.mime === "image/jpeg")
    return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  return (
    upload.mime === "image/webp" &&
    bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.toString("ascii", 8, 12) === "WEBP"
  );
}

function validAudio(audio: Audio) {
  const bytes = Buffer.from(audio.bytes);
  if (!bytes.length || bytes.length > audioLimit) return false;
  if (audio.mime === "audio/wav")
    return (
      bytes.toString("ascii", 0, 4) === "RIFF" &&
      bytes.toString("ascii", 8, 12) === "WAVE"
    );
  return (
    audio.mime === "audio/mpeg" &&
    (bytes.toString("ascii", 0, 3) === "ID3" ||
      (bytes[0] === 255 && (bytes[1] & 224) === 224))
  );
}

export async function createCommission(
  db: Database,
  actor: string,
  slug: string,
  brief: Brief,
  route: ReferenceRoute,
  language: Language,
  uploads: Upload[],
) {
  requireDemo();
  if (
    !briefFields.every(([key]) => text(brief[key])) ||
    !minor(brief.budgetMin) ||
    !minor(brief.budgetMax) ||
    brief.budgetMax < brief.budgetMin ||
    !validDate(brief.date) ||
    !locale(language) ||
    !["digital", "physical"].includes(route) ||
    uploads.length > 3 ||
    !uploads.every(validImage) ||
    (route === "physical" && !uploads.length)
  )
    return null;
  return db.transaction(async (tx) => {
    const item = (
      await tx.query<{
        maker_slug: string;
        language: string;
        coordinator: string | null;
      }>(
        `
      SELECT l.maker_slug,coalesce(mp.language,'en') AS language,
        (SELECT a.id FROM karigar.assignments x JOIN karigar.accounts a ON a.id=x.coordinator_id
         WHERE x.maker_slug=l.maker_slug AND a.role='coordinator' AND NOT a.disabled ORDER BY a.id LIMIT 1) AS coordinator
      FROM catalogue.listings l LEFT JOIN karigar.maker_private mp USING (maker_slug)
      WHERE l.slug=$1 AND l.type='commission' AND EXISTS (
        SELECT 1 FROM karigar.accounts WHERE id=$2 AND role='buyer' AND NOT disabled)`,
        [slug, actor],
      )
    ).rows[0];
    if (!item || (route === "physical" && !item.coordinator)) return null;
    const { id } = (
      await tx.query<{ id: string }>(
        `INSERT INTO karigar.commissions
      (buyer_id,listing_slug,maker_slug,brief,route,fee_minor,buyer_language,maker_language,coordinator_id)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
        [
          actor,
          slug,
          item.maker_slug,
          JSON.stringify(brief),
          route,
          route === "physical" ? visualBriefFee : 0,
          language,
          locale(item.language) ? item.language : "en",
          route === "physical" ? item.coordinator : null,
        ],
      )
    ).rows[0];
    for (const image of uploads) {
      await tx.query(
        "INSERT INTO karigar.commission_assets(project_id,mime,content,alt,note) VALUES ($1,$2,$3,$4,$5)",
        [id, image.mime, image.bytes, image.alt, image.note],
      );
    }
    await event(tx, actor, id, "draft_saved");
    return id;
  });
}

export async function commissionList(db: Database, actor: string) {
  return (
    await db.query<
      Pick<
        Project,
        "id" | "status" | "maker" | "brief" | "delivery_state" | "route"
      >
    >(
      `
    SELECT p.id,p.status,m.name AS maker,p.brief,p.delivery_state,p.route ${participant} ORDER BY p.created_at DESC`,
      [actor],
    )
  ).rows;
}

const assetsFor = (tx: DatabaseTransaction, id: string) =>
  tx.query<Asset>(
    "SELECT id,alt,note FROM karigar.commission_assets WHERE project_id=$1 ORDER BY created_at,id",
    [id],
  );
const latestFor = (tx: DatabaseTransaction, id: string) =>
  tx.query<Proposal>(
    "SELECT version,terms,readback_language,issued_at FROM karigar.commission_proposals WHERE project_id=$1 ORDER BY version DESC",
    [id],
  );
const messagesFor = (tx: DatabaseTransaction, id: string) =>
  tx.query<Message>(
    `
  SELECT m.id,m.actor_id,m.author,m.channel,m.source_locale,m.target_locale,m.original,m.translation,
    m.resolution,m.needs_review,m.call_state,m.call_attempts,m.audio IS NOT NULL AS has_audio,m.created_at,m.simulated_by,
    (SELECT c.detail FROM karigar.commission_concerns c WHERE c.message_id=m.id AND c.resolved_at IS NULL) AS concern
  FROM karigar.commission_messages m WHERE m.project_id=$1 ORDER BY m.created_at,m.id`,
    [id],
  );
const approvalsFor = (tx: DatabaseTransaction, id: string) =>
  tx.query<Approval>(
    "SELECT version,party,language,accepted_at FROM karigar.commission_approvals WHERE project_id=$1 ORDER BY accepted_at",
    [id],
  );

export async function commissionDetail(
  db: Database,
  actor: string,
  id: string,
) {
  if (!uuid.test(id)) return null;
  return db.transaction(async (tx) => {
    const project = await scoped(tx, actor, id);
    if (!project) return null;
    const assets = (await assetsFor(tx, id)).rows;
    const events = (
      await tx.query<Event>(
        "SELECT id,kind,detail,created_at FROM karigar.commission_events WHERE project_id=$1 ORDER BY id",
        [id],
      )
    ).rows;
    // A field coordinator only sees the buyer-approved visual pack and delivery history.
    if (project.access === "coordinator")
      return {
        project,
        assets,
        events: events.filter((item) =>
          [
            "brief_sent",
            "print_prepared",
            "print_delivered",
            "print_failed",
            "fee_refunded",
            "references_reviewed",
          ].includes(item.kind),
        ),
        messages: [],
        proposals: [],
        approvals: [],
        draft: undefined,
      };
    const messages =
      project.access === "admin" ? [] : (await messagesFor(tx, id)).rows;
    const proposals = (await latestFor(tx, id)).rows;
    const approvals = (await approvalsFor(tx, id)).rows;
    const draft =
      project.access === "artisan"
        ? (
            await tx.query<Draft>(
              "SELECT edit,terms FROM karigar.commission_drafts WHERE project_id=$1",
              [id],
            )
          ).rows[0]
        : undefined;
    return { project, assets, messages, proposals, approvals, events, draft };
  });
}

async function referenceLink(tx: DatabaseTransaction, token: string) {
  if (!isSecret(token)) return undefined;
  return (
    await tx.query<Link>(
      `SELECT l.project_id,l.expires_at FROM karigar.commission_reference_links l
    JOIN karigar.commissions p ON p.id=l.project_id WHERE l.digest=$1 AND l.expires_at>now()
    AND l.revoked_at IS NULL AND p.route='digital' AND p.status NOT IN ('draft','declined','withdrawn')`,
      [digest(token)],
    )
  ).rows[0];
}

export async function scopedReferences(db: Database, token: string) {
  return db.transaction(async (tx) => {
    const link = await referenceLink(tx, token);
    return link
      ? {
          expires: link.expires_at,
          assets: (await assetsFor(tx, link.project_id)).rows,
        }
      : null;
  });
}

export async function commissionMedia(
  db: Database,
  input: { actor?: string; project?: string; token?: string },
  id: string,
  audio = false,
) {
  if (!uuid.test(id)) return null;
  return db.transaction(async (tx) => {
    let projectId: string | undefined;
    if (input.token && !audio)
      projectId = (await referenceLink(tx, input.token))?.project_id;
    else if (input.actor && input.project && uuid.test(input.project)) {
      const project = await scoped(tx, input.actor, input.project);
      if (
        project &&
        (!audio ||
          project.access === "buyer" ||
          project.access === "artisan") &&
        (audio ||
          project.access !== "artisan" ||
          project.route === "digital" ||
          project.delivery_state === "delivered")
      )
        projectId = project.id;
    }
    if (!projectId) return null;
    return (
      (
        await tx.query<{ mime: string; content: Uint8Array }>(
          audio
            ? "SELECT audio_mime AS mime,audio AS content FROM karigar.commission_messages WHERE project_id=$1 AND id=$2 AND audio_consent_at IS NOT NULL"
            : "SELECT mime,content FROM karigar.commission_assets WHERE project_id=$1 AND id=$2",
          [projectId, id],
        )
      ).rows[0] ?? null
    );
  });
}

export type CommissionCommand =
  | { type: "send"; confirms: boolean; failure: boolean }
  | { type: "prepare" | "deliver" | "delivery-failed"; evidence: string }
  | { type: "new-link" | "revoke-link" | "interested" | "decline" | "withdraw" }
  | { type: "review-references"; confirmed: boolean }
  | {
      type: "post";
      body: string;
      source: Language;
      voice: boolean;
      reply: string;
      relay: boolean;
      failure: boolean;
      ambiguous: boolean;
      audio?: Audio;
    }
  | { type: "retry" | "heard"; message: string; failure: boolean }
  | { type: "simulate-phone-reply"; message: string }
  | { type: "concern" | "resolve"; message: string; detail: string }
  | { type: "draft"; edit: number; input: ProposalInput }
  | { type: "issue"; edit: number; confirmed: boolean }
  | {
      type: "approve" | "advance" | "revision";
      version: number;
      confirmed: boolean;
      note: string;
      failure: boolean;
    }
  | { type: "progress"; from: State; note: string; failure: boolean }
  | { type: "help"; note: string };
type Result = { code: string; token?: string };

async function call(
  tx: DatabaseTransaction,
  id: string,
  message: string,
  attempt: number,
  failure: boolean,
) {
  const result = await recordDemoOperation(
    tx,
    "telephone",
    message + ":" + attempt,
    { reference: id, scenario: failure ? "failure" : "success" },
  );
  return result.outcome === "missed_call" ? "missed" : "queued";
}

async function post(
  tx: DatabaseTransaction,
  p: Project,
  actor: string,
  cmd: Extract<CommissionCommand, { type: "post" }>,
  revision = false,
  simulatedBy?: string,
) {
  const buyer = p.access === "buyer";
  if (
    (!buyer && p.access !== "artisan") ||
    !text(cmd.body, 1600) ||
    !locale(cmd.source) ||
    (cmd.audio && (!cmd.voice || !validAudio(cmd.audio)))
  )
    return false;
  if (
    (cmd.voice && buyer) ||
    (cmd.reply && (!cmd.voice || !uuid.test(cmd.reply)))
  )
    return false;
  if (cmd.reply) {
    const linked = (
      await tx.query(
        "SELECT 1 FROM karigar.commission_messages WHERE id=$1 AND project_id=$2 AND author='buyer' AND call_state='heard'",
        [cmd.reply, p.id],
      )
    ).rows[0];
    if (!linked) return false;
  }
  const target = buyer ? p.maker_language : p.buyer_language;
  const { id } = (
    await tx.query<{ id: string }>("SELECT gen_random_uuid() AS id")
  ).rows[0];
  const translated = await recordDemoOperation(tx, "translation", id, {
    reference: p.id,
    scenario: cmd.ambiguous ? "failure" : "success",
    source: { text: cmd.body, from: cmd.source, to: target },
  });
  const needs = translated.translation?.requiresReview ?? true;
  const shouldCall = buyer && cmd.relay;
  const state = shouldCall
    ? needs
      ? "held"
      : await call(tx, p.id, id, 1, cmd.failure)
    : "written";
  await tx.query(
    `INSERT INTO karigar.commission_messages
    (id,project_id,actor_id,author,channel,source_locale,target_locale,original,translation,needs_review,call_state,call_attempts,response_to,audio_mime,audio,audio_consent_at,simulated_by)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,CASE WHEN $14::text IS NULL THEN NULL ELSE now() END,$16)`,
    [
      id,
      p.id,
      actor,
      buyer ? "buyer" : "artisan",
      revision ? "revision" : cmd.voice ? "voice" : "written",
      cmd.source,
      target,
      cmd.body,
      translated.translation?.translated ?? null,
      needs,
      state,
      shouldCall && !needs ? 1 : 0,
      cmd.reply || null,
      cmd.audio?.mime ?? null,
      cmd.audio?.bytes ?? null,
      simulatedBy ?? null,
    ],
  );
  if (cmd.reply)
    await tx.query(
      "UPDATE karigar.commission_messages SET call_state='responded' WHERE id=$1",
      [cmd.reply],
    );
  await event(
    tx,
    simulatedBy ?? actor,
    p.id,
    simulatedBy
      ? "voice_simulated"
      : needs
        ? "translation_held"
        : state === "missed"
          ? "call_missed"
          : state === "queued"
            ? "call_queued"
            : cmd.voice
              ? "voice_received"
              : "message_sent",
  );
  return true;
}

export async function actOnCommission(
  db: Database,
  actor: string,
  id: string,
  cmd: CommissionCommand,
): Promise<Result> {
  requireDemo();
  if (!uuid.test(id)) return { code: "forbidden" };
  const result = (code = "saved") => ({ code });
  return db.transaction(async (tx) => {
    const p = await scoped(tx, actor, id, true);
    if (!p) return result("forbidden");
    const buyer = p.access === "buyer";
    const maker = p.access === "artisan";
    const isActive = p.status === "sent" || p.status === "interested";
    const status = (next: State) =>
      tx.query("UPDATE karigar.commissions SET status=$2 WHERE id=$1", [
        id,
        next,
      ]);
    const delivery = (next: Delivery) =>
      tx.query("UPDATE karigar.commissions SET delivery_state=$2 WHERE id=$1", [
        id,
        next,
      ]);
    const mark = (kind: string, detail?: string) =>
      event(tx, actor, id, kind, detail);
    const current = async () => (await latestFor(tx, id)).rows[0];
    const refs = async () => (await assetsFor(tx, id)).rows;
    const referencesReady = async () =>
      !(await refs()).length || p.references_reviewed_at !== null;
    const ambiguity = async () =>
      (
        await tx.query(
          `SELECT 1 FROM karigar.commission_messages m WHERE m.project_id=$1 AND
      (needs_review OR EXISTS (SELECT 1 FROM karigar.commission_concerns c WHERE c.message_id=m.id AND c.resolved_at IS NULL)) LIMIT 1`,
          [id],
        )
      ).rows.length > 0;
    if (cmd.type === "help") {
      if (p.status === "draft" || p.access === "coordinator" || !text(cmd.note))
        return result("blocked");
      await tx.query(
        "INSERT INTO karigar.commission_help(project_id,actor_id,detail) VALUES ($1,$2,$3)",
        [id, actor, cmd.note],
      );
      await mark("help_open");
      return result();
    }
    if (cmd.type === "send") {
      if (!buyer || p.status !== "draft" || !cmd.confirms)
        return result("blocked");
      const capacity = (
        await tx.query<{ open_limit: number }>(
          "SELECT open_limit FROM karigar.commission_capacity WHERE maker_slug=$1 FOR UPDATE",
          [p.maker_slug],
        )
      ).rows[0];
      const usage = (
        await tx.query<{ count: number }>(
          "SELECT count(*)::int AS count FROM karigar.commissions WHERE maker_slug=$1 AND status IN ('sent','interested','making','ready','dispatched')",
          [p.maker_slug],
        )
      ).rows[0];
      if (!capacity || usage.count >= capacity.open_limit)
        return result("capacity");
      if (p.route === "physical") {
        if (
          !(
            await tx.query(
              "SELECT 1 FROM karigar.assignments x JOIN karigar.accounts a ON a.id=x.coordinator_id WHERE x.maker_slug=$1 AND x.coordinator_id=$2 AND a.role='coordinator' AND NOT a.disabled",
              [p.maker_slug, p.coordinator_id],
            )
          ).rows.length
        )
          return result("blocked");
        const payment = await recordDemoOperation(
          tx,
          "payment",
          id + ":brief" + (cmd.failure ? ":declined" : ""),
          {
            reference: id,
            scenario: cmd.failure ? "failure" : "success",
            amountMinor: p.fee_minor,
          },
        );
        if (payment.outcome === "declined") return result("declined");
        await mark("fee_collected");
      }
      await tx.query(
        "UPDATE karigar.commissions SET status='sent',sent_at=now(),delivery_state=$2 WHERE id=$1",
        [id, p.route === "physical" ? "queued" : "delivered"],
      );
      await mark("brief_sent");
      await recordDemoOperation(tx, "notification", id + ":maker", {
        reference: id,
        scenario: "success",
      });
      return result();
    }
    if (cmd.type === "withdraw" || cmd.type === "decline") {
      if (
        !(
          (buyer && cmd.type === "withdraw") ||
          (maker && cmd.type === "decline")
        ) ||
        !(isActive || (buyer && p.status === "draft"))
      )
        return result("blocked");
      // A collected print fee must either complete delivery or go through a recorded refund.
      if (
        p.route === "physical" &&
        ["queued", "prepared"].includes(p.delivery_state)
      )
        return result("delivery-pending");
      await status(cmd.type === "withdraw" ? "withdrawn" : "declined");
      await mark(cmd.type === "withdraw" ? "withdrawn" : "declined");
      return result();
    }
    if (cmd.type === "progress") {
      const stages: Partial<Record<State, State>> = {
        making: "ready",
        ready: "dispatched",
        dispatched: "delivered",
      };
      const next = stages[p.status];
      if (
        !maker ||
        !p.paid_version ||
        p.status !== cmd.from ||
        !next ||
        !text(cmd.note)
      )
        return result("blocked");
      await recordDemoOperation(
        tx,
        next === "ready" ? "fulfilment" : "shipping",
        id + ":" + next + (cmd.failure ? ":failed" : ""),
        { reference: id, scenario: cmd.failure ? "failure" : "success" },
      );
      if (cmd.failure) {
        await mark("progress_failed", cmd.note);
        return result("operation-failed");
      }
      await status(next);
      await mark(next, cmd.note);
      return result();
    }
    if (
      !isActive &&
      !(
        p.paid_version &&
        ["making", "ready", "dispatched", "delivered"].includes(p.status) &&
        ["post", "concern", "resolve"].includes(cmd.type)
      )
    )
      return result("blocked");
    switch (cmd.type) {
      case "prepare":
      case "deliver":
      case "delivery-failed": {
        if (
          p.access !== "coordinator" ||
          p.route !== "physical" ||
          !text(cmd.evidence) ||
          (cmd.type === "prepare"
            ? p.delivery_state !== "queued"
            : cmd.type === "deliver"
              ? p.delivery_state !== "prepared"
              : !["queued", "prepared"].includes(p.delivery_state))
        )
          return result("blocked");
        if (cmd.type === "prepare") {
          await delivery("prepared");
          await mark("print_prepared", cmd.evidence);
        }
        if (cmd.type === "deliver") {
          await recordDemoOperation(tx, "fulfilment", id + ":print", {
            reference: id,
            scenario: "success",
          });
          await delivery("delivered");
          await mark("print_delivered", cmd.evidence);
        }
        if (cmd.type === "delivery-failed") {
          await recordDemoOperation(tx, "fulfilment", id + ":print", {
            reference: id,
            scenario: "failure",
          });
          await recordDemoOperation(tx, "payment", id + ":refund", {
            reference: id,
            scenario: "success",
            amountMinor: -p.fee_minor,
          });
          await delivery("failed");
          await mark("print_failed", cmd.evidence);
          await mark("fee_refunded");
        }
        return result();
      }
      case "new-link":
      case "revoke-link": {
        if (
          (!buyer && !maker) ||
          p.route !== "digital" ||
          !(await refs()).length
        )
          return result("blocked");
        await tx.query(
          "UPDATE karigar.commission_reference_links SET revoked_at=now() WHERE project_id=$1 AND revoked_at IS NULL",
          [id],
        );
        if (cmd.type === "revoke-link") {
          await mark("link_revoked");
          return result();
        }
        const token = secret();
        await tx.query(
          "INSERT INTO karigar.commission_reference_links(project_id,digest) VALUES ($1,$2)",
          [id, digest(token)],
        );
        await recordDemoOperation(
          tx,
          "notification",
          id + ":" + digest(token).slice(0, 12),
          { reference: id, scenario: "success" },
        );
        await mark("link_issued");
        return { code: "link", token };
      }
      case "review-references": {
        if (
          !maker ||
          !cmd.confirmed ||
          p.delivery_state !== "delivered" ||
          p.references_reviewed_at ||
          !(await refs()).length
        )
          return result("blocked");
        await tx.query(
          "UPDATE karigar.commissions SET references_reviewed_at=now(),references_reviewed_by=$2 WHERE id=$1",
          [id, actor],
        );
        await mark("references_reviewed");
        return result();
      }
      case "interested":
        if (!maker || p.status !== "sent") return result("blocked");
        await status("interested");
        await mark("maker_interested");
        return result();
      case "post":
        return result((await post(tx, p, actor, cmd)) ? "saved" : "invalid");
      case "simulate-phone-reply": {
        if (
          !buyer ||
          !uuid.test(cmd.message) ||
          p.maker_language !== "hi" ||
          p.buyer_language !== "en"
        )
          return result("blocked");
        const makerAccount = (
          await tx.query<{ id: string }>(
            `
          SELECT a.id FROM karigar.makers m JOIN karigar.accounts a ON a.id=m.account_id AND a.role='artisan' AND NOT a.disabled
          JOIN karigar.maker_private s ON s.maker_slug=m.slug AND s.channel IN ('phone','mixed') WHERE m.slug=$1`,
            [p.maker_slug],
          )
        ).rows[0];
        const outbound = (await messagesFor(tx, id)).rows.find(
          (entry) => entry.id === cmd.message,
        );
        if (
          !makerAccount ||
          outbound?.actor_id !== actor ||
          outbound.call_state !== "queued" ||
          outbound.needs_review ||
          outbound.concern ||
          outbound.original !== sampleBuyerMessage
        )
          return result("blocked");
        await tx.query(
          "UPDATE karigar.commission_messages SET call_state='heard' WHERE id=$1",
          [outbound.id],
        );
        const saved = await post(
          tx,
          { ...p, access: "artisan" },
          makerAccount.id,
          {
            type: "post",
            body: sampleMakerReply,
            source: "hi",
            voice: true,
            reply: outbound.id,
            relay: false,
            failure: false,
            ambiguous: false,
          },
          false,
          actor,
        );
        if (!saved)
          throw new Error("Could not record the scripted phone response");
        return result();
      }
      case "retry":
      case "heard":
      case "concern":
      case "resolve": {
        if (!uuid.test(cmd.message) || (!buyer && !maker))
          return result("blocked");
        const msg = (await messagesFor(tx, id)).rows.find(
          (entry) => entry.id === cmd.message,
        );
        if (!msg) return result("blocked");
        if (cmd.type === "concern") {
          if (!text(cmd.detail) || msg.concern) return result("invalid");
          await tx.query(
            "INSERT INTO karigar.commission_concerns(message_id,actor_id,detail) VALUES ($1,$2,$3)",
            [msg.id, actor, cmd.detail],
          );
          await mark("translation_concern");
          return result();
        }
        if (cmd.type === "resolve") {
          if (
            msg.actor_id !== actor ||
            !text(cmd.detail, 1600) ||
            (!msg.needs_review && !msg.concern)
          )
            return result("blocked");
          await tx.query(
            "UPDATE karigar.commission_messages SET resolution=$2,needs_review=false WHERE id=$1",
            [msg.id, cmd.detail],
          );
          await tx.query(
            "UPDATE karigar.commission_concerns SET resolved_at=now() WHERE message_id=$1 AND resolved_at IS NULL",
            [msg.id],
          );
          await mark("translation_confirmed");
          return result();
        }
        if (cmd.type === "heard") {
          if (
            !maker ||
            msg.call_state !== "queued" ||
            msg.needs_review ||
            msg.concern
          )
            return result("blocked");
          await tx.query(
            "UPDATE karigar.commission_messages SET call_state='heard' WHERE id=$1",
            [msg.id],
          );
          await mark("call_heard");
          return result();
        }
        if (
          !buyer ||
          msg.actor_id !== actor ||
          !["missed", "held"].includes(msg.call_state) ||
          msg.needs_review ||
          msg.concern ||
          msg.call_attempts >= 3
        )
          return result("blocked");
        const next = await call(
          tx,
          id,
          msg.id,
          msg.call_attempts + 1,
          "failure" in cmd && cmd.failure,
        );
        await tx.query(
          "UPDATE karigar.commission_messages SET call_state=$2,call_attempts=call_attempts+1 WHERE id=$1",
          [msg.id, next],
        );
        await mark(next === "missed" ? "call_missed" : "call_queued");
        return result();
      }
      case "draft": {
        if (!maker || p.status !== "interested") return result("blocked");
        if (!(await referencesReady()) || (await ambiguity()))
          return result("review-required");
        const input = cmd.input;
        const amounts = [
          input.artwork,
          input.service,
          input.shipping,
          input.advance,
          input.materialsAdvance,
        ];
        const total = input.artwork + input.service + input.shipping;
        if (
          !proposalFields.every(
            ([key]) =>
              text(input[key]) &&
              (p.buyer_language === p.maker_language ||
                (input.buyerText && text(input.buyerText[key]))),
          ) ||
          !amounts.every(minor) ||
          input.artwork <= 0 ||
          input.advance <= 0 ||
          input.advance > total ||
          input.materialsAdvance > input.advance ||
          input.materialsAdvance > input.artwork ||
          input.language !== p.maker_language
        )
          return result("invalid");
        const cached = (
          await tx.query<Draft>(
            "SELECT edit,terms FROM karigar.commission_drafts WHERE project_id=$1",
            [id],
          )
        ).rows[0];
        if ((cached?.edit ?? 0) !== cmd.edit) return result("stale");
        const terms: ProposalTerms = {
          ...input,
          total,
          balance: total - input.advance,
          references: (await refs()).map((x) => x.id),
        };
        // Keep edit identifiers monotonic even after an issued draft is removed.
        const nextEdit = cmd.edit
          ? cmd.edit + 1
          : (await current())?.version
            ? ((await current()).version + 1) * 100000
            : 1;
        await tx.query(
          `INSERT INTO karigar.commission_drafts(project_id,edit,terms) VALUES ($1,$2,$3)
          ON CONFLICT(project_id) DO UPDATE SET edit=excluded.edit,terms=excluded.terms`,
          [id, nextEdit, JSON.stringify(terms)],
        );
        await mark("draft_for_readback");
        return result();
      }
      case "issue": {
        if (!maker || p.status !== "interested" || !cmd.confirmed)
          return result("blocked");
        if (!(await referencesReady()) || (await ambiguity()))
          return result("review-required");
        const draft = (
          await tx.query<Draft>(
            "SELECT edit,terms FROM karigar.commission_drafts WHERE project_id=$1",
            [id],
          )
        ).rows[0];
        if (!draft || draft.edit !== cmd.edit) return result("stale");
        const version = ((await current())?.version ?? 0) + 1;
        await tx.query(
          "INSERT INTO karigar.commission_proposals(project_id,version,terms,issued_by,readback_language) VALUES ($1,$2,$3,$4,$5)",
          [id, version, JSON.stringify(draft.terms), actor, p.maker_language],
        );
        await tx.query(
          "DELETE FROM karigar.commission_drafts WHERE project_id=$1",
          [id],
        );
        await tx.query(
          "UPDATE karigar.commissions SET proposal_stale=false WHERE id=$1",
          [id],
        );
        await mark("proposal_issued", String(version));
        return result();
      }
      case "revision":
      case "approve":
      case "advance": {
        if ((!buyer && !maker) || p.status !== "interested" || p.paid_version)
          return result("blocked");
        const proposal = await current();
        if (!proposal || proposal.version !== cmd.version || p.proposal_stale)
          return result("stale");
        if (cmd.type === "revision") {
          if (!buyer || !text(cmd.note)) return result("invalid");
          await post(
            tx,
            p,
            actor,
            {
              type: "post",
              body: cmd.note,
              source: p.buyer_language,
              voice: false,
              reply: "",
              relay: true,
              failure: false,
              ambiguous: false,
            },
            true,
          );
          await tx.query(
            "UPDATE karigar.commissions SET proposal_stale=true WHERE id=$1",
            [id],
          );
          await mark("buyer_revision", String(proposal.version));
          return result();
        }
        if (!cmd.confirmed || !(await referencesReady()) || (await ambiguity()))
          return result("review-required");
        if (cmd.type === "approve") {
          const added = await tx.query(
            `INSERT INTO karigar.commission_approvals(project_id,version,party,actor_id,language)
            VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING RETURNING party`,
            [
              id,
              proposal.version,
              p.access,
              actor,
              buyer ? p.buyer_language : p.maker_language,
            ],
          );
          if (added.rows.length)
            await mark(
              buyer ? "buyer_approved" : "maker_approved",
              String(proposal.version),
            );
          return result();
        }
        const approvals = (await approvalsFor(tx, id)).rows.filter(
          (entry) => entry.version === proposal.version,
        );
        if (!buyer || approvals.length !== 2)
          return result("approval-required");
        const payment = await recordDemoOperation(
          tx,
          "payment",
          id +
            ":advance:" +
            proposal.version +
            (cmd.failure ? ":declined" : ""),
          {
            reference: id,
            scenario: cmd.failure ? "failure" : "success",
            amountMinor: proposal.terms.advance,
          },
        );
        if (payment.outcome === "declined") {
          await mark("advance_declined", String(proposal.version));
          return result("declined");
        }
        if (proposal.terms.materialsAdvance)
          await recordDemoOperation(
            tx,
            "payout",
            id + ":materials:" + proposal.version,
            {
              reference: id,
              scenario: "success",
              amountMinor: proposal.terms.materialsAdvance,
            },
          );
        await tx.query(
          "UPDATE karigar.commissions SET status='making',paid_version=$2 WHERE id=$1",
          [id, proposal.version],
        );
        await mark("advance_paid", String(proposal.version));
        return result();
      }
    }
    return result("blocked");
  });
}
