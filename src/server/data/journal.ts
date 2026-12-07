import { randomUUID } from "node:crypto";
import type { Database, DatabaseTransaction } from "./database.ts";
import { asActor, audit } from "./database.ts";
import type { Actor } from "./identity.ts";

export const signalKinds = [
  "reaction",
  "save",
  "learn",
  "buy_interest",
] as const;
export type Signal = (typeof signalKinds)[number];
export const reportReasons = [
  "accuracy",
  "rights",
  "privacy",
  "other",
] as const;
type Comment = {
  id: string;
  attribution: string;
  body: string;
  created_at: Date;
};

export async function savedStorySlugs(db: Database, buyer: Actor) {
  return asActor(db, buyer.id, async (tx) => {
    const { rows } = await tx.query<{ story_slug: string }>(
      "SELECT story_slug FROM karigar.story_signals WHERE kind='save'",
    );
    return new Set(rows.map(({ story_slug }) => story_slug));
  });
}

export async function storyDiscussion(
  db: Database,
  slug: string,
  actor: Actor | null,
) {
  return asActor(db, actor?.id ?? null, async (tx) => {
    const comments = await tx.query<Comment>(
      "SELECT id,attribution,body,created_at FROM catalogue.comments WHERE story_slug=$1 ORDER BY created_at,id",
      [slug],
    );
    const reactions = await tx.query<{ count: number }>(
      "SELECT count FROM catalogue.reactions WHERE story_slug=$1",
      [slug],
    );
    const own = await tx.query<{ kind: Signal }>(
      "SELECT kind FROM karigar.story_signals WHERE story_slug=$1",
      [slug],
    );
    return {
      comments: comments.rows,
      reactionCount: reactions.rows[0]?.count ?? 0,
      ownSignals: new Set(own.rows.map(({ kind }) => kind)),
    };
  });
}

async function verifiedBuyer(tx: DatabaseTransaction, actor: Actor) {
  if (actor.role !== "buyer") return null;
  const result = await tx.query<{ display_name: string }>(
    "SELECT display_name FROM karigar.accounts WHERE id=$1 AND role='buyer' AND NOT disabled FOR SHARE",
    [actor.id],
  );
  return result.rows[0] ?? null;
}

export async function updateStory(
  db: Database,
  actor: Actor,
  slug: string,
  command:
    | { type: "signal"; kind: string; active: boolean }
    | { type: "comment"; body: string }
    | { type: "report"; reason: string; body: string },
) {
  return db.transaction(async (tx) => {
    const buyer = await verifiedBuyer(tx, actor);
    if (!buyer) return false;
    const { rows } = await tx.query(
      "SELECT slug FROM catalogue.stories WHERE slug=$1",
      [slug],
    );
    if (!rows.length) return false;
    if (command.type === "signal") {
      if (!signalKinds.some((kind) => kind === command.kind)) return false;
      if (
        command.kind === "buy_interest" &&
        !(
          await tx.query(
            "SELECT 1 FROM catalogue.story_links WHERE story_slug=$1 LIMIT 1",
            [slug],
          )
        ).rows.length
      )
        return false;
      const args = [slug, actor.id, command.kind];
      const change = command.active
        ? await tx.query(
            "INSERT INTO karigar.story_signals VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING kind",
            args,
          )
        : await tx.query(
            "DELETE FROM karigar.story_signals WHERE story_slug=$1 AND buyer_id=$2 AND kind=$3 RETURNING kind",
            args,
          );
      if (change.rows.length)
        await audit(
          tx,
          actor.id,
          command.active ? "story.signal_added" : "story.signal_removed",
          slug,
        );
      return true;
    }
    const body = command.body.trim();
    if (body.length > 600) return false;
    if (command.type === "comment") {
      if (!body) return false;
      await tx.query(
        "INSERT INTO karigar.story_comments(story_slug,buyer_id,attribution,body) VALUES($1,$2,$3,$4)",
        [slug, actor.id, buyer.display_name, body],
      );
    } else {
      if (!reportReasons.some((reason) => reason === command.reason))
        return false;
      await tx.query(
        `INSERT INTO karigar.story_reports(story_slug,buyer_id,reason,details) VALUES($1,$2,$3,$4)
        ON CONFLICT(story_slug,buyer_id) DO UPDATE SET reason=excluded.reason,details=excluded.details,created_at=now()`,
        [slug, actor.id, command.reason, body || null],
      );
    }
    await audit(tx, actor.id, "story." + command.type, slug);
    return true;
  });
}

