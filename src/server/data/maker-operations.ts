import type { Database } from "./database.ts";
import type { OptionRules } from "../../lib/commerce.ts";
import { randomUUID } from "node:crypto";
import { recordDemoOperation } from "./adapters.ts";
import { audit, requireDemo } from "./database.ts";
import { listingRules } from "./listing-rules.ts";
import { hashPassword, normalizedEmail, secret } from "./identity.ts";
import {
  activeRole,
  fieldEvent,
  makerAccess,
  notify,
  slug,
  useful,
  uuid,
} from "./operations.ts";

export const contactStages = [
  "assigned",
  "contact-attempted",
  "contacted",
  "interested",
  "declined",
  "unreachable",
  "onboarding",
  "closed",
] as const;
export const channels = ["studio", "phone", "mixed"] as const;
export const devices = [
  "unknown",
  "basic-phone",
  "smartphone",
  "desktop",
] as const;
export const interests = ["unknown", "interested", "declined"] as const;
export const offerTypes = [
  "artisan",
  "commission",
  "store",
  "made_for_you",
] as const;

export type MakerDirectoryRow = {
  slug: string;
  name: string;
  region: string;
  selling: boolean;
  stage: string | null;
  account_id: string | null;
};
export async function makerDirectory(db: Database, actor: string) {
  if (!uuid.test(actor)) return [];
  return (
    await db.query<MakerDirectoryRow>(
      `
    SELECT m.slug,m.name,m.account_id,r.name AS region,s.maker_slug IS NOT NULL AS selling,o.stage
    FROM karigar.makers m JOIN karigar.regions r ON r.slug=m.region_slug
    JOIN karigar.accounts a ON a.id=$1 AND NOT disabled
    LEFT JOIN karigar.partnerships s ON s.maker_slug=m.slug
    LEFT JOIN karigar.maker_onboarding o ON o.maker_slug=m.slug
    WHERE a.role='admin' OR a.role='artisan' AND m.account_id=a.id OR a.role='coordinator' AND EXISTS(
      SELECT 1 FROM karigar.assignments x WHERE x.maker_slug=m.slug AND x.coordinator_id=a.id)
    ORDER BY m.name`,
      [actor],
    )
  ).rows;
}

