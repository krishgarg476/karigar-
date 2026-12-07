import "server-only";

import { readCatalogue } from "./discovery";

export function publicCardUrl(path: string) {
  const base = process.env.KARIGAR_PUBLIC_BASE_URL || "http://127.0.0.1:3000";
  if (base.length > 200 || !URL.canParse(base)) return null;
  const url = new URL(base);
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    !path.startsWith("/")
  )
    return null;
  return new URL(path, url.origin);
}

export async function publicCardRecord(kind: string, slug: string) {
  if (
    !/^[a-z0-9][a-z0-9-]{0,79}$/.test(slug) ||
    !["artwork", "story"].includes(kind)
  )
    return null;
  const catalogue = await readCatalogue();
  if (kind === "artwork") {
    const item = catalogue.listings.find((item) => item.slug === slug);
    if (!item) return null;
    return {
      title: item.title,
      credit: item.maker,
      body: item.summary,
      path: "/shop/" + slug,
    };
  }
  const story = catalogue.stories.find((item) => item.slug === slug);
  if (!story) return null;
  return {
    title: story.title,
    credit: story.attribution,
    body: story.body.split(/\n\s*\n/)[0],
    path: "/explore/" + slug,
  };
}
