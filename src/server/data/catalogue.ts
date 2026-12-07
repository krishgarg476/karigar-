import type { Database } from "./database.ts";
import { asActor } from "./database.ts";
import type { Actor } from "./identity.ts";

export type Maker = {
  slug: string;
  name: string;
  biography: string;
  region: string;
  region_slug: string;
  illustrative: boolean;
  partner: boolean;
  crafts: string[];
};
export type Story = {
  slug: string;
  title: string;
  body: string;
  attribution: string;
  origin: "community" | "maker" | "karigar";
  illustrative: boolean;
  region_slug: string | null;
  maker_slug: string | null;
  craft_slug: string | null;
  maker_confirmed: boolean;
  subject: string;
  format: string;
  created_at: Date;
  maker_credit: string | null;
  location_context: string | null;
  public_maker_source: string | null;
};
export type Listing = {
  slug: string;
  type: "store" | "artisan" | "made_for_you" | "commission";
  piece_slug: string;
  title: string;
  summary: string;
  material: string;
  dimensions: string | null;
  maker_slug: string;
  maker: string;
  region_slug: string;
  craft_slug: string;
  illustrative: boolean;
  price_minor: number | null;
  terms: string;
  version: number;
  demo_stock_available: boolean | null;
};
export type MediaMetadata = {
  slug: string;
  story_slug: string | null;
  piece_slug: string | null;
  mime: string;
  alt: string;
  provenance: string;
  license: string;
  illustrative: boolean;
  maker_slug: string | null;
  asset_path: string | null;
  width: number | null;
  height: number | null;
  caption: string | null;
  caption_hi: string | null;
  alt_hi: string | null;
};

export async function publicCatalogue(db: Database) {
  return asActor(db, null, async (tx) => {
    const crafts = await tx.query<{
      slug: string;
      name: string;
      summary: string;
    }>("SELECT * FROM catalogue.crafts ORDER BY slug");
    const makers = await tx.query<Maker>(
      "SELECT * FROM catalogue.makers ORDER BY slug",
    );
    const stories = await tx.query<Story>(
      "SELECT * FROM catalogue.stories ORDER BY slug",
    );
    const listings = await tx.query<Listing>(
      "SELECT * FROM catalogue.listings ORDER BY slug",
    );
    const media = await tx.query<MediaMetadata>(
      "SELECT * FROM catalogue.media ORDER BY slug",
    );
    const links = await tx.query<{
      story_slug: string;
      piece_slug: string;
      listing_slug: string;
    }>("SELECT * FROM catalogue.story_links ORDER BY story_slug,listing_slug");
    const regions = await tx.query<{ slug: string; name: string }>(
      "SELECT * FROM catalogue.regions ORDER BY name",
    );
    const details = await tx.query<{
      piece_slug: string;
      care: string | null;
      variation: string | null;
    }>("SELECT * FROM catalogue.piece_details");
    return {
      mode: "DEMO",
      crafts: crafts.rows,
      makers: makers.rows,
      stories: stories.rows,
      listings: listings.rows,
      media: media.rows,
      links: links.rows,
      regions: regions.rows,
      details: details.rows,
    };
  });
}

export type Catalogue = Awaited<ReturnType<typeof publicCatalogue>>;

export async function workspaceRecords(db: Database, actor: Actor) {
  return asActor(db, actor.id, async (tx) => {
    if (actor.role === "buyer")
      return (
        await tx.query<{ slug: string; name: string | null }>(`
      SELECT c.story_slug AS slug, s.title AS name FROM karigar.contributions c
      LEFT JOIN catalogue.stories s ON s.slug=c.story_slug ORDER BY c.story_slug`)
      ).rows;
    return (
      await tx.query<{ slug: string; name: string }>(`
      SELECT slug,name FROM karigar.makers ORDER BY name`)
    ).rows;
  });
}

export async function readMedia(
  db: Database,
  actorId: string | null,
  slug: string,
) {
  return asActor(db, actorId, async (tx) => {
    const published = await tx.query<{ mime: string; content: Uint8Array }>(
      "SELECT mime,content FROM catalogue.media_content WHERE slug=$1",
      [slug],
    );
    if (published.rows[0] || !actorId) return published.rows[0] ?? null;
    const restricted = await tx.query<{ mime: string; content: Uint8Array }>(
      "SELECT mime,content FROM karigar.media WHERE slug=$1",
      [slug],
    );
    return restricted.rows[0] ?? null;
  });
}