export type ListingRow = {
  slug: string;
  maker_slug: string;
  maker: string;
  piece_slug: string;
  title: string;
  type: string;
  material: string;
  summary: string;
  craft_slug: string;
  published: boolean;
  version: number;
  price_minor: number | null;
  terms: string;
  rules: OptionRules | null;
  stock: boolean | null;
  dimensions: string | null;
  custody_reference: string | null;
};
export type ListingDraft = {
  id: string;
  maker_slug: string;
  listing_slug: string | null;
  title: string;
  type: string;
  material: string;
  description: string;
  price_minor: number | null;
  terms: string;
  dimensions: string | null;
  rules: OptionRules | null;
  state: string;
  created_at: Date;
};
export async function makerDetail(db: Database, actor: string, maker: string) {
  if (!slug.test(maker)) return null;
  return db.transaction(async (tx) => {
    const access = await makerAccess(tx, actor, maker);
    if (!access) return null;
    const profile = (
      await tx.query<{
        name: string;
        biography: string;
        region: string;
        featured: boolean;
        selling: boolean;
        account_id: string | null;
        channel: string | null;
        language: string | null;
        phone: string | null;
        stage: string | null;
        device: string | null;
        preferred_hours: string | null;
        story_interest: string | null;
        selling_interest: string | null;
        note: string | null;
        open_limit: number | null;
      }>(
        `
      SELECT m.name,m.biography,r.name AS region,m.featured,s.maker_slug IS NOT NULL AS selling,m.account_id,v.channel,v.language,v.phone,
      o.stage,o.device,o.preferred_hours,o.story_interest,o.selling_interest,o.note,k.open_limit
      FROM karigar.makers m JOIN karigar.regions r ON r.slug=m.region_slug LEFT JOIN karigar.partnerships s ON s.maker_slug=m.slug
      LEFT JOIN karigar.maker_private v ON v.maker_slug=m.slug LEFT JOIN karigar.maker_onboarding o ON o.maker_slug=m.slug
      LEFT JOIN karigar.commission_capacity k ON k.maker_slug=m.slug WHERE m.slug=$1`,
        [maker],
      )
    ).rows[0];
    const stories = (
      await tx.query<{
        slug: string;
        title: string;
        body: string;
        published: boolean;
        confirmed: boolean;
        origin: string;
      }>(
        `
      SELECT s.slug,s.title,s.body,s.published,s.origin,c.story_slug IS NOT NULL AS confirmed FROM karigar.stories s
      LEFT JOIN karigar.story_confirmations c ON c.story_slug=s.slug WHERE s.maker_slug=$1 ORDER BY s.created_at DESC`,
        [maker],
      )
    ).rows;
    const storyRequests = (
      await tx.query<{
        title: string;
        kind: string;
        body: string;
        created_at: Date;
      }>(
        `
      SELECT s.title,q.kind,q.body,q.created_at FROM karigar.story_requests q JOIN karigar.story_review_tokens t ON t.id=q.token_id
      JOIN karigar.stories s ON s.slug=t.story_slug WHERE s.maker_slug=$1 ORDER BY q.created_at DESC`,
        [maker],
      )
    ).rows;
    const draft = (
      await tx.query<{
        biography: string;
        revision: string;
        approved_at: Date | null;
      }>(
        "SELECT biography,revision,approved_at FROM karigar.profile_drafts WHERE maker_slug=$1",
        [maker],
      )
    ).rows[0];
    const listings = (
      await tx.query<ListingRow>(
        listingSql + " WHERE l.maker_slug=$1 ORDER BY p.title",
        [maker],
      )
    ).rows;
    const drafts = (
      await tx.query<ListingDraft>(
        "SELECT * FROM karigar.listing_drafts WHERE maker_slug=$1 ORDER BY created_at DESC",
        [maker],
      )
    ).rows;
    const crafts = (
      await tx.query<{ slug: string; name: string }>(
        "SELECT c.slug,c.name FROM karigar.maker_crafts x JOIN karigar.crafts c ON c.slug=x.craft_slug WHERE x.maker_slug=$1 ORDER BY c.name",
        [maker],
      )
    ).rows;
    const history = (
      await tx.query<{ kind: string; note: string; created_at: Date }>(
        "SELECT kind,note,created_at FROM karigar.field_events WHERE maker_slug=$1 ORDER BY id DESC LIMIT 40",
        [maker],
      )
    ).rows;
    const contactLeads =
      access === "artisan"
        ? []
        : (
            await tx.query<{ title: string; lead: string }>(
              `
      SELECT s.title,c.private_contact_lead AS lead FROM karigar.contributions c JOIN karigar.stories s ON s.slug=c.story_slug
      LEFT JOIN karigar.outreach_matches o ON o.story_slug=c.story_slug
      WHERE coalesce(o.maker_slug,s.maker_slug)=$1 AND nullif(btrim(c.private_contact_lead),'') IS NOT NULL`,
              [maker],
            )
          ).rows;
    return {
      profile,
      stories,
      storyRequests,
      draft,
      listings,
      drafts,
      crafts,
      history: access === "artisan" ? [] : history,
      contactLeads,
      access,
    };
  });
}

export async function assistedPhone(
  db: Database,
  actor: string,
  maker: string,
  note: string,
  missed: boolean,
) {
  if (!useful(note)) return false;
  return db.transaction(async (tx) => {
    const access = await makerAccess(tx, actor, maker);
    if (access !== "coordinator" && access !== "admin") return false;
    const prefs = (
      await tx.query<{ language: string; channel: string }>(
        "SELECT language,channel FROM karigar.maker_private WHERE maker_slug=$1",
        [maker],
      )
    ).rows[0];
    const result = await recordDemoOperation(tx, "telephone", randomUUID(), {
      reference: maker,
      scenario: missed ? "failure" : "success",
    });
    await fieldEvent(
      tx,
      actor,
      maker,
      null,
      "Demo phone assistance",
      (prefs?.language === "hi" ? "Hindi" : "English") +
        " · " +
        result.outcome.replaceAll("_", " ") +
        " · " +
        note,
    );
    return true;
  });
}

