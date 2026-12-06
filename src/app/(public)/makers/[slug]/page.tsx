import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Caption,
  CraftLinks,
  Intro,
  ListingGrid,
  MediaPhoto,
  StoryCard,
  TextLink,
} from "@/components/public/discovery-ui";
import {
  href,
  label,
  nameIn,
  offerTypes,
  param,
  translate,
  type QueryProps,
} from "@/lib/discovery";
import { discoveryContext } from "@/server/discovery";

type Props = QueryProps & { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const [{ slug }, { locale, catalogue }] = await Promise.all([
    params,
    discoveryContext(),
  ]);
  const maker = catalogue.makers.find((maker) => maker.slug === slug);
  return maker ? { title: nameIn(locale, maker.name) } : {};
}

export default async function MakerProfile({ params, searchParams }: Props) {
  const [{ slug }, query, { locale, catalogue }] = await Promise.all([
    params,
    searchParams,
    discoveryContext(),
  ]);
  const maker = catalogue.makers.find((entry) => entry.slug === slug);
  if (!maker) notFound();
  const t = translate(locale);
  const portrait = catalogue.media.find((media) => media.maker_slug === slug);
  const allWork = catalogue.listings.filter((item) => item.maker_slug === slug);
  const type = param(query, "type");
  const work = allWork.filter((item) => !type || item.type === type);
  const stories = catalogue.stories.filter(
    (story) => story.maker_slug === slug,
  );
  const path = "/makers/" + maker.slug;
  return (
    <article className="site-width collection-page maker-profile">
      <div className="discovery-breadcrumb">
        <Link href="/makers">{t("Meet the Makers", "कारीगरों से मिलें")}</Link>
      </div>
      <div
        className={
          portrait
            ? "maker-profile-lead"
            : "maker-profile-lead maker-profile-text"
        }
      >
        <Intro
          eyebrow={
            maker.partner
              ? t(
                  "Official Karigar partner · DEMO",
                  "आधिकारिक कारीगर साथी · डेमो",
                )
              : t("Story profile · DEMO", "कहानी की प्रोफ़ाइल · डेमो")
          }
          title={nameIn(locale, maker.name)}
        >
          <p className="context-links">
            <Link href={href("/shop", { region: maker.region_slug })}>
              {nameIn(locale, maker.region)}
            </Link>
            <CraftLinks
              slugs={maker.crafts}
              catalogue={catalogue}
              locale={locale}
              maker={slug}
            />
          </p>
          {allWork.length > 0 && (
            <a className="editorial-link" href="#work">
              {t("View their work", "उनकी कृतियाँ देखें")}
            </a>
          )}
        </Intro>
        {portrait && (
          <figure className="profile-portrait">
            <MediaPhoto media={portrait} locale={locale} missing="" eager />
            <Caption locale={locale} media={portrait} />
          </figure>
        )}
      </div>
      <section id="work" className="editorial-subsection">
        <h2>{t("Work by this maker", "इस कारीगर की कृतियाँ")}</h2>
        {allWork.length ? (
          <>
            <nav
              className="discovery-tabs"
              aria-label={t("Filter this maker’s work", "कारीगर की कृतियाँ छाँटें")}
            >
              <Link
                href={path + "#work"}
                aria-current={!type ? "page" : undefined}
              >
                {t("All work", "सभी कृतियाँ")}
              </Link>
              {[...new Set(allWork.map((item) => item.type))].map((filter) => (
                <Link
                  key={filter}
                  href={href(path, { type: filter }) + "#work"}
                  aria-current={filter === type ? "page" : undefined}
                >
                  {label(locale, offerTypes[filter].title)}
                </Link>
              ))}
            </nav>
            <ListingGrid
              listings={work}
              catalogue={catalogue}
              locale={locale}
            />
          </>
        ) : (
          <p>
            {t(
              "This maker is featured through stories.",
              "इस कारीगर का काम कहानियों में दिखाया गया है।",
            )}
          </p>
        )}
      </section>
      {allWork.some(
        (item) => item.type === "made_for_you" || item.type === "commission",
      ) && (
        <section className="editorial-subsection maker-custom">
          <h2>{t("Work made for you", "आपके लिए बनी कृतियाँ")}</h2>
          {allWork
            .filter((item) => item.type === "made_for_you")
            .map((item) => (
              <p key={item.slug}>
                <TextLink to={"/shop/" + item.slug}>
                  {nameIn(locale, item.title)}
                </TextLink>
              </p>
            ))}
          {allWork.some((item) => item.type === "commission") && (
            <p>
              <TextLink to={href("/commission/new", { maker: slug })}>
                {label(locale, offerTypes.commission.action)}
              </TextLink>
            </p>
          )}
        </section>
      )}
      {stories.length > 0 && (
        <section className="editorial-subsection">
          <h2>{t("Stories and process", "कहानियाँ और बनाने की विधि")}</h2>
          <div className="journal-grid">
            {stories.map((story) => (
              <StoryCard
                key={story.slug}
                story={story}
                catalogue={catalogue}
                locale={locale}
              />
            ))}
          </div>
        </section>
      )}
      <section className="editorial-subsection profile-biography">
        <h2>{t("The maker’s practice", "कारीगर के काम का परिचय")}</h2>
        <p>{nameIn(locale, maker.biography)}</p>
        <div className="context-links">
          <CraftLinks
            slugs={maker.crafts}
            catalogue={catalogue}
            locale={locale}
            maker={slug}
          />
        </div>
      </section>
    </article>
  );
}
