import type { Database, DatabaseTransaction } from "./database.ts";
import { audit, requireDemo } from "./database.ts";
import { notify, uuid } from "./operations.ts";
import { recordDemoOperation } from "./adapters.ts";
import type { CommunicationInference } from "./inference-provider.ts";
import {
  mayChangeTerms,
  sampleLanguageProvider,
  type Translation,
} from "./message-language.ts";
import {
  conversationExamples,
  isMessageLanguage,
  type DetectedLanguage,
  type MessageLanguage,
} from "../../lib/message-language.ts";

type Thread = {
  id: string;
  title: string;
  maker: string;
  buyer: string;
  state: string;
  kind: string;
  art: string | null;
  access: "buyer" | "artisan";
  buyer_id: string;
  maker_id: string | null;
  buyer_language: MessageLanguage;
  maker_language: MessageLanguage;
  channel: string | null;
};
type Relay = {
  attempt: number;
  state: string;
  created_at: Date;
  rendered: string;
  language: MessageLanguage;
  delivery: string | null;
};
export type ThreadMessage = {
  id: string;
  author: string;
  own: boolean;
  body: string;
  created_at: Date | string;
  source: DetectedLanguage;
  status: Translation["status"] | null;
  rendered: string | null;
  provider: string | null;
  needs_confirmation: boolean;
  concern: string | null;
  confirmation: string | null;
  mime: string | null;
  seen: boolean;
  simulated: boolean;
  relays: Relay[];
  inference: "pending" | "finished" | "failed" | null;
  transcript: {
    language: DetectedLanguage;
    original: string;
    rendered: string | null;
    held: boolean;
  } | null;
};
const eligible = `((a.role='buyer' AND o.buyer_id=a.id) OR (a.role='artisan' AND m.account_id=a.id))`;

async function participant(
  tx: DatabaseTransaction,
  actor: string,
  order: string,
) {
  return (
    await tx.query<Thread>(
      `
    SELECT o.id,o.kind,o.state,o.buyer_id,m.account_id AS maker_id,a.role AS access,m.name AS maker,b.display_name AS buyer,
      s.payload->>'title' AS title,
      COALESCE(b.communication_language,'en') AS buyer_language,
      COALESCE(ma.communication_language,p.language,'en') AS maker_language,
      p.channel,(SELECT asset_path FROM catalogue.media WHERE piece_slug=o.piece_slug AND asset_path IS NOT NULL ORDER BY slug LIMIT 1) AS art
    FROM karigar.orders o JOIN karigar.makers m ON m.slug=o.maker_slug
    JOIN karigar.accounts b ON b.id=o.buyer_id
    LEFT JOIN karigar.accounts ma ON ma.id=m.account_id
    LEFT JOIN karigar.maker_private p ON p.maker_slug=m.slug
    JOIN karigar.accounts a ON a.id=$1 AND NOT a.disabled
    JOIN karigar.order_snapshots s ON s.order_id=o.id AND s.revision=1
    WHERE o.id=$2 AND ${eligible}`,
      [actor, order],
    )
  ).rows[0];
}

async function translate(
  tx: DatabaseTransaction,
  id: string,
  text: string,
  source: DetectedLanguage,
  target: MessageLanguage,
  needs: boolean,
) {
  let result: Translation;
  try {
    result = needs
      ? {
          provider: sampleLanguageProvider.name,
          status: "review",
          rendered: null,
        }
      : await sampleLanguageProvider.translate(text, source, target);
  } catch {
    result = {
      provider: sampleLanguageProvider.name,
      status: "failed",
      rendered: null,
    };
  }
  await tx.query(
    `INSERT INTO karigar.order_message_translation(message_id,target_language,status,provider,rendered)
    VALUES ($1,$2,$3,$4,$5) ON CONFLICT(message_id,target_language) DO UPDATE SET
    status=excluded.status,provider=excluded.provider,rendered=excluded.rendered,checked_at=now()`,
    [id, target, result.status, result.provider, result.rendered],
  );
  return result;
}