const listingSql = `
  SELECT l.slug,l.maker_slug,m.name AS maker,l.piece_slug,p.title,p.material,p.summary,p.craft_slug,l.type,l.published,
    v.version,v.price_minor,v.terms,o.rules,d.available AS stock,p.dimensions,c.reference AS custody_reference
  FROM karigar.listings l JOIN karigar.pieces p ON p.slug=l.piece_slug JOIN karigar.makers m ON m.slug=l.maker_slug
  JOIN LATERAL (SELECT version,price_minor,terms FROM karigar.listing_versions WHERE listing_slug=l.slug ORDER BY version DESC LIMIT 1) v ON true
  LEFT JOIN karigar.listing_configuration o ON o.listing_slug=l.slug LEFT JOIN karigar.demo_stock d ON d.listing_slug=l.slug
  LEFT JOIN karigar.custody_receipts c ON c.listing_slug=l.slug`;
export async function allListings(db: Database, actor: string) {
  if (!uuid.test(actor)) return [];
  return (
    await db.query<ListingRow>(
      listingSql +
        `
    WHERE EXISTS(SELECT 1 FROM karigar.accounts a WHERE id=$1 AND NOT disabled AND (a.role='admin' OR a.role='artisan' AND m.account_id=a.id))
    ORDER BY p.title`,
      [actor],
    )
  ).rows;
}

export async function onboarding(
  db: Database,
  actor: string,
  maker: string,
  input: {
    stage: string;
    story: string;
    selling: string;
    device: string;
    hours: string;
    note: string;
    phone: string;
    language: string;
    channel: string;
  },
) {
  if (
    !contactStages.some((v) => v === input.stage) ||
    !interests.some((v) => v === input.story) ||
    !interests.some((v) => v === input.selling) ||
    !devices.some((v) => v === input.device) ||
    !channels.some((v) => v === input.channel) ||
    !["en", "hi"].includes(input.language) ||
    input.hours.length > 130 ||
    input.phone.length > 32 ||
    !useful(input.note)
  )
    return false;
  return db.transaction(async (tx) => {
    const access = await makerAccess(tx, actor, maker);
    if (access !== "admin" && access !== "coordinator") return false;
    await tx.query(
      `INSERT INTO karigar.maker_onboarding(maker_slug,stage,story_interest,selling_interest,device,preferred_hours,note)
      VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT(maker_slug) DO UPDATE
      SET stage=excluded.stage,story_interest=excluded.story_interest,selling_interest=excluded.selling_interest,
      device=excluded.device,preferred_hours=excluded.preferred_hours,note=excluded.note,updated_at=now()`,
      [
        maker,
        input.stage,
        input.story,
        input.selling,
        input.device,
        input.hours || null,
        input.note,
      ],
    );
    await tx.query(
      `INSERT INTO karigar.maker_private(maker_slug,phone,language,channel) VALUES ($1,$2,$3,$4)
      ON CONFLICT(maker_slug) DO UPDATE SET phone=excluded.phone,language=excluded.language,channel=excluded.channel`,
      [maker, input.phone || null, input.language, input.channel],
    );
    await fieldEvent(
      tx,
      actor,
      maker,
      null,
      "Onboarding contact",
      input.stage + " · " + input.note,
    );
    return true;
  });
}

export async function provisionMaker(
  db: Database,
  actor: string,
  maker: string,
  emailValue: string,
) {
  const email = normalizedEmail(emailValue);
  if (!email) return false;
  return db.transaction(async (tx) => {
    if ((await makerAccess(tx, actor, maker)) !== "admin") return false;
    const target = (
      await tx.query<{ name: string; account_id: string | null }>(
        "SELECT name,account_id FROM karigar.makers WHERE slug=$1 FOR UPDATE",
        [maker],
      )
    ).rows[0];
    if (!target || target.account_id) return false;
    const hash = await hashPassword(secret());
    const row = (
      await tx.query<{ id: string }>(
        `
      INSERT INTO karigar.accounts(email,display_name,password_hash,role) VALUES ($1,$2,$3,'artisan')
      ON CONFLICT(email) DO NOTHING RETURNING id`,
        [email, target.name, hash],
      )
    ).rows[0];
    if (!row) return false;
    await tx.query("UPDATE karigar.makers SET account_id=$2 WHERE slug=$1", [
      maker,
      row.id,
    ]);
    await fieldEvent(
      tx,
      actor,
      maker,
      null,
      "Studio access created",
      "Demo artisan account provisioned",
    );
    return true;
  });
}

