import Link from "next/link";
import { ListingCard } from "@/components/public/discovery-ui";
import { LocationSpotlight } from "@/components/public/location-spotlight";
import { href, nameIn, translate } from "@/lib/discovery";
import type { Locale } from "@/lib/i18n";
import type { Catalogue } from "@/server/data/catalogue";

export function LocalSpecialties({
  catalogue,
  locale,
}: {
  catalogue: Catalogue;
  locale: Locale;
}) {
  const t = translate(locale);
  // Only published catalogue records enter the promotional projection.
  const regions = catalogue.regions.map((region) => {
    const listings = catalogue.listings.filter(
      (item) => item.region_slug === region.slug,
    );
    const crafts = catalogue.crafts.filter((craft) =>
      listings.some((item) => item.craft_slug === craft.slug),
    );
    // Give each craft a chance in the spotlight before repeating a craft.
    const lead = crafts.flatMap((craft) =>
      listings.filter((item) => item.craft_slug === craft.slug).slice(0, 1),
    );
    const featured = [
      ...lead,
      ...listings.filter((item) => !lead.includes(item)),
    ].slice(0, 3);
    return {
      slug: region.slug,
      name: nameIn(locale, region.name),
      craftNames: crafts.map((craft) => nameIn(locale, craft.name)),
      listingCount: listings.length,
      makerCount: new Set(listings.map((item) => item.maker_slug)).size,
      content: (
        <div className="local-specialties-result">
          <div className="local-specialties-heading">
            <div>
              <p className="editorial-kicker">
                {t(
                  "Regional spotlight · Illustrative collection",
                  "क्षेत्रीय झलक · उदाहरण संग्रह",
                )}
              </p>
              <h3>
                {t("Made in ", "यहाँ की कृतियाँ: ")}
                {nameIn(locale, region.name)}
              </h3>
            </div>
            <Link
              className="editorial-link"
              href={href("/shop", { region: region.slug })}
            >
              {t("Explore this region", "यह क्षेत्र देखें")} ↗
            </Link>
          </div>
          {featured.length ? (
            <>
              <p>
                {t(
                  "Discover the crafts and makers in this region’s collection.",
                  "इस क्षेत्र के संग्रह में शिल्प और कारीगरों को जानें।",
                )}
              </p>
              <ul
                className="local-specialties-crafts"
                aria-label={t("Local crafts", "स्थानीय शिल्प")}
              >
                {crafts.map((craft) => (
                  <li key={craft.slug}>
                    <Link
                      href={href("/shop", {
                        region: region.slug,
                        craft: craft.slug,
                      })}
                    >
                      {nameIn(locale, craft.name)} ↗
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="listing-grid local-specialties-grid">
                {featured.map((item) => (
                  <ListingCard
                    key={item.slug}
                    item={item}
                    catalogue={catalogue}
                    locale={locale}
                  />
                ))}
              </div>
            </>
          ) : (
            <p>
              {t(
                "No published specialties from this region yet. Explore the full collection while we grow.",
                "इस क्षेत्र की कृतियाँ अभी प्रकाशित नहीं हैं। तब तक पूरा संग्रह देखें।",
              )}
            </p>
          )}
        </div>
      ),
    };
  });
  return (
    <LocationSpotlight
      locale={locale}
      regions={regions}
      mapTileUrl={
        process.env.KARIGAR_TEST_PASSWORD
          ? "/assets/maps/test-tile.svg"
          : undefined
      }
    />
  );
}
