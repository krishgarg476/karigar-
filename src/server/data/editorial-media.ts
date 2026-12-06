import { readFile } from "node:fs/promises";
import type { Transaction } from "@electric-sql/pglite";
import { imagePack } from "../../lib/editorial-assets.ts";

const records = [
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
] as const;

export async function registerEditorialMedia(tx: Transaction) {
  for (const record of records) {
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
    await tx.query(
      `INSERT INTO karigar.media
      (slug,story_slug,maker_slug,piece_slug,mime,content,alt,alt_hi,provenance,license,visibility,
        illustrative,asset_path,width,height,caption,caption_hi)
      VALUES ($1,$2,$3,$4,'image/webp',$5,$6,$7,'AI-generated illustrative imagery from supplied Karigar image pack',
        'Supplied for the project demonstration','public',true,$8,$9,$10,$11,$12) ON CONFLICT DO NOTHING`,
      [
        record.id,
        story,
        maker,
        piece,
        bytes,
        alt,
        altHi,
        src,
        width,
        height,
        "caption" in record ? record.caption : null,
        "captionHi" in record ? record.captionHi : null,
      ],
    );
  }
}
