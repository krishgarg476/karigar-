import Link from "next/link";
import { label, nameIn, offerTypes, translate } from "@/lib/discovery";
import type { Locale } from "@/lib/i18n";
import type { Catalogue } from "@/server/data/catalogue";
import { SelectFilter } from "./discovery-ui";
import { FilterSubmit } from "./filter-submit";

export function CatalogueFilters({
  catalogue,
  filters,
  locale,
}: {
  catalogue: Catalogue;
  filters: Record<string, string>;
  locale: Locale;
}) {
  const t = translate(locale);
  const locations = catalogue.regions.map(
    ({ slug, name }) => [slug, nameIn(locale, name)] as const,
  );
  const materials = [
    ...new Set(catalogue.listings.map(({ material }) => material)),
  ].sort();
  const sort = [
    ["price-asc", t("Price, low to high", "कम से ज़्यादा कीमत")],
    ["price-desc", t("Price, high to low", "ज़्यादा से कम कीमत")],
    ["title", t("Title, A–Z", "शीर्षक के अनुसार")],
  ] as const;
  return (
    <details
      className="filter-panel"
      open={Object.values(filters).some(Boolean)}
    >
      <summary>{t("Search, filter and sort", "खोजें, छाँटें और क्रम बदलें")}</summary>
      <form
        action="/shop"
        className="filters"
        role="search"
        aria-label={t("Filter artwork", "कृतियाँ छाँटें")}
      >
        {filters.collection && (
          <input type="hidden" name="collection" value={filters.collection} />
        )}
        <label className="editorial-field">
          {t("Search the shop", "दुकान में खोजें")}
          <input
            name="q"
            type="search"
            defaultValue={filters.q}
            maxLength={120}
          />
        </label>
        <SelectFilter
          name="craft"
          value={filters.craft}
          title={t("Craft", "शिल्प")}
          all={t("All crafts", "सभी शिल्प")}
          choices={catalogue.crafts.map(({ slug, name }) => [
            slug,
            nameIn(locale, name),
          ])}
        />
        <SelectFilter
          name="region"
          value={filters.region}
          title={t("Region", "क्षेत्र")}
          all={t("All regions", "सभी क्षेत्र")}
          choices={locations}
        />
        <SelectFilter
          name="maker"
          value={filters.maker}
          title={t("Artisan", "कारीगर")}
          all={t("All artisans", "सभी कारीगर")}
          choices={catalogue.makers.map(({ slug, name }) => [
            slug,
            nameIn(locale, name),
          ])}
        />
        <SelectFilter
          name="material"
          value={filters.material}
          title={t("Material", "सामग्री")}
          all={t("All materials", "सभी सामग्रियाँ")}
          choices={materials.map((material) => [
            material,
            nameIn(locale, material),
          ])}
        />
        <SelectFilter
          name="type"
          value={filters.type}
          title={t("Listing type", "ऑफ़र का प्रकार")}
          all={t("All listing types", "सभी ऑफ़र")}
          choices={Object.entries(offerTypes).map(([id, value]) => [
            id,
            label(locale, value.title),
          ])}
        />
        <label className="editorial-field">
          {t("Minimum price (₹)", "न्यूनतम कीमत (₹)")}
          <input inputMode="decimal" name="min" defaultValue={filters.min} />
        </label>
        <label className="editorial-field">
          {t("Maximum price (₹)", "अधिकतम कीमत (₹)")}
          <input inputMode="decimal" name="max" defaultValue={filters.max} />
        </label>
        <SelectFilter
          name="sort"
          value={filters.sort}
          title={t("Sort by", "क्रम")}
          all={t("Catalogue order", "कैटलॉग क्रम")}
          choices={sort}
        />
        <div className="filter-actions">
          <FilterSubmit
            label={t("Apply filters", "फ़िल्टर लागू करें")}
            pending={t("Filtering…", "छाँटा जा रहा है…")}
          />
          <Link
            href={
              filters.collection
                ? "/shop?collection=" + encodeURIComponent(filters.collection)
                : "/shop"
            }
            className="editorial-link"
          >
            {t("Clear", "साफ़ करें")}
          </Link>
        </div>
      </form>
    </details>
  );
}
