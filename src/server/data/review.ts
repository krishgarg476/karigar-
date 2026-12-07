import type { Database, DatabaseTransaction } from "./database.ts";
import { audit } from "./database.ts";
import { digest, isSecret, secret } from "./identity.ts";

const requestKinds = ["correction", "addition", "removal"] as const;
type ReviewStory = {
  id: string;
  slug: string;
  title: string;
  body: string;
  maker: string;
  illustrative: boolean;
};

export async function issueReview(
  db: Database,
  story: string,
  operator?: string,
) {
  const token = secret();
  await db.transaction(async (tx) => {
    const result = await tx.query<{ id: string }>(
      `INSERT INTO karigar.story_review_tokens(digest,story_slug,expires_at)
      SELECT $1,s.slug, now() + interval '7 days' FROM karigar.stories s
      WHERE s.slug=$2 AND NOT EXISTS (SELECT 1 FROM karigar.partnerships p WHERE p.maker_slug=s.maker_slug)
      AND ($3::uuid IS NULL OR EXISTS (
        SELECT 1 FROM karigar.accounts a WHERE a.id=$3 AND NOT a.disabled AND (
          a.role='admin' OR a.role='coordinator' AND EXISTS(
            SELECT 1 FROM karigar.assignments x WHERE x.coordinator_id=a.id AND x.maker_slug=s.maker_slug))))
      RETURNING id`,
      [digest(token), story, operator ?? null],
    );
    if (!result.rows.length)
      throw new Error("The story must belong to a story-only maker.");
    await audit(
      tx,
      operator ?? null,
      "story_review.issued_local",
      result.rows[0].id,
    );
  });
  return token;
}

export async function revokeReview(db: Database, token: string) {
  if (!isSecret(token)) return false;
  return db.transaction(async (tx) => {
    const result = await tx.query<{ id: string }>(
      `UPDATE karigar.story_review_tokens SET revoked_at=now()
      WHERE digest=$1 AND revoked_at IS NULL RETURNING id`,
      [digest(token)],
    );
    if (!result.rows.length) return false;
    await audit(tx, null, "story_review.revoked_local", result.rows[0].id);
    return true;
  });
}

async function scopedStory(tx: DatabaseTransaction, token: string) {
  const {
    rows: [story],
  } = await tx.query<ReviewStory>(
    `
    SELECT t.id,s.slug,s.title,s.body,m.name AS maker,s.illustrative
    FROM karigar.story_review_tokens t JOIN karigar.stories s ON s.slug=t.story_slug
    JOIN karigar.makers m ON m.slug=s.maker_slug
    WHERE t.digest=$1 AND t.revoked_at IS NULL AND t.expires_at>now()
    FOR SHARE OF t`,
    [digest(token)],
  );
  return story;
}

export async function readReview(db: Database, token: string) {
  if (!isSecret(token)) return null;
  return db.transaction(async (tx) => {
    const story = await scopedStory(tx, token);
    if (!story) return null;
    const media = await tx.query<{ slug: string; alt: string }>(
      `
      SELECT slug,alt FROM karigar.media WHERE story_slug=$1 AND visibility IN ('public','review') ORDER BY slug`,
      [story.slug],
    );
    return {
      title: story.title,
      body: story.body,
      maker: story.maker,
      illustrative: story.illustrative,
      media: media.rows,
    };
  });
}

export async function readReviewMedia(
  db: Database,
  token: string,
  slug: string,
) {
  if (!isSecret(token)) return null;
  return db.transaction(async (tx) => {
    const story = await scopedStory(tx, token);
    if (!story) return null;
    const result = await tx.query<{ mime: string; content: Uint8Array }>(
      `
      SELECT mime,content FROM karigar.media WHERE story_slug=$1 AND slug=$2 AND visibility IN ('public','review')`,
      [story.slug, slug],
    );
    return result.rows[0] ?? null;
  });
}

export async function submitReview(
  db: Database,
  token: string,
  kind: string,
  message: string,
) {
  const body = message.trim();
  if (
    !isSecret(token) ||
    !body ||
    body.length > 2000 ||
    !requestKinds.some((value) => value === kind)
  )
    return false;
  return db.transaction(async (tx) => {
    const story = await scopedStory(tx, token);
    if (!story) return false;
    const result = await tx.query<{ id: string }>(
      `
      INSERT INTO karigar.story_requests(token_id,kind,body) VALUES ($1,$2,$3) RETURNING id`,
      [story.id, kind, body],
    );
    await audit(tx, null, "story_review." + kind, result.rows[0].id);
    return true;
  });
}
