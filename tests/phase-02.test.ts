import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import type { PGlite } from "@electric-sql/pglite";
import { asActor, openDatabase } from "../src/server/data/database.ts";
import { publicCatalogue, readMedia } from "../src/server/data/catalogue.ts";
import { registerEditorialMedia } from "../src/server/data/editorial-media.ts";
import { sessionActor, signIn } from "../src/server/data/identity.ts";
import {
  storyDiscussion,
  submitContribution,
  updateStory,
} from "../src/server/data/journal.ts";
import { seed } from "../src/server/data/seed.ts";
import { filterListings, purchasePath } from "../src/lib/discovery.ts";

let db: PGlite;
const password = "karigar-fictitious-test-passphrase";
before(async () => {
  db = await openDatabase("memory://");
  await seed(db, password);
});
after(async () => db?.close());

async function identity(name: string) {
  const token = await signIn(db, name + "@karigar.test", password);
  assert.ok(token);
  const actor = await sessionActor(db, token);
  assert.ok(actor);
  return actor;
}

test("editorial links connect the same maker and piece, and media retains provenance", async () => {
  const { stories, makers, listings, links, media } = await publicCatalogue(db);
  const story = stories.find(({ slug }) => slug === "clay-and-light");
  const link = links.find(
    ({ story_slug, listing_slug }) =>
      story_slug === story?.slug && listing_slug === "low-clay-bowl",
  );
  const listing = listings.find(({ slug }) => slug === link?.listing_slug);
  assert.ok(story && link && listing);
  assert.equal(link.piece_slug, listing.piece_slug);
  assert.equal(
    makers.find(({ slug }) => slug === story.maker_slug)?.slug,
    listing.maker_slug,
  );
  assert.equal(story.craft_slug, listing.craft_slug);
  assert.equal(
    media.find(({ piece_slug }) => piece_slug === listing.piece_slug)?.width,
    400,
  );
  assert.match(
    media.find(({ piece_slug }) => piece_slug === listing.piece_slug)
      ?.caption ?? "",
    /single fictional bowl/,
  );
  assert.ok(
    (await readMedia(db, null, "bowl-shape-reference"))?.content.length,
  );
});

test("catalogue facets combine, localized queries match, and purchase intents stay distinct", async () => {
  const catalogue = await publicCatalogue(db);
  const { results } = filterListings(catalogue, {
    craft: "ceramics",
    region: "jaipur",
    maker: "courtyard-clay",
    type: "store",
    material: "Clay",
    min: "1500",
    max: "1900",
    q: "मिट्टी",
  });
  assert.deepEqual(
    results.map(({ slug }) => slug),
    ["low-clay-bowl"],
  );
  assert.equal(
    filterListings(catalogue, { min: "1", type: "commission" }).results.length,
    0,
  );
  assert.equal(
    filterListings(catalogue, { sort: "price-desc" }).results[0].slug,
    "fluted-planter",
  );
  assert.deepEqual(catalogue.listings.map(purchasePath).sort(), [
    "/commission/new?listing=woven-wall-study",
    "/shop/border-cloth/request",
    "/shop/fluted-planter/configure",
    "/shop/low-clay-bowl/checkout",
  ]);
});

test("catalogue illustrations backfill once per piece and leave published offers intact", async () => {
  await db.transaction(registerEditorialMedia);
  const { listings, media } = await publicCatalogue(db);
  const cases = [
    {
      slug: "fluted-planter",
      type: "made_for_you",
      maker: "courtyard-clay",
      price: 260000,
      terms:
        "DEMO. Offer uses maker-approved choices and requires confirmation.",
    },
    {
      slug: "woven-wall-study",
      type: "commission",
      maker: "river-loom",
      price: null,
      terms:
        "DEMO. Enquiry begins a discussion. Price follows a maker proposal.",
    },
  ] as const;
  for (const { slug, type, maker, price, terms } of cases) {
    const [listing, ...duplicates] = listings.filter(
      (item) => item.slug === slug,
    );
    assert.ok(listing);
    assert.equal(duplicates.length, 0);
    assert.equal(listing.piece_slug, slug);
    assert.equal(listing.maker_slug, maker);
    assert.equal(listing.type, type);
    assert.equal(listing.price_minor, price);
    assert.equal(listing.terms, terms);
    assert.equal(listing.version, 1);

    const linked = media.filter(
      (asset) => asset.piece_slug === listing.piece_slug,
    );
    assert.equal(linked.length, 1);
    const [image] = linked;
    const path = "/assets/images/catalogue/" + slug + ".webp";
    assert.equal(image.asset_path, path);
    assert.equal(image.illustrative, true);
    assert.equal(
      image.provenance,
      "AI-generated catalogue illustration supplied as " + slug + ".png",
    );
    assert.match(image.caption ?? "", /DEMO · AI-generated/);
    assert.ok(image.caption_hi && image.alt_hi);
    assert.deepEqual([image.width, image.height], [1122, 1402]);

    const published = await readMedia(db, null, image.slug);
    assert.ok(published);
    assert.equal(published.mime, "image/webp");
    assert.deepEqual(
      Buffer.from(published.content),
      await readFile("public" + path),
    );
  }
});

