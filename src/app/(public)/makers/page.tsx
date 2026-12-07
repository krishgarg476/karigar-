import Link from "next/link";
import { Intro, MakerCard } from "@/components/public/discovery-ui";
import { matches, param, translate, type QueryProps } from "@/lib/discovery";
import { discoveryContext, publicMetadata } from "@/server/discovery";

export const generateMetadata = publicMetadata("makers");

export default async function Makers({ searchParams }: QueryProps) {
  const [{ locale, catalogue }, query] = await Promise.all([
    discoveryContext(),
    searchParams,
  ]);
  const t = translate(locale);
  const q = param(query, "q");
  const makers = catalogue.makers.filter((maker) =>
    matches(
      q,
      maker.name,
      maker.region,
      maker.biography,
      ...catalogue.crafts
        .filter((craft) => maker.crafts.includes(craft.slug))
        .map(({ name }) => name),
    ),
  );
  const featured = ["courtyard-clay", "river-loom"].flatMap((slug) =>
    makers.filter((maker) => maker.slug === slug),
  );
  const directory = q
    ? makers
    : makers.filter((maker) => !featured.includes(maker));
  return (
    <section className="site-width collection-page makers-page">
      <Intro
        eyebrow={t("In the workshop", "कार्यशाला में")}
        title={t("Meet the Makers", "कारीगरों से मिलें")}
      >
        <p>
          {t(
            "Explore a practice through its materials, pieces and stories.",
            "सामग्री, कृतियों और कहानियों के ज़रिए कारीगरों के काम को जानें।",
          )}
        </p>
      </Intro>
      <form
        className="quick-search"
        role="search"
        aria-label={t("Find artisans", "कारीगर खोजें")}
        action="/makers"
      >
        <label className="editorial-field">
          {t("Search by maker, craft or region", "नाम, शिल्प या क्षेत्र से खोजें")}
          <input name="q" type="search" defaultValue={q} maxLength={120} />
        </label>
        <button className="button-link">{t("Search", "खोजें")}</button>
        {q && (
          <Link className="editorial-link" href="/makers">
            {t("Clear", "साफ़ करें")}
          </Link>
        )}
      </form>
      {!q && featured.length > 0 && (
        <section className="editorial-subsection">
          <h2>{t("Featured makers", "चुने हुए कारीगर")}</h2>
          <div className="makers-grid makers-featured">
            {featured.map((maker) => (
              <MakerCard
                key={maker.slug}
                maker={maker}
                catalogue={catalogue}
                locale={locale}
              />
            ))}
          </div>
        </section>
      )}
      <section className="editorial-subsection">
        <h2>
          {t(
            q ? "Search results" : "More from the directory",
            q ? "खोज के नतीजे" : "सूची से और प्रोफ़ाइल",
          )}
        </h2>
        {directory.length ? (
          <div className="makers-grid">
            {directory.map((maker) => (
              <MakerCard
                key={maker.slug}
                maker={maker}
                catalogue={catalogue}
                locale={locale}
              />
            ))}
          </div>
        ) : (
          <p className="editorial-empty">
            {t(
              "No makers match this search.",
              "इस खोज से मेल खाता कोई कारीगर नहीं मिला।",
            )}
          </p>
        )}
      </section>
    </section>
  );
}
