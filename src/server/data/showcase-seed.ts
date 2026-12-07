import type { DatabaseTransaction } from "./database.ts";
import { registerEditorialMedia } from "./editorial-media.ts";
import { researchedFeatures } from "./showcase-journal.ts";
import {
  canonicalEditorial,
  showcaseCrafts,
  showcaseDetailPhotos,
  showcaseMakers,
  showcasePieces,
  showcaseStories,
} from "./showcase-content.ts";

const approvedAt = "2026-12-07T00:00:00Z";
const terms = {
  store:
    "DEMO. One finished decorative piece with simulated Karigar custody. Checkout reserves this piece before simulated payment.",
  artisan:
    "DEMO. The maker holds this finished decorative piece. A new request requires maker confirmation before simulated payment.",
  made_for_you:
    "DEMO. Choose a maker-approved size and review the quote. Making capacity and the reviewed specifications must be confirmed before simulated payment.",
  commission:
    "DEMO. This illustration starts a discussion. Scope, price and timing follow the maker’s proposal and both parties’ approval of that version.",
};
const makerCrafts = new Map<string, string>([
  ["courtyard-clay", "ceramics"],
  ["river-loom", "textiles"],
  ...showcaseMakers.map(({ slug, craft }): [string, string] => [slug, craft]),
]);

