import { CatalogueFilters } from "@/components/public/catalogue-filters";
import { Intro, ListingGrid } from "@/components/public/discovery-ui";
import { CollectionShelves } from "@/components/public/collection-shelves";
import { LocalSpecialties } from "@/components/public/local-specialties";
import {
  filterListings,
  label,
  translate,
  type QueryProps,
} from "@/lib/discovery";
import { discoveryContext, publicMetadata } from "@/server/discovery";

export const generateMetadata = publicMetadata("shop");

export default async function Shop({ searchParams }: QueryProps) {
  const [{ locale, catalogue }, query] = await Promise.all([
    discoveryContext(),
    searchParams,
  ]);
  const { filters, results, collection } = filterListings(catalogue, query);
  const t = translate(locale);
  return (
    <section className="site-width collection-page shop-page">
      <Intro eyebrow={t("The collection", "संग्रह")} title={t("Shop", "दुकान")}>
        <p>
          {t(
            "Finished work, pieces made to order, and a place to begin something new.",
            "तैयार कृतियाँ देखें, विकल्प चुनकर बनवाएँ या किसी नई कृति की शुरुआत करें।",
          )}
        </p>
      </Intro>
      {Object.values(filters).every((value) => !value) && (
        <LocalSpecialties catalogue={catalogue} locale={locale} />
      )}
      <CollectionShelves
        catalogue={catalogue}
        locale={locale}
        selected={collection?.id}
        compact={Boolean(collection)}
      />
      {collection && (
        <h2 className="collection-heading">
          {label(locale, collection.label)}
        </h2>
      )}
      <CatalogueFilters
        catalogue={catalogue}
        filters={filters}
        locale={locale}
      />
      <h2 className="results-note">
        {new Intl.NumberFormat(locale).format(results.length)}{" "}
        {t(results.length === 1 ? "result" : "results", "नतीजे")} ·{" "}
        {t("Illustrative listings and prices", "उदाहरण कृतियाँ और कीमतें")}
      </h2>
      <ListingGrid
        listings={results}
        catalogue={catalogue}
        locale={locale}
        shared
      />
    </section>
  );
}
