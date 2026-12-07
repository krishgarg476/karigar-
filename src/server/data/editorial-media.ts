import { readFile } from "node:fs/promises";
import type { DatabaseTransaction } from "./database.ts";
import { imagePack } from "../../lib/editorial-assets.ts";
import type { EditorialImage } from "../../lib/editorial-assets.ts";

type EditorialRecord = {
  id: string;
  image: EditorialImage;
  source?: string;
  provenance?: string;
  caption?: string;
  captionHi?: string;
} & ({ story: string } | { maker: string } | { piece: string });

const records: EditorialRecord[] = [
  { id: "clay-editorial", story: "clay-and-light", image: imagePack.vessel },
  { id: "loom-editorial", story: "two-lines-of-thread", image: imagePack.loom },
  {
    id: "courtyard-portrait",
    maker: "courtyard-clay",
    image: imagePack.potter,
  },
  { id: "river-portrait", maker: "river-loom", image: imagePack.weaver },
  {
    id: "bowl-shape-reference",
    piece: "low-clay-bowl",
    image: imagePack.bowl,
    caption:
      "AI illustration of bowl shapes. The demo offer describes a single fictional bowl.",
    captionHi: "कटोरों के आकार का एआई उदाहरण। डेमो ऑफ़र में एक काल्पनिक कटोरा है।",
  },
  {
    id: "cloth-border-reference",
    piece: "border-cloth",
    image: imagePack.cloth,
    caption: "AI illustration of a woven border for the fictional cloth.",
    captionHi: "काल्पनिक कपड़े के बुने बॉर्डर का एआई उदाहरण।",
  },
  {
    id: "fluted-planter-illustration",
    piece: "fluted-planter",
    image: imagePack.flutedPlanter,
    source: "fluted-planter.png",
    caption: "DEMO · AI-generated illustration of the fluted planter design.",
    captionHi: "डेमो · खाँचेदार गमले की डिज़ाइन का एआई-निर्मित चित्र।",
  },
  {
    id: "woven-wall-study-illustration",
    piece: "woven-wall-study",
    image: imagePack.wovenWallStudy,
    source: "woven-wall-study.png",
    caption:
      "DEMO · AI-generated woven wall hanging for commission discussions.",
    captionHi:
      "डेमो · कमीशन पर चर्चा के लिए बुनी हुई दीवार की सजावट का एआई-निर्मित चित्र।",
  },
];

export async function registerEditorialMedia(
  tx: DatabaseTransaction,
  media = records,
) {
  for (const record of media) {
    const story = "story" in record ? record.story : null;
    const maker = "maker" in record ? record.maker : null;
    const piece = "piece" in record ? record.piece : null;
    const { rows } = await tx.query(
      `SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM karigar.media WHERE slug=$1)
      AND (EXISTS (SELECT 1 FROM karigar.stories WHERE slug=$2 AND illustrative)
        OR EXISTS (SELECT 1 FROM karigar.makers WHERE slug=$3 AND illustrative)
        OR EXISTS (SELECT 1 FROM karigar.pieces WHERE slug=$4 AND illustrative))`,
      [record.id, story, maker, piece],
    );
    if (!rows.length) continue;
    const { src, width, height, alt, altHi } = record.image;
    const bytes = await readFile("public" + src);
    const provenance =
      record.provenance ??
      (record.source
        ? "AI-generated catalogue illustration supplied as " + record.source
        : "AI-generated illustrative imagery from supplied Karigar image pack");
    await tx.query(
      `INSERT INTO karigar.media
      (slug,story_slug,maker_slug,piece_slug,mime,content,alt,alt_hi,provenance,license,visibility,
        illustrative,asset_path,width,height,caption,caption_hi)
      VALUES ($1,$2,$3,$4,'image/webp',$5,$6,$7,$8,
        'Supplied for the project demonstration','public',true,$9,$10,$11,$12,$13) ON CONFLICT DO NOTHING`,
      [
        record.id,
        story,
        maker,
        piece,
        bytes,
        alt,
        altHi,
        provenance,
        src,
        width,
        height,
        record.caption ?? null,
        record.captionHi ?? null,
      ],
    );
  }
}
