import Image from "next/image";
import Link from "next/link";
import {
  ListingCard,
  MakerCard,
  StaticPhoto,
  StoryCard,
  TextLink,
} from "@/components/public/discovery-ui";
import { href, nameIn, translate } from "@/lib/discovery";
import { imagePack } from "@/lib/editorial-assets";
import { discoveryContext } from "@/server/discovery";

export default async function Home() {
  const { locale, catalogue } = await discoveryContext();
  const t = translate(locale);
  const feature = catalogue.stories.find(
    ({ slug }) => slug === "clay-and-light",
  );
  const journal = [
    "two-lines-of-thread",
    "where-the-blue-stops",
    "space-between-impressions",
  ].flatMap((slug) => catalogue.stories.filter((story) => story.slug === slug));
  const collection = [
    "low-clay-bowl",
    "border-cloth",
    "fluted-planter",
    "woven-wall-study",
    "brass-peacock",
    "blue-flower-jar",
    "lattice-wood-box",
    "madder-repeat-cloth",
  ].flatMap((slug) =>
    catalogue.listings.filter((listing) => listing.slug === slug),
  );
  const makers = [
    "courtyard-clay",
    "river-loom",
    "kiln-margin",
    "ochre-repeat",
  ].flatMap((slug) => catalogue.makers.filter((maker) => maker.slug === slug));
  return (
    <div className="living-atelier">
      <section
        id="arrival"
        className="atelier-hero"
        aria-labelledby="home-title"
      >
        <picture className="atelier-hero-art">
          <source
            media="(max-width: 640px)"
            srcSet={imagePack.arrivalMobile.src}
            width={540}
            height={960}
          />
          <Image
            src={imagePack.arrival.src}
            width={1280}
            height={720}
            unoptimized
            fetchPriority="high"
            loading="eager"
            alt={
              locale === "hi" ? imagePack.arrival.altHi : imagePack.arrival.alt
            }
          />
        </picture>
        <div className="site-width atelier-hero-inner">
          <div className="atelier-hero-copy">
            <p className="editorial-kicker">
              {t("The Living Atelier", "जीवंत कार्यशाला")}
            </p>
            <h1 id="home-title">
              {t(
                "Every piece begins with a pair of hands.",
                "हर कृति की शुरुआत किसी के हाथों से होती है।",
              )}
            </h1>
            <p>
              {t(
                "Discover the stories, skill and people behind India’s handmade work.",
                "भारत में हाथ से बनी कृतियों के पीछे की कहानियाँ, हुनर और लोग जानें।",
              )}
            </p>
            <div className="hero-actions">
              <Link className="button-link" href="/explore">
                {t("Explore stories", "कहानियाँ देखें")}
              </Link>
              <Link className="button-link button-link-outline" href="/shop">
                {t("Browse the shop", "दुकान देखें")}
              </Link>
            </div>
          </div>
          <p className="atelier-credit">
            {t("DEMO · AI illustration", "डेमो · एआई उदाहरण")}
          </p>
        </div>
      </section>

      <section
        id="earth-to-art"
        className="site-width atelier-chapter clay-chapter"
      >
        <div className="atelier-heading">
          <p className="editorial-kicker">
            {t("Material and process", "सामग्री और बनाने की विधि")}
          </p>
          <h2>{t("Earth takes form.", "मिट्टी आकार लेती है।")}</h2>
          <p>
            {t(
              "Watch the profile change from a mound of prepared clay to a shaped vessel in two staged stills.",
              "दो उदाहरण चित्रों में देखें कि तैयार मिट्टी से पात्र का आकार कैसे उभरता है।",
            )}
          </p>
        </div>
        <div className="clay-stills">
          <figure>
            <StaticPhoto image={imagePack.clay} locale={locale} />
            <figcaption>
              {t("Prepared clay", "तैयार मिट्टी")} · {t("AI study", "एआई अध्ययन")}
            </figcaption>
          </figure>
          <figure>
            <StaticPhoto image={imagePack.formed} locale={locale} />
            <figcaption>
              {t("Shaped vessel on the wheel", "चाक पर आकार लिया पात्र")} ·{" "}
              {t("AI study", "एआई अध्ययन")}
            </figcaption>
          </figure>
        </div>
      </section>

      <section id="journal" className="atelier-chapter atlas-tint">
        <div className="site-width">
          <div className="chapter-header atelier-heading">
            <div>
              <p className="editorial-kicker">
                {t("The craft journal", "शिल्प पत्रिका")}
              </p>
              <h2>{t("Look a little closer.", "थोड़ा और करीब से देखें।")}</h2>
            </div>
            <TextLink to="/explore">
              {t("See all stories", "सभी कहानियाँ देखें")}
            </TextLink>
          </div>
          <div className="home-journal">
            {feature && (
              <StoryCard
                story={feature}
                catalogue={catalogue}
                locale={locale}
              />
            )}
            {journal.length > 0 && (
              <div className="home-journal-companions">
                {journal.map((story) => (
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
        </div>
      </section>

      <section
        id="living-gallery"
        className="site-width atelier-chapter gallery-chapter"
      >
        <div className="atelier-heading">
          <p className="editorial-kicker">
            {t("The living gallery", "जीवंत दीर्घा")}
          </p>
          <h2>
            {t("A room for handmade work.", "हाथ की कृतियों के लिए एक जगह।")}
          </h2>
          <TextLink to="/shop">
            {t("Explore the collection", "संग्रह देखें")}
          </TextLink>
        </div>
        <figure>
          <StaticPhoto image={imagePack.gallery} locale={locale} />
          <figcaption>
            {t(
              "Imagined gallery · AI concept still",
              "काल्पनिक दीर्घा · एआई उदाहरण चित्र",
            )}
          </figcaption>
        </figure>
      </section>

      <section id="collection" className="site-width atelier-chapter">
        <div className="chapter-header atelier-heading">
          <div>
            <p className="editorial-kicker">{t("The collection", "संग्रह")}</p>
            <h2>
              {t("Find a piece to live with.", "घर में जगह पाने वाली एक कृति।")}
            </h2>
          </div>
          <TextLink to="/shop">{t("Visit the shop", "दुकान देखें")}</TextLink>
        </div>
        <div className="listing-grid home-listings">
          {collection.map((item) => (
            <ListingCard
              key={item.slug}
              item={item}
              catalogue={catalogue}
              locale={locale}
            />
          ))}
        </div>
        <ul className="atlas-links home-craft-links">
          {catalogue.crafts.map((craft) => (
            <li key={craft.slug}>
              <TextLink to={href("/shop", { craft: craft.slug })}>
                {nameIn(locale, craft.name)}
              </TextLink>
            </li>
          ))}
        </ul>
      </section>

      <section
        id="makers"
        className="atelier-chapter makers-chapter atlas-tint"
      >
        <div className="site-width">
          <div className="chapter-header atelier-heading">
            <div>
              <p className="editorial-kicker">
                {t("In the workshop", "कार्यशाला में")}
              </p>
              <h2>{t("Meet the makers.", "कारीगरों से मिलें।")}</h2>
            </div>
            <TextLink to="/makers">
              {t("Maker directory", "कारीगरों की सूची")}
            </TextLink>
          </div>
          <div className="home-makers">
            {makers.map((maker) => (
              <MakerCard
                key={maker.slug}
                maker={maker}
                catalogue={catalogue}
                locale={locale}
              />
            ))}
          </div>
        </div>
      </section>

      <section
        id="craft-atlas"
        className="site-width atelier-chapter atlas-chapter"
      >
        <figure>
          <StaticPhoto image={imagePack.indigo} locale={locale} />
          <figcaption>
            {t(
              "Indigo on cotton · AI material study",
              "सूती कपड़े पर नील · एआई सामग्री अध्ययन",
            )}
          </figcaption>
        </figure>
        <div className="atelier-heading">
          <p className="editorial-kicker">{t("Craft atlas", "शिल्प का भूगोल")}</p>
          <h2>{t("Discover by place.", "जगह के ज़रिए खोजें।")}</h2>
          <p>
            {t(
              "Browse the collection by region. Jaipur and Prayagraj are example locations in this demo.",
              "क्षेत्र के अनुसार संग्रह देखें। जयपुर और प्रयागराज इस डेमो में उदाहरण के तौर पर हैं।",
            )}
          </p>
          <ul className="atlas-links">
            {catalogue.regions.map((region) => (
              <li key={region.slug}>
                <TextLink to={href("/shop", { region: region.slug })}>
                  {nameIn(locale, region.name)}
                </TextLink>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section
        id="communication"
        className="atelier-chapter conversation-chapter"
      >
        <div className="site-width">
          <div className="atelier-heading">
            <p className="editorial-kicker">
              {t("A conversation across languages", "भाषाओं के पार बातचीत")}
            </p>
            <h2>
              {t("You write. The maker speaks.", "आप लिखते हैं। कारीगर बोलते हैं।")}
            </h2>
          </div>
          <ol className="relay-steps">
            <li>
              <strong>{t("Describe the idea", "अपना विचार बताएँ")}</strong>
              <p>
                {t(
                  "Share a brief and references in writing.",
                  "ब्रीफ़ और संदर्भ लिखकर साझा करें।",
                )}
              </p>
            </li>
            <li>
              <strong>
                {t("The maker replies later", "कारीगर बाद में जवाब देते हैं")}
              </strong>
              <p>
                {t(
                  "A future demo call can relay the brief in the maker’s language.",
                  "भविष्य का डेमो कॉल ब्रीफ़ को कारीगर की भाषा में सुना सकेगा।",
                )}
              </p>
            </li>
            <li>
              <strong>{t("Review both versions", "दोनों रूप देखें")}</strong>
              <p>
                {t(
                  "Keep the original and translated reply together. The maker and buyer make the decisions.",
                  "मूल और अनूदित जवाब साथ रखें। फ़ैसला कारीगर और खरीदार करते हैं।",
                )}
              </p>
            </li>
          </ol>
          <TextLink to="/how-it-works">
            {t("How commissions will work", "नई कृति बनवाने की प्रक्रिया")}
          </TextLink>
        </div>
      </section>

      <section id="closing" className="atelier-closing">
        <div className="site-width atelier-heading">
          <h2>
            {t(
              "Let makers create. Let their work travel.",
              "कारीगर रचें। उनका काम दूर तक पहुँचे।",
            )}
          </h2>
          <div className="hero-actions">
            <Link className="button-link" href="/explore">
              {t("Explore the journal", "पत्रिका देखें")}
            </Link>
            <Link className="button-link button-link-outline" href="/shop">
              {t("Browse the shop", "दुकान देखें")}
            </Link>
            <TextLink to="/explore/contribute">
              {t("Contribute a story", "कहानी साझा करें")}
            </TextLink>
          </div>
        </div>
      </section>
    </div>
  );
}