export async function profileDraft(
  db: Database,
  actor: string,
  maker: string,
  biography: string,
) {
  if (!useful(biography)) return false;
  return db.transaction(async (tx) => {
    if (!(await makerAccess(tx, actor, maker))) return false;
    await tx.query(
      `INSERT INTO karigar.profile_drafts(maker_slug,biography,editor_id) VALUES ($1,$2,$3)
      ON CONFLICT(maker_slug) DO UPDATE SET biography=excluded.biography,editor_id=excluded.editor_id,revision=gen_random_uuid(),approved_at=NULL`,
      [maker, biography, actor],
    );
    await audit(tx, actor, "maker.profile-drafted", maker);
    return true;
  });
}

export async function storyDraft(
  db: Database,
  actor: string,
  maker: string,
  title: string,
  body: string,
  craft: string,
) {
  if (!useful(title, 120) || !useful(body, 2000) || !slug.test(craft))
    return false;
  return db.transaction(async (tx) => {
    if (!(await makerAccess(tx, actor, maker))) return false;
    const story = "maker-story-" + randomUUID();
    const result = await tx.query(
      `INSERT INTO karigar.stories(slug,maker_slug,craft_slug,region_slug,title,body,attribution,origin,subject)
      SELECT $3,m.slug,x.craft_slug,m.region_slug,$4,$5,m.name,'maker','maker' FROM karigar.makers m
      JOIN karigar.maker_crafts x ON x.maker_slug=m.slug AND x.craft_slug=$2 WHERE m.slug=$1 RETURNING slug`,
      [maker, craft, story, title, body],
    );
    if (!result.rows.length) return false;
    await audit(tx, actor, "maker.story-drafted", story);
    return true;
  });
}

export async function makerConsent(
  db: Database,
  actor: string,
  maker: string,
  kind: string,
  subject: string,
) {
  if (!["profile", "story", "selling"].includes(kind)) return false;
  return db.transaction(async (tx) => {
    if ((await makerAccess(tx, actor, maker)) !== "artisan") return false;
    if (kind === "profile") {
      if (!uuid.test(subject)) return false;
      const result = await tx.query<{ biography: string }>(
        `UPDATE karigar.profile_drafts SET approved_at=now()
        WHERE maker_slug=$1 AND revision=$2 AND approved_at IS NULL RETURNING biography`,
        [maker, subject],
      );
      if (!result.rows.length) return false;
      await tx.query(
        "UPDATE karigar.makers SET biography=$2,featured=true WHERE slug=$1",
        [maker, result.rows[0].biography],
      );
    } else if (kind === "story") {
      const written = (
        await tx.query(
          "SELECT 1 FROM karigar.stories WHERE maker_slug=$1 AND slug=$2 FOR UPDATE",
          [maker, subject],
        )
      ).rows[0];
      if (!written) return false;
      await tx.query(
        "INSERT INTO karigar.story_confirmations(story_slug,confirmed_at) VALUES ($1,now()) ON CONFLICT DO NOTHING",
        [subject],
      );
      // The maker confirms their own story. Community story publication stays with discovery.
      await tx.query(
        "UPDATE karigar.stories SET published=true WHERE slug=$1 AND origin='maker'",
        [subject],
      );
      await tx.query("UPDATE karigar.makers SET featured=true WHERE slug=$1", [
        maker,
      ]);
    } else {
      const result = await tx.query(
        "INSERT INTO karigar.partnerships(maker_slug,approved_at) VALUES ($1,now()) ON CONFLICT DO NOTHING RETURNING maker_slug",
        [maker],
      );
      if (!result.rows.length) return false;
      subject = maker;
    }
    await tx.query(
      "INSERT INTO karigar.maker_consents(maker_slug,actor_id,kind,subject) VALUES ($1,$2,$3,$4)",
      [maker, actor, kind, subject],
    );
    await audit(tx, actor, "maker." + kind + "-confirmed", subject);
    return true;
  });
}

