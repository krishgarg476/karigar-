import Link from "next/link";
import { AudioGuide } from "@/components/creative/audio-guide";
import { savePiece } from "@/app/actions/workspace";
import { notFound } from "next/navigation";
import {
  Caption,
  CraftLinks,
  ListingGrid,
  MediaPhoto,
  TextLink,
} from "@/components/public/discovery-ui";
import {
  href,
  label,
  nameIn,
  offerTypes,
  param,
  priceText,
  purchasePath,
  translate,
  type QueryProps,
} from "@/lib/discovery";
import { discoveryContext } from "@/server/discovery";
import { getActor, getDatabase } from "@/server/runtime";
import { savedRecords } from "@/server/data/workspace-queries";
import { ObjectPreview } from "@/components/creative/model-preview";
import { PrintInspection } from "@/components/creative/print-inspection";
import { ArtworkPlacement } from "@/components/creative/artwork-placement";
import { placementModel } from "@/lib/artwork-ar";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const [{ slug }, { locale, catalogue }] = await Promise.all([
    params,
    discoveryContext(),
  ]);
  const item = catalogue.listings.find((listing) => listing.slug === slug);
  return item
    ? {
        title: nameIn(locale, item.title),
        description: nameIn(locale, item.summary),
      }
    : {};
}

