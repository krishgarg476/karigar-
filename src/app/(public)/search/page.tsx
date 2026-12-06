import Link from "next/link";
import { Intro, MediaPhoto, TextLink } from "@/components/public/discovery-ui";
import {
  href,
  matches,
  nameIn,
  param,
  translate,
  type QueryProps,
} from "@/lib/discovery";
import type { MediaMetadata } from "@/server/data/catalogue";
import { discoveryContext, publicMetadata } from "@/server/discovery";

export const generateMetadata = publicMetadata("search");

type SearchResult = {
  path: string;
  title: string;
  description: string;
  media?: MediaMetadata;
};

export default async function Search({ searchParams }: QueryProps) {
  const [{ locale, catalogue }, query] = await Promise.all([
    discoveryContext(),
    searchParams,
  ]);
  const t = translate(locale);
  const q = param(query, "q");
  const type = param(query, "type");
  const types: { id: string; title: string; items: SearchResult[] }[] = [
    {
      id: "artwork",
      title: t("Artwork", "कृतियाँ"),
      items: catalogue.listings
        .filter((item) =>
          matches(
            q,
            item.title,
            item.material,
            item.summary,
            item.maker,
            catalogue.crafts.find(({ slug }) => slug === item.craft_slug)?.name,
            catalogue.regions.find(({ slug }) => slug === item.region_slug)
              ?.name,
          ),
        )
        .map((item) => ({
          path: "/shop/" + item.slug,
          title: item.title,
          description: item.maker,
          media: catalogue.media.find(
            (asset) => asset.piece_slug === item.piece_slug,
          ),
        })),
    },
    {
      id: "artisan",
      title: t("Artisans", "कारीगर"),
      items: catalogue.makers
        .filter((maker) =>
          matches(
            q,
            maker.name,
            maker.biography,
            maker.region,
            ...catalogue.crafts
              .filter(({ slug }) => maker.crafts.includes(slug))
              .map(({ name }) => name),
          ),
        )
        .map((maker) => ({
          path: "/makers/" + maker.slug,
          title: maker.name,
          description: maker.region,
        })),
    },
    {
      id: "craft",
      title: t("Crafts", "शिल्प"),
      items: catalogue.crafts
        .filter((craft) => matches(q, craft.name, craft.summary))
        .map((craft) => ({
          path: href("/shop", { craft: craft.slug }),
          title: craft.name,
          description: craft.summary,
        })),
    },
    {
      id: "story",
      title: t("Stories", "कहानियाँ"),
      items: catalogue.stories
        .filter((story) =>
          matches(
            q,
            story.title,
            story.body,
            story.attribution,
            catalogue.makers.find(({ slug }) => slug === story.maker_slug)
              ?.name,
            catalogue.crafts.find(({ slug }) => slug === story.craft_slug)
              ?.name,
          ),
        )
        .map((story) => ({
          path: "/explore/" + story.slug,
          title: story.title,
          description: story.attribution,
        })),
    },
  ];
  const groups =
    type && types.some(({ id }) => id === type)
      ? types.filter(({ id }) => id === type)
      : types;
  return (
    <section className="site-width collection-page search-page">
      <Intro title={t("Search", "तलाश")}>
        <p>
          {t(
            "Find artwork, artisans, crafts and stories.",
            "कृतियाँ, कारीगर, शिल्प और कहानियाँ खोजें।",
          )}
        </p>
      </Intro>
      <form
        action="/search"
        role="search"
        className="quick-search"
        aria-label={t("Search Karigar", "कारीगर में खोजें")}
      >
        <label className="editorial-field">
          {t("Search Karigar", "कारीगर में खोजें")}
          <input name="q" defaultValue={q} type="search" maxLength={120} />
        </label>
        {type && <input type="hidden" name="type" value={type} />}
        <button className="button-link">{t("Search", "तलाशें")}</button>
      </form>
      {q ? (
        <>
          <nav
            className="discovery-tabs"
            aria-label={t("Search result types", "खोज के नतीजों के प्रकार")}
          >
            <Link
              href={href("/search", { q })}
              aria-current={!type ? "page" : undefined}
            >
              {t("All results", "सभी नतीजे")}
            </Link>
            {types.map((group) => (
              <Link
                key={group.id}
                href={href("/search", { q, type: group.id })}
                aria-current={type === group.id ? "page" : undefined}
              >
                {group.title} ({group.items.length})
              </Link>
            ))}
          </nav>
          {groups.some(({ items }) => items.length) ? (
            <div className="search-results">
              {groups
                .filter(({ items }) => items.length)
                .map((group) => (
                  <section key={group.id}>
                    <h2>{group.title}</h2>
                    <ul>
                      {group.items.map((item) => (
                        <li key={item.path}>
                          {item.media ? (
                            <Link className="search-artwork" href={item.path}>
                              <MediaPhoto
                                media={item.media}
                                locale={locale}
                                missing=""
                                thumbnail
                              />
                              <div>
                                <span className="editorial-link">
                                  {nameIn(locale, item.title)}{" "}
                                  <span aria-hidden="true">↗</span>
                                </span>
                                <p>{nameIn(locale, item.description)}</p>
                                <span className="editorial-kicker">
                                  {t("AI reference", "एआई संदर्भ")}
                                </span>
                              </div>
                            </Link>
                          ) : (
                            <>
                              <TextLink to={item.path}>
                                {nameIn(locale, item.title)}
                              </TextLink>
                              <p>{nameIn(locale, item.description)}</p>
                            </>
                          )}
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
            </div>
          ) : (
            <p className="editorial-empty">
              {t(
                "No results found. Try a material, a maker’s name or a different word.",
                "कोई नतीजा नहीं मिला। किसी सामग्री, कारीगर के नाम या दूसरे शब्द से खोजें।",
              )}
            </p>
          )}
        </>
      ) : (
        <div className="search-suggestions">
          <h2>{t("Browse by craft", "शिल्प के अनुसार देखें")}</h2>
          {catalogue.crafts.map((craft) => (
            <TextLink
              key={craft.slug}
              to={href("/shop", { craft: craft.slug })}
            >
              {nameIn(locale, craft.name)}
            </TextLink>
          ))}
        </div>
      )}
    </section>
  );
}