type ListingInput = {
  existing: string;
  craft: string;
  title: string;
  material: string;
  description: string;
  type: string;
  price: number | null;
  terms: string;
  dimensions?: string;
  rules?: unknown;
};
export async function draftListing(
  db: Database,
  actor: string,
  maker: string,
  input: ListingInput,
) {
  if (
    !useful(input.title, 120) ||
    !useful(input.material, 140) ||
    !useful(input.description) ||
    !useful(input.terms) ||
    !offerTypes.some((v) => v === input.type) ||
    (input.dimensions?.length ?? 0) > 100 ||
    (input.rules != null && input.type !== "made_for_you") ||
    (input.type === "commission"
      ? input.price !== null
      : input.price === null ||
        !Number.isSafeInteger(input.price) ||
        input.price <= 0 ||
        input.price > 100000000)
  )
    return false;
  return db.transaction(async (tx) => {
    if (!(await makerAccess(tx, actor, maker))) return false;
    const existing = input.existing
      ? (
          await tx.query<ListingRow>(
            listingSql + " WHERE l.slug=$1 AND l.maker_slug=$2",
            [input.existing, maker],
          )
        ).rows[0]
      : null;
    if (
      (input.existing && !existing) ||
      (existing && existing.type !== input.type) ||
      (!existing && input.type === "store" && !input.dimensions?.trim())
    )
      return false;
    const rules =
      input.rules == null ? null : listingRules(input.rules, input.price!);
    if (
      input.type === "made_for_you" &&
      (!listingRules(rules ?? existing?.rules, input.price!) ||
        (input.rules != null && !rules))
    )
      return false;
    const craft = existing?.craft_slug ?? input.craft;
    if (
      !(
        await tx.query(
          "SELECT 1 FROM karigar.maker_crafts WHERE maker_slug=$1 AND craft_slug=$2",
          [maker, craft],
        )
      ).rows.length
    )
      return false;
    const result = (
      await tx.query<{ id: string }>(
        `
      INSERT INTO karigar.listing_drafts(maker_slug,listing_slug,base_version,craft_slug,title,material,description,type,price_minor,terms,authored_by,dimensions,rules)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING id`,
        [
          maker,
          existing?.slug ?? null,
          existing?.version ?? null,
          craft,
          input.title,
          input.material,
          input.description,
          input.type,
          input.price,
          input.terms,
          actor,
          input.dimensions?.trim() || null,
          rules ? JSON.stringify(rules) : null,
        ],
      )
    ).rows[0];
    const owner = (
      await tx.query<{ account_id: string | null }>(
        "SELECT account_id FROM karigar.makers WHERE slug=$1",
        [maker],
      )
    ).rows[0].account_id;
    if (owner && owner !== actor)
      await notify(
        tx,
        owner,
        "Listing draft ready for maker review",
        "maker",
        maker,
      );
    await audit(tx, actor, "listing.drafted", result.id);
    return true;
  });
}

