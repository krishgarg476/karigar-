import Link from "next/link";
import { journalFeatures } from "@/lib/journal-features";
import { notFound } from "next/navigation";
import {
  addStoryComment,
  reportStory,
  setStorySignal,
} from "@/app/actions/discovery";
import {
  Caption,
  CraftLinks,
  Intro,
  ListingGrid,
  MediaPhoto,
  TextLink,
} from "@/components/public/discovery-ui";
import { StoryShare } from "@/components/public/story-share";
import { AudioGuide } from "@/components/creative/audio-guide";
import {
  dictionaryLabel,
  formatLabels,
  href,
  nameIn,
  originLabels,
  param,
  subjectLabels,
  translate,
  type QueryProps,
} from "@/lib/discovery";
import { storyDiscussion, type Signal } from "@/server/data/journal";
import { discoveryContext } from "@/server/discovery";
import { getActor, getDatabase } from "@/server/runtime";

type Props = QueryProps & { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const [{ slug }, { locale, catalogue }] = await Promise.all([
    params,
    discoveryContext(),
  ]);
  const story = catalogue.stories.find((story) => story.slug === slug);
  return story ? { title: nameIn(locale, story.title) } : {};
}

export default async function Story({ params, searchParams }: Props) {
  const [{ slug }, query, { locale, catalogue }, actor] = await Promise.all([
    params,
    searchParams,
    discoveryContext(),
    getActor(),
  ]);
  const story = catalogue.stories.find((item) => item.slug === slug);
  if (!story) notFound();
  const t = translate(locale);
  const path = "/explore/" + slug;
  const attachments = catalogue.media.filter(
    (image) => image.story_slug === slug,
  );
  const maker = catalogue.makers.find((item) => item.slug === story.maker_slug);
  const region = catalogue.regions.find(
    (item) => item.slug === story.region_slug,
  );
  const related = catalogue.listings.filter((listing) =>
    catalogue.links.some(
      (link) => link.story_slug === slug && link.listing_slug === listing.slug,
    ),
  );
  const discussion = await storyDiscussion(await getDatabase(), slug, actor);
  const signals: [Signal, string][] = [
    ["reaction", t("Appreciate", "पसंद करें")],
    ["save", t("Save story", "कहानी सहेजें")],
    ["learn", t("Interested in learning", "और जानना चाहता हूँ")],
  ];
  if (related.length)
    signals.push([
      "buy_interest",
      t("Interested in work like this", "इस तरह के काम में रुचि है"),
    ]);
  const feedback = param(query, "feedback");
  const feature = Object.hasOwn(journalFeatures, slug)
    ? journalFeatures[slug as keyof typeof journalFeatures]
    : null;
  return (
    <article className="site-width collection-page story-detail">
      <div className="reading-meter" aria-hidden="true" />
      <div className="discovery-breadcrumb">
        <Link href="/explore">{t("Explore", "खोजें")}</Link>{" "}
        <span aria-hidden="true">/</span>
        <Link href={href("/explore", { subject: story.subject })}>
          {dictionaryLabel(locale, subjectLabels, story.subject)}
        </Link>
      </div>
      <Intro
        eyebrow={dictionaryLabel(locale, originLabels, story.origin)}
        title={
          locale === "hi" && feature
            ? feature.altTitle
            : nameIn(locale, story.title)
        }
      >
        {feature && <p>{feature.subtitle[locale === "hi" ? 1 : 0]}</p>}
        <p>
          {t("By", "लेखक")} {nameIn(locale, story.attribution)} ·{" "}
          {dictionaryLabel(locale, formatLabels, story.format)}
        </p>
        <p className="trust-note">
          {feature
            ? t(
                "Researched craft reading · Illustrative images",
                "शोध पर आधारित शिल्प अध्ययन · चित्र उदाहरण हैं",
              )
            : story.maker_confirmed
              ? t("Maker confirmed", "कारीगर ने पुष्टि की है")
              : t("Maker confirmation pending", "कारीगर की पुष्टि बाकी है")}
          {!feature && story.illustrative && (
            <> · {t("Illustrated study", "चित्रित अध्ययन")}</>
          )}
        </p>
      </Intro>
      <AudioGuide
        text={
          feature && locale === "hi"
            ? feature.subtitle[1]
            : story.title + ". " + story.body
        }
        language={
          feature && locale === "hi"
            ? "hi"
            : /\p{Script=Devanagari}/u.test(story.body)
              ? "hi"
              : "en"
        }
        hindi={locale === "hi"}
        title={
          feature && locale === "hi"
            ? "परिचय सुनें"
            : t("Listen to the story", "कहानी सुनें")
        }
      />
      <nav
        className="chapter-index story-index"
        aria-label={t("Story sections", "कहानी के भाग")}
      >
        <a href="#story-text">{t("The story", "कहानी")}</a>
        {related.length > 0 && (
          <a href="#story-artwork">{t("Related artwork", "संबंधित कृतियाँ")}</a>
        )}
        <a href="#discussion">{t("Discussion", "बातचीत")}</a>
        <Link href={"/story-card/story/" + slug}>
          {t("Story card", "कहानी कार्ड")}
        </Link>
      </nav>
      {feedback === "published" && (
        <p role="status" className="access-feedback">
          {t(
            "Your story is published in this local preview.",
            "आपकी कहानी इस स्थानीय अभ्यास में प्रकाशित हो गई है।",
          )}
        </p>
      )}
      {attachments.length > 0 && (
        <div className="story-detail-media">
          {attachments.map((media, index) => (
            <figure
              key={media.slug}
              style={
                index === 0
                  ? { viewTransitionName: "story-" + slug }
                  : undefined
              }
            >
              <MediaPhoto
                media={media}
                locale={locale}
                missing=""
                eager={index === 0}
              />
              <Caption media={media} locale={locale} />
            </figure>
          ))}
        </div>
      )}
      <div className="story-detail-copy" id="story-text">
        {nameIn(locale, story.body)
          .split(/\n\s*\n/)
          .map((paragraph, index) => (
            <div key={index} lang={feature ? "en" : undefined}>
              {feature && index > 0 && <h2>{feature.sections[index - 1]}</h2>}
              <p className="story-prose">{paragraph}</p>
            </div>
          ))}
        {feature && (
          <aside
            className="story-reading-sources"
            aria-label={t("References", "संदर्भ")}
          >
            <h2>{t("Further reading", "आगे पढ़ें")}</h2>
            <ul>
              {feature.sources.map((source) => (
                <li key={source.href}>
                  <a className="editorial-link" href={source.href}>
                    {source.label}
                  </a>
                </li>
              ))}
            </ul>
          </aside>
        )}
        {story.public_maker_source && (
          <div className="maker-source">
            <p>
              {t(
                "Details attributed to the maker by the contributor",
                "योगदानकर्ता के अनुसार कारीगर से मिले विवरण",
              )}
            </p>
            <p>{story.public_maker_source}</p>
          </div>
        )}
        {story.maker_credit && (
          <p>
            <strong>
              {t(
                "Maker credit supplied by the contributor",
                "योगदानकर्ता के अनुसार कारीगर का नाम",
              )}
            </strong>{" "}
            {story.maker_credit}
          </p>
        )}
        {story.location_context && (
          <p>
            <strong>
              {t(
                "Place described by the contributor",
                "योगदानकर्ता के अनुसार जगह",
              )}
            </strong>{" "}
            {story.location_context}
          </p>
        )}
        <div className="context-links">
          {maker && (
            <TextLink to={"/makers/" + maker.slug}>
              {nameIn(locale, maker.name)}
            </TextLink>
          )}
          {story.craft_slug && (
            <CraftLinks
              slugs={[story.craft_slug]}
              catalogue={catalogue}
              locale={locale}
            />
          )}
          {region && (
            <Link href={href("/shop", { region: region.slug })}>
              {nameIn(locale, region.name)}
            </Link>
          )}
        </div>
      </div>
      {related.length > 0 && (
        <section className="editorial-subsection" id="story-artwork">
          <h2>{t("Related artwork", "संबंधित कृतियाँ")}</h2>
          <ListingGrid
            listings={related}
            catalogue={catalogue}
            locale={locale}
          />
        </section>
      )}
      <section
        id="discussion"
        className="story-discussion editorial-subsection"
      >
        <h2>{t("Discussion", "बातचीत")}</h2>
        <p className="results-note">
          {discussion.reactionCount}{" "}
          {t(
            discussion.reactionCount === 1 ? "appreciation" : "appreciations",
            "पसंद",
          )}
        </p>
        {feedback === "reported" && (
          <p role="status" className="access-feedback">
            {t(
              "Your report was recorded privately.",
              "आपकी रिपोर्ट निजी तौर पर दर्ज कर ली गई है।",
            )}
          </p>
        )}
        {feedback === "invalid" && (
          <p role="alert" className="access-feedback">
            {t("Check the form and try again.", "फ़ॉर्म जाँचें और फिर कोशिश करें।")}
          </p>
        )}
        {actor?.role === "buyer" ? (
          <>
            <div className="story-actions">
              {signals.map(([kind, text]) => {
                const active = discussion.ownSignals.has(kind);
                return (
                  <form
                    key={kind}
                    action={setStorySignal.bind(null, slug, kind, !active)}
                  >
                    <button
                      className="button-link button-link-outline"
                      aria-pressed={active}
                    >
                      {text}
                    </button>
                  </form>
                );
              })}
            </div>
            <p className="micro-copy">
              {t(
                "An interest signal lets Karigar know what you want to learn about or find. Purchases have their own steps.",
                "रुचि जताने से कारीगर को पता चलता है कि आप क्या जानना या खोजना चाहते हैं। खरीदारी की प्रक्रिया अलग है।",
              )}
            </p>
            <div className="story-utilities">
              <StoryShare
                path={path}
                labels={{
                  title: t("Share story", "कहानी साझा करें"),
                  field: t("Story link", "कहानी का लिंक"),
                  copy: t("Copy link", "लिंक कॉपी करें"),
                  copied: t("Link copied.", "लिंक कॉपी हो गया।"),
                  manual: t(
                    "Select the link and copy it.",
                    "लिंक चुनें और कॉपी करें।",
                  ),
                }}
              />
              <details className="interaction-details">
                <summary>{t("Report story", "कहानी की रिपोर्ट करें")}</summary>
                <form
                  action={reportStory.bind(null, slug)}
                  className="access-form"
                >
                  <div className="editorial-field">
                    <label htmlFor="report-reason">{t("Reason", "कारण")}</label>
                    <select id="report-reason" name="reason" required>
                      <option value="accuracy">
                        {t("Accuracy or attribution", "सटीकता या श्रेय")}
                      </option>
                      <option value="rights">
                        {t("Media rights", "चित्रों के अधिकार")}
                      </option>
                      <option value="privacy">
                        {t("Privacy", "गोपनीयता")}
                      </option>
                      <option value="other">{t("Other", "अन्य")}</option>
                    </select>
                  </div>
                  <label>
                    {t(
                      "Details for Karigar (private)",
                      "कारीगर के लिए विवरण (निजी)",
                    )}
                    <textarea name="details" maxLength={600} rows={3} />
                  </label>
                  <button className="button-link">
                    {t("Send report", "रिपोर्ट भेजें")}
                  </button>
                </form>
              </details>
            </div>
            <form
              className="access-form"
              action={addStoryComment.bind(null, slug)}
            >
              <label>
                {t("Public comment", "सार्वजनिक टिप्पणी")}
                <textarea name="comment" rows={3} required maxLength={600} />
              </label>
              <p className="micro-copy">
                {t(
                  "Your display name appears with your comment.",
                  "आपका प्रदर्शन नाम टिप्पणी के साथ दिखाई देगा।",
                )}
              </p>
              <button className="button-link">
                {t("Post comment", "टिप्पणी प्रकाशित करें")}
              </button>
            </form>
          </>
        ) : actor ? (
          <p>
            {t(
              "Story interactions are available in buyer accounts.",
              "कहानी पर प्रतिक्रिया के लिए खरीदार खाता चाहिए।",
            )}
          </p>
        ) : (
          <TextLink to="/sign-in">
            {t(
              "Sign in to join the discussion, save or share",
              "बातचीत, सहेजने या साझा करने के लिए साइन इन करें",
            )}
          </TextLink>
        )}
        {discussion.comments.length > 0 && (
          <ul className="story-comments">
            {discussion.comments.map((comment) => (
              <li key={comment.id}>
                <strong>{comment.attribution}</strong>
                <p>{comment.body}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </article>
  );
}