test("journal mutations enforce buyer and target scope, isolate signals and keep reports private", async () => {
  const buyer = await identity("buyer");
  const reader = await identity("reader");
  const artisan = await identity("artisan");
  const slug = "clay-and-light";
  assert.equal(
    await updateStory(db, artisan, slug, {
      type: "comment",
      body: "Protected",
    }),
    false,
  );
  assert.equal(
    await updateStory(db, buyer, "missing", {
      type: "comment",
      body: "Protected",
    }),
    false,
  );
  assert.equal(
    await updateStory(db, buyer, "a-window-of-cloth", {
      type: "signal",
      kind: "buy_interest",
      active: true,
    }),
    false,
  );
  for (let retry = 0; retry < 2; retry++) {
    assert.equal(
      await updateStory(db, buyer, slug, {
        type: "signal",
        kind: "reaction",
        active: true,
      }),
      true,
    );
  }
  await updateStory(db, buyer, slug, {
    type: "signal",
    kind: "save",
    active: true,
  });
  await updateStory(db, buyer, slug, {
    type: "comment",
    body: "A fictional test comment",
  });
  await updateStory(db, buyer, slug, {
    type: "report",
    reason: "rights",
    body: "Private report",
  });
  const discussion = await storyDiscussion(db, slug, reader);
  assert.deepEqual([...discussion.ownSignals], []);
  assert.equal(discussion.reactionCount, 1);
  assert.deepEqual(
    discussion.comments.map(({ attribution }) => attribution),
    ["Demo Buyer"],
  );
  assert.doesNotMatch(
    JSON.stringify(discussion),
    /Private report|buyer_id|@karigar/,
  );
  await assert.rejects(
    asActor(db, buyer.id, (tx) =>
      tx.query("SELECT * FROM karigar.story_reports"),
    ),
    /permission denied/,
  );
  await updateStory(db, buyer, slug, {
    type: "signal",
    kind: "reaction",
    active: false,
  });
  assert.equal((await storyDiscussion(db, slug, null)).reactionCount, 0);
});

test("contribution stores title, provenance and media while excluding contact and relationship from public DTOs", async () => {
  const buyer = await identity("buyer");
  const artisan = await identity("artisan");
  const bytes = await readFile("database/fixtures/thread-study.png");
  const input = {
    title: "Fictional story for testing",
    body: "This is a fictional study of colour and thread.",
    maker: "",
    craft: "textiles",
    region: "prayagraj",
    makerCredit: "Fictional credit",
    location: "A fictional studio",
    makerSource: "Fictional maker notes",
    relationship: "SECRET RELATIONSHIP",
    contact: "SECRET CONTACT",
    rights: "original",
    photoCredit: "Public fictional photographer",
    rightsNotes: "SECRET RIGHTS CONTEXT",
    publicationConsent: true,
    photo: { bytes, mime: "image/png", alt: "Illustrative woven lines" },
  };
  assert.equal(await submitContribution(db, artisan, input), null);
  assert.equal(
    await submitContribution(db, buyer, {
      ...input,
      publicationConsent: false,
    }),
    null,
  );
  assert.equal(
    await submitContribution(db, buyer, { ...input, maker: "courtyard-clay" }),
    null,
  );
  assert.equal(
    await submitContribution(db, buyer, {
      ...input,
      photo: { ...input.photo, mime: "text/html" },
    }),
    null,
  );
  const slug = await submitContribution(db, buyer, input);
  assert.ok(slug);
  const result = await publicCatalogue(db);
  const story = result.stories.find((story) => story.slug === slug);
  assert.equal(story?.origin, "community");
  assert.equal(story?.maker_confirmed, false);
  assert.equal(story?.format, "mixed");
  assert.equal(story?.maker_credit, input.makerCredit);
  assert.doesNotMatch(
    JSON.stringify(result),
    /SECRET CONTACT|SECRET RELATIONSHIP|SECRET RIGHTS CONTEXT/,
  );
  const stored = await db.query<{
    private_contact_lead: string;
    provenance: string;
  }>(
    "SELECT private_contact_lead,provenance FROM karigar.contributions WHERE story_slug=$1",
    [slug],
  );
  assert.equal(stored.rows[0].private_contact_lead, input.contact);
  assert.match(stored.rows[0].provenance, /SECRET RIGHTS CONTEXT/);
  assert.equal((await readMedia(db, null, slug + "-photo"))?.mime, "image/png");
  assert.ok(!result.links.some((link) => link.story_slug === slug));
});
