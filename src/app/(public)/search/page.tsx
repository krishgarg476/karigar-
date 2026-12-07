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
import {
  semanticConfig,
  semanticRanks,
} from "@/server/data/semantic-discovery";
import { getDatabase } from "@/server/runtime";
import { staffCollections } from "@/lib/collections";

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
  const mode = param(query, "mode") === "related" ? "related" : "";
  const available = semanticConfig();
  const ranks =
    q && mode && available
      ? await semanticRanks(await getDatabase(), catalogue, q, available)
      : null;
  function collect<T>(
    items: T[],
    lexical: (item: T) => boolean,
    present: (item: T) => SearchResult,
  ) {
    const results = items.map((item) => ({
      record: present(item),
      lexical: lexical(item),
    }));
    const lexicalResults = results
      .filter((item) => item.lexical)
      .map((item) => item.record);
    if (!ranks) return lexicalResults;
    const byPath = (path: string) => ranks.get(path) ?? Infinity;
    const related = results
      .filter(
        (item) => !item.lexical && Number.isFinite(byPath(item.record.path)),
      )
      .sort((a, b) => byPath(a.record.path) - byPath(b.record.path))
      .slice(0, 4)
      .map((item) => item.record);
    return [...lexicalResults, ...related];
  }
  const types: { id: string; title: string; items: SearchResult[] }[] = [
    {
      id: "artwork",
      title: t("Artwork", "कृतियाँ"),
      items: collect(
        catalogue.listings,
        (item) =>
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
        (item) => ({
          path: "/shop/" + item.slug,
          title: item.title,
          description: item.maker,
          media: catalogue.media.find(
            (asset) => asset.piece_slug === item.piece_slug,
          ),
        }),
      ),
    },
    {
      id: "artisan",
      title: t("Artisans", "कारीगर"),
      items: collect(
        catalogue.makers,
        (maker) =>
          matches(
            q,
            maker.name,
            maker.biography,
            maker.region,
            ...catalogue.crafts
              .filter(({ slug }) => maker.crafts.includes(slug))
              .map(({ name }) => name),
          ),
        (maker) => ({
          path: "/makers/" + maker.slug,
          title: maker.name,
          description: maker.region,
        }),
      ),
    },
    {
      id: "craft",
      title: t("Crafts", "शिल्प"),
      items: collect(
        catalogue.crafts,
        (craft) => matches(q, craft.name, craft.summary),
        (craft) => ({
          path: href("/shop", { craft: craft.slug }),
          title: craft.name,
          description: craft.summary,
        }),
      ),
    },
    {
      id: "story",
      title: t("Stories", "कहानियाँ"),
      items: collect(
        catalogue.stories,
        (story) =>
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
        (story) => ({
          path: "/explore/" + story.slug,
          title: story.title,
          description: story.attribution,
        }),
      ),
    },
  ];
  if (ranks)
    types.push({
      id: "collection",
      title: t("Collections", "संग्रह"),
      items: collect(
        [...staffCollections],
        (entry) => matches(q, ...entry.label, ...entry.description),
        (entry) => ({
          path: href("/shop", { collection: entry.id }),
          title: entry.label[locale === "hi" ? 1 : 0],
          description: entry.description[locale === "hi" ? 1 : 0],
        }),
      ),
    });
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
        {available && (
          <button
            className="button-link button-link-outline"
            name="mode"
            value="related"
          >
            {t("Search by meaning", "अर्थ से खोजें")}
          </button>
        )}
      </form>
      {q ? (
        <>
          {mode && (
            <p className="trust-note" role="status">
              {ranks
                ? t(
                    "Keyword matches and related results from the local language model.",
                    "शब्दों से मिले नतीजे और स्थानीय भाषा मॉडल के संबंधित नतीजे।",
                  )
                : t(
                    "Search by meaning is unavailable. Showing keyword results.",
                    "अर्थ से खोज उपलब्ध नहीं है। शब्दों से मिले नतीजे दिख रहे हैं।",
                  )}
            </p>
          )}
          <nav
            className="discovery-tabs"
            aria-label={t("Search result types", "खोज के नतीजों के प्रकार")}
          >
            <Link
              href={href("/search", { q, mode })}
              aria-current={!type ? "page" : undefined}
            >
              {t("All results", "सभी नतीजे")}
            </Link>
            {types.map((group) => (
              <Link
                key={group.id}
                href={href("/search", { q, mode, type: group.id })}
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