export async function seedShowcase(tx: DatabaseTransaction) {
  const stories = [...showcaseStories, ...researchedFeatures];
  for (const craft of showcaseCrafts) {
    await tx.query(
      "INSERT INTO karigar.crafts(slug,name,summary) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING",
      [...craft],
    );
  }
  for (const maker of showcaseMakers) {
    const inserted = await tx.query(
      `INSERT INTO karigar.makers(slug,account_id,region_slug,name,biography,featured)
        SELECT $1,id,$2,$3,$4,true FROM karigar.accounts WHERE email=$1||'@karigar.test' AND role='artisan'
        ON CONFLICT (slug) DO NOTHING RETURNING account_id`,
      [maker.slug, maker.region, maker.name, maker.biography],
    );
    const ready = await tx.query(
      `SELECT m.account_id FROM karigar.makers m JOIN karigar.accounts a ON a.id=m.account_id
        WHERE m.slug=$1 AND m.illustrative AND a.email=$1||'@karigar.test' AND a.role='artisan'`,
      [maker.slug],
    );
    if (!ready.rows.length)
      throw new Error("Showcase maker slug is already in use: " + maker.slug);
    await tx.query(
      "INSERT INTO karigar.maker_crafts VALUES ($1,$2) ON CONFLICT DO NOTHING",
      [maker.slug, maker.craft],
    );
    if (inserted.rows.length) {
      await tx.query(
        "INSERT INTO karigar.maker_private(maker_slug,language,channel) VALUES ($1,'hi','studio') ON CONFLICT DO NOTHING",
        [maker.slug],
      );
      await tx.query(
        "INSERT INTO karigar.partnerships(maker_slug,approved_at) VALUES ($1,$2) ON CONFLICT DO NOTHING",
        [maker.slug, approvedAt],
      );
      await tx.query(
        `INSERT INTO karigar.maker_consents(maker_slug,actor_id,kind,subject,recorded_at)
        SELECT slug,account_id,'selling','Fictional demo partnership',$2 FROM karigar.makers WHERE slug=$1`,
        [maker.slug, approvedAt],
      );
      await tx.query(
        `INSERT INTO karigar.assignments(coordinator_id,maker_slug)
        SELECT id,$1 FROM karigar.accounts WHERE email=$2 AND role='coordinator' ON CONFLICT DO NOTHING`,
        [
          maker.slug,
          maker.region === "jaipur"
            ? "coordinator@karigar.test"
            : "river-coordinator@karigar.test",
        ],
      );
    }
  }
  for (const piece of showcasePieces) {
    await tx.query(
      `INSERT INTO karigar.pieces(slug,maker_slug,craft_slug,title,material,dimensions,summary,care,variation)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT DO NOTHING`,
      [
        piece.slug,
        piece.maker,
        makerCrafts.get(piece.maker),
        piece.title,
        piece.material,
        piece.dimensions,
        piece.summary,
        piece.care,
        piece.variation,
      ],
    );
    const inserted = await tx.query(
      `INSERT INTO karigar.listings(slug,piece_slug,maker_slug,type,published)
      SELECT p.slug,p.slug,p.maker_slug,$3,true FROM karigar.pieces p
      WHERE p.slug=$1 AND p.maker_slug=$2 AND p.illustrative
      ON CONFLICT (slug) DO NOTHING RETURNING slug`,
      [piece.slug, piece.maker, piece.type],
    );
    const ready = await tx.query(
      `SELECT l.slug FROM karigar.listings l JOIN karigar.pieces p ON p.slug=l.piece_slug
      WHERE l.slug=$1 AND p.slug=$1 AND l.maker_slug=$2 AND l.type=$3 AND p.illustrative`,
      [piece.slug, piece.maker, piece.type],
    );
    if (!ready.rows.length)
      throw new Error("Showcase listing slug is already in use: " + piece.slug);
    if (!inserted.rows.length) continue;
    await tx.query(
      "INSERT INTO karigar.listing_versions VALUES ($1,1,$2,$3,$4)",
      [piece.slug, piece.minor, terms[piece.type], approvedAt],
    );
    await tx.query(
      `INSERT INTO karigar.maker_consents(maker_slug,actor_id,kind,subject,recorded_at)
      SELECT slug,account_id,'listing',$1||' v1',$3 FROM karigar.makers WHERE slug=$2`,
      [piece.slug, piece.maker, approvedAt],
    );
    if (piece.type === "store") {
      await tx.query(
        "INSERT INTO karigar.demo_stock(listing_slug,received_at,available) VALUES ($1,$2,true)",
        [piece.slug, approvedAt],
      );
      await tx.query(
        "INSERT INTO karigar.custody_receipts(listing_slug,condition_note,reference) VALUES ($1,$2,$3)",
        [
          piece.slug,
          "DEMO receipt for one fictional display piece, in good illustrative condition.",
          "DEMO-SHOWCASE-" + piece.slug,
        ],
      );
    }
    if (piece.type === "made_for_you") {
      await tx.query(
        `INSERT INTO karigar.option_sets(listing_slug,approved_by,approved_at,rules)
        SELECT $1,account_id,$3,$4::jsonb FROM karigar.makers WHERE slug=$2`,
        [piece.slug, piece.maker, approvedAt, JSON.stringify(piece.rules)],
      );
    }
    if (piece.type === "commission") {
      await tx.query(
        `INSERT INTO karigar.commission_capacity(maker_slug,approved_by,approved_at,open_limit)
        SELECT slug,account_id,$2,4 FROM karigar.makers WHERE slug=$1 ON CONFLICT DO NOTHING`,
        [piece.maker, approvedAt],
      );
    }
  }
  for (const [slug, [before, body]] of Object.entries(canonicalEditorial)) {
    await tx.query(
      "UPDATE karigar.stories SET body=$3 WHERE slug=$1 AND body=$2 AND illustrative",
      [slug, before, body],
    );
  }
  for (const story of stories) {
    const inserted = await tx.query(
      `INSERT INTO karigar.stories(slug,maker_slug,craft_slug,title,body,attribution,origin,published,subject,format,created_at)
      VALUES ($1,$2,$3,$4,$5,'Karigar demo editorial','karigar',true,$6,$7,$8)
      ON CONFLICT DO NOTHING RETURNING slug`,
      [
        story.slug,
        story.maker,
        story.craft,
        story.title,
        story.body,
        story.subject,
        story.format,
        approvedAt,
      ],
    );
    if (inserted.rows.length)
      await tx.query(
        "INSERT INTO karigar.story_pieces(story_slug,piece_slug) SELECT $1,slug FROM karigar.pieces WHERE slug=ANY($2::text[]) AND illustrative",
        [story.slug, story.pieces],
      );
  }
  await registerEditorialMedia(tx, [
    ...showcaseDetailPhotos.map(({ piece, photo }) => ({
      id: "showcase-zz-detail-" + piece,
      piece,
      image: photo,
      provenance:
        "Detail crop derived from the AI-generated illustration of the same fictional artwork",
      caption: "AI illustration · detail from the same image.",
      captionHi: "एआई चित्र · उसी चित्र का नज़दीकी भाग।",
    })),
    ...showcasePieces.map((piece) => ({
      id: "showcase-piece-" + piece.slug,
      piece: piece.slug,
      image: piece.image,
      ...(piece.image.src.includes("/demo-expansion/") && {
        provenance:
          "AI-generated illustrative catalogue image created with OpenAI ImageGen for the Karigar local demo",
      }),
      caption: piece.image.src.includes("/model-references/")
        ? "AI concept reference for this design · DEMO."
        : "AI illustration of this fictional artwork · DEMO.",
      captionHi: "इस काल्पनिक कृति का एआई-निर्मित चित्र · डेमो।",
    })),
    ...showcaseMakers.flatMap((maker) =>
      "portrait" in maker
        ? [
            {
              id: "showcase-portrait-" + maker.slug,
              maker: maker.slug,
              image: maker.portrait,
              caption: "AI workshop portrait for this fictional maker.",
              captionHi: "इस काल्पनिक कारीगर का एआई-निर्मित कार्यशाला चित्र।",
            },
          ]
        : [],
    ),
    ...stories.flatMap((story) =>
      [story.image, ...(story.extra ? [story.extra] : [])].map(
        (image, index) => ({
          id: "showcase-story-" + story.slug + (index ? "-02" : ""),
          story: story.slug,
          image,
          caption: image.src.includes("/gallery/")
            ? "AI concept of an imagined gallery · display study."
            : "AI image used as an editorial illustration.",
          captionHi: image.src.includes("/gallery/")
            ? "काल्पनिक दीर्घा का एआई चित्र · प्रदर्शन अध्ययन।"
            : "संपादकीय उदाहरण के लिए एआई-निर्मित चित्र।",
        }),
      ),
    ),
  ]);
}