const languageFor = (thread: Thread, role: Thread["access"]) => {
  const value =
    role === "buyer" ? thread.buyer_language : thread.maker_language;
  return isMessageLanguage(value) ? value : "en";
};

export async function orderConversation(
  db: Database,
  actor: string,
  order: string,
  before?: string,
) {
  if (
    !uuid.test(actor) ||
    !uuid.test(order) ||
    (before && !/^\d{1,18}$/.test(before))
  )
    return null;
  return db.transaction(async (tx) => {
    const thread = await participant(tx, actor, order);
    if (!thread) return null;
    const target = languageFor(thread, thread.access);
    const { rows } = await tx.query<ThreadMessage>(
      `
      SELECT p.id::text,a.display_name AS author,p.actor_id=$1 AS own,p.body,p.created_at,
      l.source_language AS source,l.needs_confirmation,t.status,t.rendered,t.provider,f.mime,
      COALESCE(p.id<=v.last_message_id,false) AS seen, EXISTS(SELECT 1 FROM karigar.order_voice_relay r WHERE r.response_id=p.id) AS simulated,
      (SELECT CASE WHEN r.kind='concern' THEN r.detail END FROM karigar.order_message_review r WHERE r.message_id=p.id ORDER BY r.id DESC LIMIT 1) AS concern,
      (SELECT r.detail FROM karigar.order_message_review r WHERE r.message_id=p.id AND r.kind='confirmation' ORDER BY r.id DESC LIMIT 1) AS confirmation,
      (SELECT a1.state FROM karigar.order_inference_attempts a1 WHERE a1.message_id=p.id ORDER BY a1.consented_at DESC LIMIT 1) AS inference,
      (SELECT json_build_object('language', tt.language,'original',tt.original,'rendered',CASE WHEN aa.target=$3 THEN tt.rendered END,'held',tt.held_for_review)
        FROM karigar.order_audio_transcripts tt JOIN karigar.order_inference_attempts aa ON aa.id=tt.attempt_id
        WHERE tt.message_id=p.id ORDER BY aa.consented_at DESC LIMIT 1) AS transcript,
      COALESCE((SELECT json_agg(json_build_object('attempt',r.attempt,'state',r.state,'created_at',r.created_at,'rendered',r.rendered,'language',r.language,'delivery',job.state) ORDER BY r.attempt)
          FROM karigar.order_voice_relay r LEFT JOIN karigar.order_call_jobs job ON job.message_id=r.message_id AND job.attempt=r.attempt WHERE r.message_id=p.id),'[]') AS relays
      FROM karigar.order_messages p JOIN karigar.accounts a ON a.id=p.actor_id
      LEFT JOIN karigar.order_message_language l ON l.message_id=p.id
      LEFT JOIN karigar.order_message_translation t ON t.message_id=p.id AND t.target_language=$3
      LEFT JOIN karigar.order_message_attachment f ON f.message_id=p.id
      LEFT JOIN karigar.order_thread_read v ON v.order_id=p.order_id AND v.account_id=$4
      WHERE p.order_id=$2 AND ($5::bigint IS NULL OR p.id<$5) ORDER BY p.id DESC LIMIT 81`,
      [
        actor,
        order,
        target,
        thread.access === "buyer" ? thread.maker_id : thread.buyer_id,
        before ?? null,
      ],
    );
    const extra = rows.length > 80;
    const messages: ThreadMessage[] = [];
    for (const row of rows.slice(0, 80).reverse()) {
      const source =
        row.source ?? (await sampleLanguageProvider.detect(row.body));
      const needs = row.needs_confirmation ?? mayChangeTerms(row.body);
      const rendering =
        !row.own && !row.status && row.body.trim()
          ? await translate(
              tx,
              row.id,
              row.body,
              source,
              target,
              source !== target &&
                Boolean(row.concern || (needs && !row.confirmation)),
            )
          : null;
      messages.push({
        ...row,
        source,
        needs_confirmation: needs,
        ...(rendering && {
          status: rendering.status,
          provider: rendering.provider,
          rendered: rendering.rendered,
        }),
      });
    }
    return {
      record: {
        id: order,
        title: thread.title,
        role: thread.access,
        maker: thread.maker,
        buyer: thread.buyer,
        state: thread.state,
        kind: thread.kind,
        art: thread.art,
        language: target,
        phone:
          thread.access === "buyer" &&
          ["phone", "mixed"].includes(thread.channel ?? ""),
      },
      messages,
      earlier: extra ? messages[0].id : null,
    };
  });
}

