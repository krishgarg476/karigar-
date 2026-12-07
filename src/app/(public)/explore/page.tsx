import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  Intro,
  SelectFilter,
  StoryCard,
} from "@/components/public/discovery-ui";
import {
  formatLabels,
  label,
  originLabels,
  param,
  subjectLabels,
  translate,
  type QueryProps,
} from "@/lib/discovery";
import { discoveryContext, publicMetadata } from "@/server/discovery";
import { savedStorySlugs } from "@/server/data/journal";
import { getActor, getDatabase } from "@/server/runtime";

export const generateMetadata = publicMetadata("explore");

export default async function Explore({ searchParams }: QueryProps) {
  const [{ locale, catalogue }, query, actor] = await Promise.all([
    discoveryContext(),
    searchParams,
    getActor(),
  ]);
  const t = translate(locale);
  const savedOnly = param(query, "saved") === "1";
  if (savedOnly && !actor) redirect("/sign-in");
  if (savedOnly && actor?.role !== "buyer") notFound();
  const saved =
    savedOnly && actor
      ? await savedStorySlugs(await getDatabase(), actor)
      : null;
  const filters = (["subject", "format", "origin"] as const).map(
    (id) => [id, param(query, id)] as const,
  );
  const stories = catalogue.stories.filter(
    (story) =>
      (!saved || saved.has(story.slug)) &&
      filters.every(([id, value]) => !value || story[id] === value),
  );
  const lead =
    stories.find((story) => story.slug === "clay-and-light") ?? stories[0];
  const remaining = stories
    .filter((story) => story !== lead)
    .sort((a, b) => Number(b.created_at) - Number(a.created_at));
  return (
    <section className="site-width collection-page explore-page">
      <div className="journal-heading">
        <Intro
          eyebrow={t("The craft journal", "शिल्प पत्रिका")}
          title={
            savedOnly
              ? t("Saved stories", "सहेजी गई कहानियाँ")
              : t("Explore", "खोजें")
          }
        >
          <p>
            {t(
              "Stories of craft, making and the people who work with their hands.",
              "शिल्प, बनाने के तरीकों और अपने हाथों से काम करने वाले लोगों की कहानियाँ।",
            )}
          </p>
        </Intro>
        <div className="journal-tools">
          {actor?.role === "buyer" && (
            <Link
              className="editorial-link"
              href={savedOnly ? "/explore" : "/explore?saved=1"}
            >
              {savedOnly
                ? t("All stories", "सभी कहानियाँ")
                : t("Saved stories", "सहेजी गई कहानियाँ")}
            </Link>
          )}
          <Link
            href="/explore/contribute"
            className="button-link button-link-outline"
          >
            {t("Contribute a story", "कहानी साझा करें")}
          </Link>
        </div>
      </div>
      <form
        className="filters journal-filters"
        role="search"
        aria-label={t("Filter stories", "कहानियाँ छाँटें")}
        action="/explore"
      >
        {savedOnly && <input type="hidden" name="saved" value="1" />}
        {(
          [
            ["subject", t("Subject", "विषय"), subjectLabels],
            ["format", t("Format", "प्रारूप"), formatLabels],
            ["origin", t("Origin", "स्रोत"), originLabels],
          ] as const
        ).map(([id, title, options]) => (
          <SelectFilter
            key={id}
            name={id}
            title={title}
            value={param(query, id)}
            all={t("All", "सभी")}
            choices={Object.entries(options).map(([key, value]) => [
              key,
              label(locale, value),
            ])}
          />
        ))}
        <div className="filter-actions">
          <button className="button-link">
            {t("Apply filters", "फ़िल्टर लागू करें")}
          </button>
          {filters.some(([, value]) => value) && (
            <Link
              href={savedOnly ? "/explore?saved=1" : "/explore"}
              className="editorial-link"
            >
              {t("Clear", "साफ़ करें")}
            </Link>
          )}
        </div>
      </form>
      <h2 className="sr-only">{t("Journal stories", "पत्रिका की कहानियाँ")}</h2>
      {lead ? (
        <>
          <div className="journal-index">
            <div className="journal-lead">
              <StoryCard story={lead} catalogue={catalogue} locale={locale} />
            </div>
            {remaining.length > 0 && (
              <div className="journal-side">
                {remaining.slice(0, 2).map((story) => (
                  <StoryCard
                    key={story.slug}
                    story={story}
                    catalogue={catalogue}
                    locale={locale}
                    compact
                  />
                ))}
              </div>
            )}
          </div>
          {remaining.length > 2 && (
            <div className="journal-grid journal-continuation">
              {remaining.slice(2).map((story) => (
                <StoryCard
                  key={story.slug}
                  story={story}
                  catalogue={catalogue}
                  locale={locale}
                />
              ))}
            </div>
          )}
        </>
      ) : (
        <p className="editorial-empty">
          {t(
            "No stories match these choices.",
            "इन विकल्पों से मेल खाती कोई कहानी नहीं मिली।",
          )}
        </p>
      )}
    </section>
  );
}