const photoRights = ["original", "permission", "licensed"] as const;
export const maxPhotoSize = 2 * 1024 * 1024;
type Photo = { bytes: Buffer; mime: string; alt: string };
type Contribution = {
  title: string;
  body: string;
  maker: string;
  craft: string;
  region: string;
  makerCredit: string;
  location: string;
  makerSource: string;
  relationship: string;
  contact: string;
  rights: string;
  photoCredit: string;
  rightsNotes: string;
  publicationConsent: boolean;
  photo: Photo | null;
};

export function validStoryPhoto(photo: Photo) {
  const { bytes, mime, alt } = photo;
  if (
    bytes.length <= 12 ||
    bytes.length > maxPhotoSize ||
    !alt.trim() ||
    alt.trim().length > 160
  )
    return false;
  if (mime === "image/png")
    return bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a";
  if (mime === "image/jpeg")
    return bytes.subarray(0, 3).toString("hex") === "ffd8ff";
  return (
    mime === "image/webp" &&
    bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.toString("ascii", 8, 12) === "WEBP"
  );
}

export async function submitContribution(
  db: Database,
  actor: Actor,
  data: Contribution,
) {
  const {
    title,
    body,
    maker,
    craft,
    region,
    makerCredit,
    location,
    makerSource,
    relationship,
    contact,
    rights,
    photoCredit,
    rightsNotes,
    publicationConsent,
    photo,
  } = data;
  if (
    !publicationConsent ||
    !title ||
    title.length > 100 ||
    body.length < 25 ||
    body.length > 3200 ||
    [maker, craft, region, makerCredit, location, photoCredit].some(
      (value) => value.length > 100,
    ) ||
    [makerSource, relationship, contact, rightsNotes].some(
      (value) => value.length > 600,
    ) ||
    (photo &&
      (!validStoryPhoto(photo) ||
        !photoRights.some((choice) => choice === rights) ||
        !rightsNotes ||
        (rights !== "original" && !photoCredit)))
  )
    return null;
  const slug = "community-" + randomUUID();
  return db.transaction(async (tx) => {
    const buyer = await verifiedBuyer(tx, actor);
    if (!buyer) return null;
    const {
      rows: [references],
    } = await tx.query<{ valid: boolean }>(
      `SELECT
      ($1::text IS NULL OR EXISTS (
        SELECT 1 FROM catalogue.makers WHERE slug=$1 AND ($2::text IS NULL OR $2=ANY(crafts))))
      AND ($2::text IS NULL OR EXISTS (SELECT 1 FROM catalogue.crafts WHERE slug=$2))
      AND ($3::text IS NULL OR EXISTS (SELECT 1 FROM catalogue.regions WHERE slug=$3)) AS valid`,
      [maker || null, craft || null, region || null],
    );
    if (!references.valid) return null;
    await tx.query(
      `INSERT INTO karigar.stories
      (slug,title,body,maker_slug,craft_slug,region_slug,attribution,origin,published,illustrative,format,
        maker_credit,location_context,public_maker_source)
      VALUES($1,$2,$3,$4,$5,$6,$7,'community',true,true,$8,$9,$10,$11)`,
      [
        slug,
        title,
        body,
        maker || null,
        craft || null,
        region || null,
        buyer.display_name,
        photo ? "mixed" : "article",
        makerCredit || null,
        location || null,
        makerSource || null,
      ],
    );
    await tx.query(
      `INSERT INTO karigar.contributions(story_slug,contributor_id,private_contact_lead,provenance,relationship_context)
      VALUES($1,$2,$3,$4,$5)`,
      [
        slug,
        actor.id,
        contact || null,
        photo ? rights + ": " + rightsNotes : "Contributor text",
        relationship || null,
      ],
    );
    if (photo) {
      const credit = photoCredit || buyer.display_name;
      await tx.query(
        `INSERT INTO karigar.media
      (slug,story_slug,mime,content,alt,provenance,license,visibility,illustrative,caption,caption_hi)
      VALUES($1,$2,$3,$4,$5,'Contributor-supplied demo image',$6,'public',true,$7,$8)`,
        [
          slug + "-photo",
          slug,
          photo.mime,
          photo.bytes,
          photo.alt.trim(),
          rights,
          "DEMO · Image credit: " + credit,
          "डेमो · तस्वीर का श्रेय: " + credit,
        ],
      );
    }
    await audit(tx, actor.id, "story.contributed_demo", slug);
    return slug;
  });
}