export type OrderThread = NonNullable<
  Awaited<ReturnType<typeof orderConversation>>
>;

export async function processConsentedMessage(
  db: Database,
  actor: string,
  order: string,
  id: string,
  consent: boolean,
  provider: CommunicationInference,
) {
  if (
    !consent ||
    !uuid.test(actor) ||
    !uuid.test(order) ||
    !/^\d{1,18}$/.test(id)
  )
    return false;
  const job = await db.transaction(async (tx) => {
    const thread = await participant(tx, actor, order);
    if (!thread) return null;
    const message = (
      await tx.query<{
        body: string;
        mime: string | null;
        content: Uint8Array | null;
      }>(
        `
      SELECT m.body, f.mime, CASE WHEN f.mime LIKE 'audio/%' THEN f.content END AS content
      FROM karigar.order_messages m LEFT JOIN karigar.order_message_attachment f ON f.message_id=m.id
      WHERE m.id=$1 AND m.order_id=$2 AND m.actor_id=$3`,
        [id, order, actor],
      )
    ).rows[0];
    if (!message || (message.mime && !message.content)) return null;
    await tx.query("SELECT id FROM karigar.accounts WHERE id=$1 FOR UPDATE", [
      actor,
    ]);
    const usage = (
      await tx.query<{ recent: number; attempts: number; active: number }>(
        `SELECT
      count(*) FILTER(WHERE consented_at >= now()-interval '1 hour')::int AS recent,
      count(*) FILTER(WHERE message_id=$2)::int AS attempts,
      count(*) FILTER(WHERE message_id=$2 AND state='pending' AND consented_at >= now()-interval '2 minutes')::int AS active
      FROM karigar.order_inference_attempts WHERE sender_id=$1`,
        [actor, id],
      )
    ).rows[0];
    if (usage.recent >= 12 || usage.attempts >= 3 || usage.active) return null;
    const target = languageFor(
      thread,
      thread.access === "buyer" ? "artisan" : "buyer",
    );
    const record = (
      await tx.query<{ id: string }>(
        `INSERT INTO karigar.order_inference_attempts(message_id,sender_id,provider,target)
      VALUES($1,$2,$3,$4) RETURNING id`,
        [id, actor, provider.name, target],
      )
    ).rows[0];
    await audit(tx, actor, "order.message.provider-consent", record.id);
    return { ...message, target, attempt: record.id };
  });
  if (!job) return false;
  try {
    const raw =
      job.content && job.mime
        ? await provider.transcribe(job.content, job.mime)
        : job.body;
    const rendered = await provider.translate(raw, job.target);
    await db.transaction(async (tx) => {
      if (!(await participant(tx, actor, order))) {
        await tx.query(
          "UPDATE karigar.order_inference_attempts SET state='failed' WHERE id=$1",
          [job.attempt],
        );
        return;
      }
      await tx.query("SELECT id FROM karigar.orders WHERE id=$1 FOR UPDATE", [
        order,
      ]);
      const review = (
        await tx.query<{ kind: string }>(
          "SELECT kind FROM karigar.order_message_review WHERE message_id=$1 ORDER BY id DESC LIMIT 1",
          [id],
        )
      ).rows[0];
      const hold =
        review?.kind === "concern" ||
        ((mayChangeTerms(raw) || rendered.review) &&
          review?.kind !== "confirmation");
      const value = hold ? null : rendered.rendered;
      if (job.content) {
        await tx.query(
          `INSERT INTO karigar.order_audio_transcripts(attempt_id,message_id,language,original,rendered,held_for_review)
          VALUES($1,$2,$3,$4,$5,$6)`,
          [job.attempt, id, rendered.source, raw, value, hold],
        );
      } else {
        await tx.query(
          `INSERT INTO karigar.order_message_language(message_id,source_language,needs_confirmation)
          VALUES($1,$2,$3) ON CONFLICT(message_id) DO UPDATE SET source_language=excluded.source_language,needs_confirmation=excluded.needs_confirmation`,
          [id, rendered.source, hold],
        );
        await tx.query(
          `INSERT INTO karigar.order_message_translation(message_id,target_language,status,provider,rendered)
          VALUES($1,$2,$3,$4,$5) ON CONFLICT(message_id,target_language) DO UPDATE SET
          status=excluded.status,provider=excluded.provider,rendered=excluded.rendered,checked_at=now()`,
          [
            id,
            job.target,
            hold
              ? "review"
              : value
                ? "translated"
                : rendered.source === job.target
                  ? "original"
                  : "unavailable",
            provider.name,
            value,
          ],
        );
      }
      await tx.query(
        "UPDATE karigar.order_inference_attempts SET state='finished' WHERE id=$1",
        [job.attempt],
      );
    });
  } catch {
    await db.query(
      "UPDATE karigar.order_inference_attempts SET state='failed' WHERE id=$1",
      [job.attempt],
    );
  }
  return true;
}
export type Attachment = { mime: string; bytes: Uint8Array };