export async function decideListing(
  db: Database,
  actor: string,
  maker: string,
  id: string,
  accept: boolean,
) {
  if (!uuid.test(id)) return false;
  return db.transaction(async (tx) => {
    if ((await makerAccess(tx, actor, maker)) !== "artisan") return false;
    const draft = (
      await tx.query<
        ListingDraft & { base_version: number | null; craft_slug: string }
      >(
        `
      SELECT * FROM karigar.listing_drafts WHERE id=$1 AND maker_slug=$2 AND state='pending' FOR UPDATE`,
        [id, maker],
      )
    ).rows[0];
    if (!draft) return false;
    if (!accept) {
      await tx.query(
        "UPDATE karigar.listing_drafts SET state='declined' WHERE id=$1",
        [id],
      );
      await audit(tx, actor, "listing.declined", id);
      return true;
    }
    if (
      !(
        await tx.query(
          "SELECT 1 FROM karigar.partnerships WHERE maker_slug=$1",
          [maker],
        )
      ).rows.length
    )
      return false;
    let listing = draft.listing_slug;
    let version = 1;
    if (listing) {
      await tx.query(
        "SELECT 1 FROM karigar.listings WHERE slug=$1 FOR UPDATE",
        [listing],
      );
      const current = (
        await tx.query<ListingRow>(
          listingSql + " WHERE l.maker_slug=$1 AND l.slug=$2",
          [maker, listing],
        )
      ).rows[0];
      if (!current || current.version !== draft.base_version) return false;
      version = current.version + 1;
      await tx.query(
        "UPDATE karigar.pieces SET title=$2,material=$3,summary=$4,dimensions=COALESCE($5,dimensions) WHERE slug=$1",
        [
          current.piece_slug,
          draft.title,
          draft.material,
          draft.description,
          draft.dimensions,
        ],
      );
    } else {
      listing = "artwork-" + id;
      await tx.query(
        "INSERT INTO karigar.pieces(slug,maker_slug,craft_slug,title,material,summary,dimensions) VALUES ($1,$2,$3,$4,$5,$6,$7)",
        [
          listing,
          maker,
          draft.craft_slug,
          draft.title,
          draft.material,
          draft.description,
          draft.dimensions,
        ],
      );
      await tx.query(
        "INSERT INTO karigar.listings(slug,piece_slug,maker_slug,type,published) VALUES ($1,$1,$2,$3,$4)",
        [listing, maker, draft.type, draft.type !== "store"],
      );
    }
    if (draft.type === "commission")
      await tx.query(
        `
      INSERT INTO karigar.commission_capacity(maker_slug,approved_by,approved_at,open_limit)
      VALUES ($1,$2,now(),1) ON CONFLICT DO NOTHING`,
        [maker, actor],
      );
    await tx.query(
      "INSERT INTO karigar.listing_versions(listing_slug,version,price_minor,terms,approved_at) VALUES ($1,$2,$3,$4,now())",
      [listing, version, draft.price_minor, draft.terms],
    );
    if (draft.type === "made_for_you" && draft.rules) {
      const values = [listing, actor, JSON.stringify(draft.rules)];
      if (version === 1)
        await tx.query(
          "INSERT INTO karigar.option_sets(listing_slug,approved_by,approved_at,rules) VALUES ($1,$2,now(),$3)",
          values,
        );
      else
        await tx.query(
          "INSERT INTO karigar.configuration_versions(listing_slug,approved_by,rules,version) VALUES ($1,$2,$3,$4)",
          [...values, version],
        );
    }
    await tx.query("UPDATE karigar.makers SET featured=true WHERE slug=$1", [
      maker,
    ]);
    await tx.query(
      "UPDATE karigar.listing_drafts SET state='published',listing_slug=$2 WHERE id=$1",
      [id, listing],
    );
    await tx.query(
      "INSERT INTO karigar.maker_consents(maker_slug,actor_id,kind,subject) VALUES ($1,$2,'listing',$3)",
      [maker, actor, listing + " v" + version],
    );
    await audit(tx, actor, "listing.approved", listing);
    return true;
  });
}

export async function listingAvailability(
  db: Database,
  actor: string,
  maker: string,
  listing: string,
  available: boolean,
) {
  return db.transaction(async (tx) => {
    if ((await makerAccess(tx, actor, maker)) !== "artisan") return false;
    if (
      available &&
      !(
        await tx.query(
          "SELECT 1 FROM karigar.partnerships WHERE maker_slug=$1",
          [maker],
        )
      ).rows.length
    )
      return false;
    const changed = await tx.query(
      `UPDATE karigar.listings l SET published=$3 WHERE l.slug=$1 AND l.maker_slug=$2 AND (
        NOT $3 OR l.type<>'store' OR EXISTS (
          SELECT 1 FROM karigar.demo_stock s JOIN karigar.custody_receipts c USING(listing_slug) WHERE s.listing_slug=l.slug AND s.available
        )
      ) RETURNING l.slug`,
      [listing, maker, available],
    );
    if (!changed.rows.length) return false;
    await audit(
      tx,
      actor,
      available ? "listing.resumed" : "listing.paused",
      listing,
    );
    return true;
  });
}