export default async function Artwork({
  params,
  searchParams,
}: Props & QueryProps) {
  const [{ slug }, { locale, catalogue }, actor, query] = await Promise.all([
    params,
    discoveryContext(),
    getActor(),
    searchParams,
  ]);
  const item = catalogue.listings.find((listing) => listing.slug === slug);
  if (!item) notFound();
  const placement = placementModel(slug, item.dimensions);
  const maker = catalogue.makers.find(({ slug }) => slug === item.maker_slug);
  const region = catalogue.regions.find(
    ({ slug }) => slug === item.region_slug,
  );
  const portrait = catalogue.media.find(
    (asset) => asset.maker_slug === item.maker_slug,
  );
  const media = catalogue.media.filter(
    (asset) => asset.piece_slug === item.piece_slug,
  );
  const details = catalogue.details.find(
    ({ piece_slug }) => piece_slug === item.piece_slug,
  );
  const model =
    slug === "fluted-planter" ||
    slug === "round-shoulder-vessel" ||
    slug === "blue-earth-vase" ||
    slug === "ceramic-ring-study"
      ? slug
      : null;
  const stories = catalogue.stories.filter((story) =>
    catalogue.links.some(
      (link) =>
        link.story_slug === story.slug && link.piece_slug === item.piece_slug,
    ),
  );
  const related = catalogue.listings
    .filter((listing) => listing.maker_slug !== item.maker_slug)
    .map((listing) => ({
      listing,
      relevance:
        Number(
          stories.some((story) =>
            catalogue.links.some(
              (link) =>
                link.story_slug === story.slug &&
                link.piece_slug === listing.piece_slug,
            ),
          ),
        ) *
          4 +
        Number(listing.craft_slug === item.craft_slug) * 2 +
        Number(listing.material === item.material),
    }))
    .sort((a, b) => b.relevance - a.relevance)
    .map(({ listing }) => listing)
    .slice(0, 3);
  const offer = offerTypes[item.type];
  const saved =
    actor?.role === "buyer" &&
    (await savedRecords(await getDatabase(), actor.id)).some(
      (record) => record.kind === "Artwork" && record.slug === slug,
    );
  const t = translate(locale);
  const action =
    item.type !== "store" || item.demo_stock_available ? (
      <Link className="button-link" href={purchasePath(item)}>
        {label(locale, offer.action)}
      </Link>
    ) : null;
  const purchaseNotes = {
    store: t(
      item.demo_stock_available
        ? "A single finished piece in simulated Karigar custody. Checkout would reserve it before payment."
        : "This piece is currently unavailable.",
      item.demo_stock_available
        ? "एक तैयार कृति अभ्यास में कारीगर स्टोर के पास है। भुगतान से पहले इसे आरक्षित किया जाएगा।"
        : "यह अभ्यास कृति अभी उपलब्ध नहीं है।",
    ),
    artisan: t(
      "A finished piece held by the artisan. Availability needs confirmation before payment.",
      "तैयार कृति कारीगर के पास है। भुगतान से पहले उपलब्धता की पुष्टि ज़रूरी है।",
    ),
    made_for_you: t(
      "A new piece based on this design. Only maker-approved options can be offered.",
      "इस डिज़ाइन पर आधारित नई कृति। केवल कारीगर के मंज़ूर विकल्प उपलब्ध होंगे।",
    ),
    commission: t(
      "An enquiry starts the conversation. Scope, price and timing follow the maker’s proposal and both parties’ approval.",
      "पूछताछ से बातचीत शुरू होती है। काम, कीमत और समय पर कारीगर के प्रस्ताव के बाद दोनों पक्ष सहमति देंगे।",
    ),
  };
  return (
    <article className="site-width piece-page">
      <div className="discovery-breadcrumb">
        <Link href="/shop">{t("Shop", "दुकान")}</Link>{" "}
        <span aria-hidden="true">/</span>{" "}
        <CraftLinks
          slugs={[item.craft_slug]}
          catalogue={catalogue}
          locale={locale}
        />
      </div>
      <div className="piece-lead">
        <div className="piece-gallery">
          {media.length ? (
            media.map((asset, index) => {
              const photo = (
                <figure
                  key={asset.slug}
                  className="piece-media"
                  style={
                    index === 0
                      ? { viewTransitionName: "artwork-" + slug }
                      : undefined
                  }
                  data-reference={Boolean(asset.width && asset.width <= 400)}
                >
                  <MediaPhoto
                    media={asset}
                    locale={locale}
                    missing=""
                    eager={index === 0}
                  />
                  <Caption media={asset} locale={locale} />
                </figure>
              );
              return index > 0 ? (
                photo
              ) : (
                <PrintInspection
                  key={asset.slug}
                  locale={locale}
                  title={nameIn(locale, item.title)}
                  dimensions={item.dimensions}
                  detail={
                    <MediaPhoto media={asset} locale={locale} missing="" />
                  }
                >
                  {photo}
                </PrintInspection>
              );
            })
          ) : (
            <figure className="piece-media">
              <MediaPhoto
                locale={locale}
                missing={t("Illustration pending", "चित्र आना बाकी है")}
              />
            </figure>
          )}
          {model && (
            <ObjectPreview
              model={model}
              locale={locale}
              dimensions={item.dimensions}
            />
          )}
          {placement && <ArtworkPlacement model={placement} locale={locale} />}
        </div>
        <div className="piece-heading">
          <p className="editorial-kicker">{label(locale, offer.title)}</p>
          <h1>{nameIn(locale, item.title)}</h1>
          <p className="piece-byline">
            <Link href={"/makers/" + item.maker_slug}>
              {nameIn(locale, item.maker)}
            </Link>
            {region && (
              <>
                {" "}
                ·{" "}
                <Link href={href("/shop", { region: region.slug })}>
                  {nameIn(locale, region.name)}
                </Link>
              </>
            )}
          </p>
          <p className="piece-price">{priceText(locale, item.price_minor)}</p>
          <p className="results-note">
            {t(
              "Illustrative work · Simulated purchase",
              "उदाहरण कृति · अभ्यास खरीदारी",
            )}
          </p>
          <p>{purchaseNotes[item.type]}</p>
          {actor?.role === "buyer" && (
            <form action={savePiece.bind(null, slug, !saved, "/shop/" + slug)}>
              <button
                type="submit"
                className="editorial-link"
                aria-pressed={saved}
              >
                {saved
                  ? t("Remove saved artwork", "सहेजी कृति हटाएँ")
                  : t("Save artwork", "कृति सहेजें")}
              </button>
            </form>
          )}
          {actor?.role === "buyer" && param(query, "feedback") === "saved" && (
            <p role="status" className="save-feedback">
              {saved
                ? t("Saved to your collection", "आपके संग्रह में सहेजा गया")
                : t("Removed from your collection", "आपके संग्रह से हटाया गया")}
            </p>
          )}
          {action}
          <a className="editorial-link" href="#purchase">
            {t("Read purchase details", "खरीदारी का विवरण पढ़ें")}
          </a>
        </div>
      </div>
      <div className="piece-body">
        <section>
          <h2>{t("About the piece", "कृति के बारे में")}</h2>
          <p>{nameIn(locale, item.summary)}</p>
          <AudioGuide
            text={
              nameIn(locale, item.title) + ". " + nameIn(locale, item.summary)
            }
            language={
              locale === "hi" && nameIn(locale, item.summary) !== item.summary
                ? "hi"
                : "en"
            }
            hindi={locale === "hi"}
          />
          <TextLink to={"/story-card/artwork/" + slug}>
            {t("Print an artwork story card", "कृति का कहानी कार्ड छापें")}
          </TextLink>
        </section>
        {maker && (
          <section className="piece-maker">
            {portrait && (
              <figure className="maker-preview">
                <MediaPhoto media={portrait} locale={locale} missing="" />
                <Caption media={portrait} locale={locale} />
              </figure>
            )}
            <div>
              <h2>{t("Meet the maker", "कारीगर से मिलें")}</h2>
              <h3>{nameIn(locale, maker.name)}</h3>
              <p>{nameIn(locale, maker.biography)}</p>
              <TextLink to={"/makers/" + maker.slug}>
                {t("View the maker profile", "कारीगर की प्रोफ़ाइल देखें")}
              </TextLink>
            </div>
          </section>
        )}
        <section>
          <h2>{t("Story behind the piece", "कृति के पीछे की कहानी")}</h2>
          {stories.length ? (
            <ul>
              {stories.map((story) => (
                <li key={story.slug}>
                  <TextLink to={"/explore/" + story.slug}>
                    {nameIn(locale, story.title)}
                  </TextLink>
                </li>
              ))}
            </ul>
          ) : (
            <p>
              {t("A piece story is forthcoming.", "कृति की कहानी आना बाकी है।")}
            </p>
          )}
        </section>
        <section>
          <h2>{t("Details and care", "विवरण और देखभाल")}</h2>
          <dl className="piece-specs">
            <div>
              <dt>{t("Material", "सामग्री")}</dt>
              <dd>
                <Link href={href("/shop", { material: item.material })}>
                  {nameIn(locale, item.material)}
                </Link>
              </dd>
            </div>
            <div>
              <dt>{t("Dimensions", "आकार")}</dt>
              <dd>
                {item.dimensions ??
                  t("Agreed in the proposal", "प्रस्ताव में तय होगा")}
              </dd>
            </div>
            <div>
              <dt>{t("Craft", "शिल्प")}</dt>
              <dd>
                <CraftLinks
                  slugs={[item.craft_slug]}
                  catalogue={catalogue}
                  locale={locale}
                />
              </dd>
            </div>
            <div>
              <dt>{t("Care", "देखभाल")}</dt>
              <dd>
                {details?.care
                  ? nameIn(locale, details.care)
                  : t("To be confirmed", "पुष्टि बाकी है")}
              </dd>
            </div>
            <div>
              <dt>{t("Handmade variation", "हस्तनिर्माण में अंतर")}</dt>
              <dd>
                {details?.variation
                  ? nameIn(locale, details.variation)
                  : t("To be confirmed", "पुष्टि बाकी है")}
              </dd>
            </div>
          </dl>
        </section>
        <section id="purchase">
          <h2>{t("Purchase information", "खरीदारी की जानकारी")}</h2>
          <p>{nameIn(locale, item.terms)}</p>
          <p>
            {t(
              "Charges, dispatch estimates and any applicable terms will be shown before a future commitment. Delivery, custody and payment are simulated in this project.",
              "भविष्य में किसी प्रतिबद्धता से पहले शुल्क, भेजने का अनुमान और लागू शर्तें दिखाई जाएँगी। इस परियोजना में डिलीवरी, वस्तु की अभिरक्षा और भुगतान अभ्यास हैं।",
            )}
          </p>
          <TextLink to="/help">
            {t("Help and support", "मदद और सहायता")}
          </TextLink>
        </section>
        <section>
          <h2>{t("More from this maker", "इस कारीगर की और कृतियाँ")}</h2>
          <ListingGrid
            listings={catalogue.listings.filter(
              (listing) =>
                listing.maker_slug === item.maker_slug &&
                listing.slug !== item.slug,
            )}
            catalogue={catalogue}
            locale={locale}
          />
        </section>
        <section>
          <h2>{t("You might also like", "ये कृतियाँ भी पसंद आ सकती हैं")}</h2>
          <ListingGrid
            listings={related}
            catalogue={catalogue}
            locale={locale}
          />
        </section>
      </div>
      {action && (
        <aside
          className="piece-action-bar"
          aria-label={t("Purchase action", "खरीदारी का विकल्प")}
        >
          <div>
            <strong>{nameIn(locale, item.title)}</strong>
            <span>{priceText(locale, item.price_minor)}</span>
          </div>
          {action}
        </aside>
      )}
    </article>
  );
}