export function validOrderAttachment({ mime, bytes }: Attachment) {
  if (!bytes.length || bytes.length > 2097152) return false;
  const header = Buffer.from(bytes.subarray(0, 16));
  const match = (offset: number, value: string) =>
    header.subarray(offset, offset + value.length).toString("latin1") === value;
  switch (mime) {
    case "image/png":
      return match(0, "\x89PNG\r\n\x1a\n");
    case "image/jpeg":
      return match(0, "\xff\xd8\xff");
    case "image/webp":
      return match(0, "RIFF") && match(8, "WEBP");
    case "audio/webm":
      return match(0, "\x1a\x45\xdf\xa3");
    case "audio/ogg":
      return match(0, "OggS");
    case "audio/mp4":
      return match(4, "ftyp");
    case "audio/wav":
      return match(0, "RIFF") && match(8, "WAVE");
    default:
      return false;
  }
}

async function insertMessage(
  tx: DatabaseTransaction,
  thread: Thread,
  actor: string,
  body: string,
  source: DetectedLanguage,
  attachment?: Attachment,
) {
  const {
    rows: [{ id }],
  } = await tx.query<{ id: string }>(
    "INSERT INTO karigar.order_messages(order_id,actor_id,body) VALUES ($1,$2,$3) RETURNING id::text",
    [thread.id, actor, body],
  );
  const needs = mayChangeTerms(body);
  await tx.query(
    "INSERT INTO karigar.order_message_language VALUES ($1,$2,$3)",
    [id, source, needs],
  );
  const target = languageFor(
    thread,
    actor === thread.buyer_id ? "artisan" : "buyer",
  );
  await translate(tx, id, body, source, target, needs && source !== target);
  if (attachment)
    await tx.query(
      "INSERT INTO karigar.order_message_attachment(message_id,mime,content) VALUES ($1,$2,$3)",
      [id, attachment.mime, attachment.bytes],
    );
  await audit(tx, actor, "order.message", thread.id);
  return id;
}

export async function sendOrderMessage(
  db: Database,
  actor: string,
  order: string,
  body: string,
  attachment?: Attachment,
  processing?: CommunicationInference,
) {
  if (
    !uuid.test(actor) ||
    !uuid.test(order) ||
    body.length > 1200 ||
    (!body.trim() && !attachment) ||
    (attachment && !validOrderAttachment(attachment))
  )
    return false;
  const original = body.trim()
    ? body
    : attachment?.mime.startsWith("audio/")
      ? "Voice message"
      : "Image attachment";
  const source = body.trim()
    ? await sampleLanguageProvider.detect(original)
    : "und";
  const inserted = await db.transaction(async (tx) => {
    const thread = await participant(tx, actor, order);
    if (!thread) return null;
    return insertMessage(tx, thread, actor, original, source, attachment);
  });
  if (inserted && processing)
    await processConsentedMessage(db, actor, order, inserted, true, processing);
  return Boolean(inserted);
}