export async function receiveStoreArtwork(
  db: Database,
  actor: string,
  maker: string,
  listing: string,
  reference: string,
  condition: string,
) {
  requireDemo();
  if (
    !slug.test(listing) ||
    !/^[A-Za-z0-9][A-Za-z0-9-]{2,69}$/.test(reference) ||
    !useful(condition, 500)
  )
    return false;
  return db.transaction(async (tx) => {
    if ((await makerAccess(tx, actor, maker)) !== "admin") return false;
    const found = (
      await tx.query<{ account_id: string | null }>(
        `
      SELECT m.account_id FROM karigar.listings l JOIN karigar.makers m ON m.slug=l.maker_slug
      WHERE l.slug=$1 AND l.maker_slug=$2 AND l.type='store' AND EXISTS (
        SELECT 1 FROM karigar.listing_versions WHERE listing_slug=l.slug
      ) FOR UPDATE OF l`,
        [listing, maker],
      )
    ).rows[0];
    if (!found) return false;
    const reserved = await tx.query(
      "SELECT 1 FROM karigar.custody_receipts WHERE listing_slug=$1 OR reference=$2",
      [listing, reference],
    );
    if (reserved.rows.length) return false;
    await tx.query(
      "INSERT INTO karigar.demo_stock(listing_slug,received_at,available) VALUES ($1,now(),true)",
      [listing],
    );
    await tx.query(
      "INSERT INTO karigar.custody_receipts(listing_slug,condition_note,reference,recorded_by) VALUES ($1,$2,$3,$4)",
      [listing, condition.trim(), reference, actor],
    );
    if (found.account_id)
      await notify(
        tx,
        found.account_id,
        "Store custody recorded",
        "maker",
        maker,
      );
    await audit(tx, actor, "listing.custody_received", listing);
    return true;
  });
}

export async function commissionLimit(
  db: Database,
  actor: string,
  maker: string,
  limit: number,
) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 40) return false;
  return db.transaction(async (tx) => {
    if ((await makerAccess(tx, actor, maker)) !== "artisan") return false;
    const changed = await tx.query(
      `INSERT INTO karigar.commission_capacity(maker_slug,approved_by,approved_at,open_limit)
      SELECT $1,$2,now(),$3 WHERE EXISTS (SELECT 1 FROM karigar.listings WHERE maker_slug=$1 AND type='commission')
      ON CONFLICT(maker_slug) DO UPDATE SET approved_by=excluded.approved_by,approved_at=now(),open_limit=excluded.open_limit RETURNING maker_slug`,
      [maker, actor, limit],
    );
    if (!changed.rows.length) return false;
    await audit(tx, actor, "maker.capacity", maker);
    return true;
  });
}

export async function saveArtwork(
  db: Database,
  actor: string,
  listing: string,
  save: boolean,
) {
  if (!slug.test(listing)) return false;
  return db.transaction(async (tx) => {
    if ((await activeRole(tx, actor)) !== "buyer") return false;
    if (save)
      await tx.query(
        "INSERT INTO karigar.saved_artwork SELECT $1,slug,now() FROM catalogue.listings WHERE slug=$2 ON CONFLICT DO NOTHING",
        [actor, listing],
      );
    else
      await tx.query(
        "DELETE FROM karigar.saved_artwork WHERE buyer_id=$1 AND listing_slug=$2",
        [actor, listing],
      );
    return true;
  });
}

export async function recordOutreachMatch(
  db: Database,
  actor: string,
  story: string,
  maker: string,
  reason: string,
) {
  if (!useful(reason)) return false;
  return db.transaction(async (tx) => {
    if ((await activeRole(tx, actor)) !== "admin") return false;
    const result = await tx.query(
      `INSERT INTO karigar.outreach_matches(story_slug,maker_slug,reason,actor_id)
      SELECT c.story_slug,m.slug,$3,$4 FROM karigar.contributions c JOIN karigar.makers m ON m.slug=$2 WHERE c.story_slug=$1
      ON CONFLICT (story_slug) DO UPDATE SET maker_slug=excluded.maker_slug,reason=excluded.reason,actor_id=excluded.actor_id
      RETURNING story_slug`,
      [story, maker, reason, actor],
    );
    if (!result.rows.length) return false;
    await fieldEvent(tx, actor, maker, null, "Outreach match reviewed", reason);
    return true;
  });
}
