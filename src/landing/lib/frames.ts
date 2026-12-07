import fs from "node:fs";
import path from "node:path";

export interface SampledBackdrop {
  base: string;
  topLeft: string;
  topRight: string;
  bottomLeft: string;
  bottomRight: string;
  accentCrimson: string;
}

/**
 * Studio linen tones sampled from the embroidery animation sequence,
 * paired with Karigar's primary terracotta-ink accent (#813a27).
 */
export const SAMPLED_BACKDROP: SampledBackdrop = {
  base: "#DBCBBA",
  topLeft: "#EDE2D4",
  topRight: "#CDBCA8",
  bottomLeft: "#E3D5C4",
  bottomRight: "#D8C7B4",
  accentCrimson: "#813A27",
};

const SUPPORTED_FRAME_EXTENSIONS = /\.(jpe?g|png|webp|avif)$/i;

function extractNumericTokens(filename: string): number[] {
  const matches = filename.match(/\d+/g);
  return matches ? matches.map((token) => Number.parseInt(token, 10)) : [];
}

function compareFramesNumerically(a: string, b: string): number {
  const numsA = extractNumericTokens(a);
  const numsB = extractNumericTokens(b);
  const len = Math.min(numsA.length, numsB.length);

  for (let i = 0; i < len; i++) {
    if (numsA[i] !== numsB[i]) {
      return numsA[i] - numsB[i];
    }
  }

  if (numsA.length !== numsB.length) {
    return numsA.length - numsB.length;
  }

  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
}

/**
 * Dynamically reads all animation frame files from `public/landing/frames`,
 * sorts them numerically in chronological order, and returns public URLs.
 */
export function getFramePaths(): string[] {
  const framesDir = path.join(process.cwd(), "public", "landing", "frames");
  if (!fs.existsSync(framesDir)) {
    return [];
  }

  const files = fs
    .readdirSync(framesDir, { withFileTypes: true })
    .filter(
      (entry) => entry.isFile() && SUPPORTED_FRAME_EXTENSIONS.test(entry.name),
    )
    .map((entry) => entry.name)
    .sort(compareFramesNumerically);

  return files.map((filename) => `/landing/frames/${filename}`);
}