export async function orderAttachment(
  db: Database,
  actor: string,
  order: string,
  id: string,
) {
  if (!uuid.test(actor) || !uuid.test(order) || !/^\d{1,18}$/.test(id))
    return null;
  return db.transaction(async (tx) => {
    if (!(await participant(tx, actor, order))) return null;
    return (
      (
        await tx.query<{ mime: string; content: Uint8Array }>(
          `
      SELECT f.mime,f.content FROM karigar.order_message_attachment f JOIN karigar.order_messages m ON m.id=f.message_id
      WHERE m.id=$1 AND m.order_id=$2`,
          [id, order],
        )
      ).rows[0] ?? null
    );
  });
}

export async function acknowledgeOrder(
  db: Database,
  actor: string,
  order: string,
  id: string,
) {
  if (!uuid.test(actor) || !uuid.test(order) || !/^\d{1,18}$/.test(id))
    return false;
  return db.transaction(async (tx) => {
    if (!(await participant(tx, actor, order))) return false;
    const inserted = await tx.query(
      `INSERT INTO karigar.order_thread_read(order_id,account_id,last_message_id)
      SELECT order_id,$2,id FROM karigar.order_messages WHERE order_id=$1 AND id=$3
      ON CONFLICT(order_id,account_id) DO UPDATE SET last_message_id=excluded.last_message_id,read_at=now()
        WHERE order_thread_read.last_message_id<excluded.last_message_id RETURNING read_at`,
      [order, actor, id],
    );
    if (inserted.rows.length)
      await tx.query(
        `UPDATE karigar.notifications n SET read_at=now()
      WHERE recipient=$1 AND entity='order' AND kind='message' AND target=$2 AND read_at IS NULL
      AND n.created_at<=(SELECT created_at FROM karigar.order_messages WHERE id=$3)`,
        [actor, order, id],
      );
    return true;
  });
}

export async function updateCommunicationLanguage(
  db: Database,
  actor: string,
  language: unknown,
) {
  if (!uuid.test(actor) || !isMessageLanguage(language)) return false;
  const result = await db.query(
    "UPDATE karigar.accounts SET communication_language=$2 WHERE id=$1 AND NOT disabled AND role IN ('buyer','artisan') RETURNING id",
    [actor, language],
  );
  return Boolean(result.rows.length);
}

export type MessageAction =
  "translate" | "concern" | "confirm" | "relay" | "retry" | "respond";
