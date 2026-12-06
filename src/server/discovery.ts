import "server-only";

import { cache } from "react";
import { getDatabase } from "./runtime";
import { publicCatalogue } from "./data/catalogue";
import { getLocale } from "./i18n/preference";
import { copy } from "@/lib/i18n";
import type { PublicSection } from "@/lib/routes";

export const readCatalogue = cache(async () =>
  publicCatalogue(await getDatabase()),
);

export async function discoveryContext() {
  const [locale, catalogue] = await Promise.all([getLocale(), readCatalogue()]);
  return { locale, catalogue };
}

export function publicMetadata(section: PublicSection) {
  return async () => ({ ...copy[await getLocale()].sections[section] });
}