export async function orderMessageAction(
  db: Database,
  actor: string,
  order: string,
  id: string,
  action: MessageAction,
  detail: string,
) {
  if (
    !uuid.test(actor) ||
    !uuid.test(order) ||
    !/^\d{1,18}$/.test(id) ||
    detail.length > 1200
  )
    return false;
  return db.transaction(async (tx) => {
    const thread = await participant(tx, actor, order);
    if (!thread) return false;
    await tx.query("SELECT id FROM karigar.orders WHERE id=$1 FOR UPDATE", [
      order,
    ]);
    const msg = (
      await tx.query<{
        actor_id: string;
        body: string;
        source: DetectedLanguage | null;
      }>(
        `
      SELECT m.actor_id,m.body,l.source_language AS source FROM karigar.order_messages m
      LEFT JOIN karigar.order_message_language l ON l.message_id=m.id WHERE m.id=$1 AND m.order_id=$2`,
        [id, order],
      )
    ).rows[0];
    if (!msg) return false;
    const own = msg.actor_id === actor;
    const source =
      msg.source ?? (await sampleLanguageProvider.detect(msg.body));
    const review = (
      await tx.query<{ kind: string; detail: string }>(
        "SELECT kind,detail FROM karigar.order_message_review WHERE message_id=$1 ORDER BY id DESC LIMIT 1",
        [id],
      )
    ).rows[0];
    if (action === "translate") {
      const target = languageFor(thread, thread.access);
      const existing = await tx.query(
        `SELECT 1 FROM karigar.order_message_translation
        WHERE message_id=$1 AND target_language=$2 AND status='translated' AND provider<>'sample-phrasebook'`,
        [id, target],
      );
      if (existing.rows.length) return true;
      await translate(
        tx,
        id,
        msg.body,
        source,
        target,
        source !== target &&
          (review?.kind === "concern" ||
            (mayChangeTerms(msg.body) && review?.kind !== "confirmation")),
      );
    } else if (action === "concern" || action === "confirm") {
      if (
        !detail.trim() ||
        (action === "confirm" && !own) ||
        (action === "concern" && own)
      )
        return false;
      const kind = action === "confirm" ? "confirmation" : "concern";
      await tx.query(
        "INSERT INTO karigar.order_message_review(message_id,actor_id,kind,detail) VALUES ($1,$2,$3,$4)",
        [id, actor, kind, detail],
      );
      if (action === "concern")
        await tx.query(
          "UPDATE karigar.order_message_translation SET rendered=NULL,status='review' WHERE message_id=$1",
          [id],
        );
      else
        await translate(
          tx,
          id,
          msg.body,
          source,
          languageFor(thread, thread.access === "buyer" ? "artisan" : "buyer"),
          false,
        );
      const recipient =
        thread.access === "buyer" ? thread.maker_id : thread.buyer_id;
      if (recipient)
        await notify(
          tx,
          recipient,
          action === "confirm"
            ? "Message wording confirmed"
            : "Translation concern",
          "order",
          order,
        );
      await audit(tx, actor, "order.message." + kind, order);
    } else {
      if (
        !own ||
        thread.access !== "buyer" ||
        !thread.maker_id ||
        !["phone", "mixed"].includes(thread.channel ?? "")
      )
        return false;
      requireDemo();
      const target = languageFor(thread, "artisan");
      const latest = (
        await tx.query<{ attempt: number; state: string }>(
          "SELECT attempt,state FROM karigar.order_voice_relay WHERE message_id=$1 ORDER BY attempt DESC LIMIT 1",
          [id],
        )
      ).rows[0];
      if (action === "respond") {
        if (latest?.state !== "queued") return false;
        const spoken = conversationExamples[1][target];
        const reply = await insertMessage(
          tx,
          thread,
          thread.maker_id,
          spoken,
          target,
        );
        await tx.query(
          "UPDATE karigar.order_voice_relay SET state='responded',response_id=$3 WHERE message_id=$1 AND attempt=$2",
          [id, latest.attempt, reply],
        );
        await tx.query(
          "UPDATE karigar.order_call_jobs SET state='completed',updated_at=now() WHERE message_id=$1 AND attempt=$2",
          [id, latest.attempt],
        );
        await audit(tx, actor, "order.relay.simulated_response", order);
      } else {
        if (
          (action === "relay" && latest) ||
          (action === "retry" &&
            (latest?.state !== "missed" || latest.attempt >= 3))
        )
          return false;
        if (
          review?.kind === "concern" ||
          (mayChangeTerms(msg.body) && review?.kind !== "confirmation")
        )
          return false;
        const translation = await sampleLanguageProvider.translate(
          msg.body,
          source,
          target,
        );
        const rendered = source === target ? msg.body : translation.rendered;
        if (!rendered) return false;
        const attempt = (latest?.attempt ?? 0) + 1;
        const result = await recordDemoOperation(
          tx,
          "telephone",
          "order:" + id + ":" + attempt,
          {
            reference: order,
            scenario: detail === "missed" ? "failure" : "success",
          },
        );
        await tx.query(
          "INSERT INTO karigar.order_voice_relay(message_id,attempt,state,rendered,language) VALUES ($1,$2,$3,$4,$5)",
          [
            id,
            attempt,
            result.outcome === "missed_call" ? "missed" : "queued",
            rendered,
            target,
          ],
        );
        await tx.query(
          "INSERT INTO karigar.order_call_jobs(message_id,attempt,state) VALUES ($1,$2,$3)",
          [id, attempt, result.outcome === "missed_call" ? "missed" : "queued"],
        );
        await audit(tx, actor, "order.relay.simulated_attempt", order);
      }
    }
    return true;
  });
}
