import Image from "next/image";
import { LocalSpecialties } from "@/components/public/local-specialties";
import Link from "next/link";
import { ClayStudy } from "@/components/creative/clay-study";
import { AtelierFilm, FilmMotionControl } from "@/components/creative/film";
import { FilmStudies, MaterialFilms } from "@/components/creative/film-studies";
import { CraftAtlas } from "@/components/creative/craft-atlas";
import { GalleryExperience } from "@/components/creative/model-preview";
import { MakerRail } from "@/components/creative/maker-rail";
import { AtelierSound } from "@/components/creative/atelier-sound";
import { LanguageRelay } from "@/components/creative/language-relay";
import { AudioGuide } from "@/components/creative/audio-guide";
import { BlockMark, LoomThread } from "@/components/creative/loom-motifs";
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

export async function HomeView() {
  const { locale, catalogue } = await discoveryContext();
  const t = translate(locale);
  const exhibits = [
    [
      "round-shoulder-vessel",
      t("Round shoulder vessel", "गोल कंधे वाला पात्र"),
      t("Wheel lines around a full shoulder.", "गोल कंधे पर चाक की रेखाएँ।"),
    ],
    [
      "blue-earth-vase",
      t("Blue-earth vase", "नीली ग्लेज़ वाला फूलदान"),
      t(
        "Dark glaze meets a pale clay foot.",
        "गहरी ग्लेज़ और हल्का मिट्टी का आधार।",
      ),
    ],
    [
      "ceramic-ring-study",
      t("Ceramic ring study", "मिट्टी के छल्ले का अध्ययन"),
      t(
        "A thick ceramic loop with an exposed earthen edge.",
        "खुले मिट्टी के किनारे वाला मोटा छल्ला।",
      ),
    ],
    [
      "fluted-planter",
      t("Fluted planter", "धारीदार गमला"),
      t("Vertical flutes catch the light.", "खाँचों पर पड़ती रोशनी।"),
    ],
  ] as const;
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
      <div className="reading-meter" aria-hidden="true" />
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
            src="/assets/videos/web/video-01-hero-pottery.webp"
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
        </div>
        <AtelierFilm clip="video-01-hero-pottery" decorative loop />
      </section>

      <nav
        className="site-width chapter-index"
        aria-label={t("Homepage chapters", "मुखपृष्ठ के अध्याय")}
      >
        <a href="#earth-to-art">{t("The clay study", "मिट्टी का अध्ययन")}</a>
        <a href="#journal">{t("The craft journal", "शिल्प पत्रिका")}</a>
        <a href="#living-gallery">{t("The gallery", "दीर्घा")}</a>
        <a href="#collection">{t("The collection", "संग्रह")}</a>
        <a href="#local-specialties">{t("Local specialties", "स्थानीय शिल्प")}</a>
        <a href="#craft-atlas">{t("Craft atlas", "शिल्प का भूगोल")}</a>
        <FilmMotionControl locale={locale} />
        <AtelierSound locale={locale} />
      </nav>
      <div className="site-width atelier-chapter">
        <LocalSpecialties catalogue={catalogue} locale={locale} />
      </div>
      <section
        id="earth-to-art"
        className="site-width atelier-chapter clay-chapter-cinematic"
      >
        <div className="atelier-heading">
          <p className="editorial-kicker">
            {t("Material and process", "सामग्री और बनाने की विधि")}
          </p>
          <h2>{t("Earth takes form.", "मिट्टी आकार लेती है।")}</h2>
          <p>
            {t(
              "Follow four moments on the wheel, from centred clay to the finished wet form. An illustrated process study.",
              "चाक पर तैयार मिट्टी से बनी गीली कृति तक चार चरण देखें। यह प्रक्रिया का उदाहरण है।",
            )}
          </p>
        </div>
        <ClayStudy locale={locale} />
      </section>

      <section id="journal" className="atelier-chapter atlas-tint">
        <div className="site-width">
          <div className="chapter-header atelier-heading">
            <div>
              <p className="editorial-kicker stamp-kicker">
                <BlockMark />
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
          <FilmStudies locale={locale} />
          <MaterialFilms locale={locale} />
          <TextLink to="/workshop">
            {t("Explore the workshop studies", "कार्यशाला के अध्ययन देखें")}
          </TextLink>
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
        <GalleryExperience
          locale={locale}
          entries={exhibits.map(([slug, name, description]) => ({
            slug,
            name,
            description,
            listed: catalogue.listings.some((item) => item.slug === slug),
          }))}
          poster={
            <figure>
              <StaticPhoto image={imagePack.gallery} locale={locale} />
              <figcaption>
                {t("Gallery concept illustration", "काल्पनिक दीर्घा का चित्र")}
              </figcaption>
            </figure>
          }
        />
        <AudioGuide
          language={locale}
          hindi={locale === "hi"}
          title={t("Listen to the gallery introduction", "दीर्घा का परिचय सुनें")}
          text={t(
            "Take a moment at the entrance. The sandstone plinths bring four ceramic studies to eye level. Begin with the rounded shoulder of the first vessel, then compare its curve with the fluted planter and the open space at the centre of the ceramic ring.",
            "प्रवेश पर कुछ पल ठहरें। बलुआ पत्थर के आधार पर मिट्टी की चार कृतियाँ आँखों की ऊँचाई पर रखी हैं। पहले पात्र का गोल कंधा देखें, फिर उसकी वक्र रेखा की तुलना धारियों वाले गमले और मिट्टी के छल्ले के बीच की खुली जगह से करें।",
          )}
        />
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
              shared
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

      <div className="atelier-thread-wrap site-width">
        <LoomThread />
      </div>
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
          <MakerRail locale={locale}>
            {makers.map((maker) => (
              <MakerCard
                key={maker.slug}
                maker={maker}
                catalogue={catalogue}
                locale={locale}
              />
            ))}
          </MakerRail>
        </div>
      </section>

      <section
        id="craft-atlas"
        className="site-width atelier-chapter atlas-chapter"
      >
        <div className="atelier-heading">
          <p className="editorial-kicker">{t("Craft atlas", "शिल्प का भूगोल")}</p>
          <h2>{t("Discover by place.", "जगह के ज़रिए खोजें।")}</h2>
          <p>
            {t(
              "Browse the collection by region. The collection covers Jaipur and Prayagraj, the two regions featured in this preview.",
              "क्षेत्र के अनुसार संग्रह देखें। जयपुर और प्रयागराज इस अभ्यास में उदाहरण के तौर पर हैं।",
            )}
          </p>
        </div>
        <CraftAtlas
          locale={locale}
          regions={catalogue.regions.map((region) => {
            const story = catalogue.stories.find(
              ({ slug }) =>
                slug ===
                (region.slug === "jaipur"
                  ? "clay-and-light"
                  : "two-lines-of-thread"),
            );
            return {
              ...region,
              feature: story && {
                slug: story.slug,
                title: story.title,
                media: catalogue.media.find(
                  (asset) => asset.story_slug === story.slug,
                ),
              },
            };
          })}
        />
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
          <LanguageRelay locale={locale} />
          <TextLink to="/how-it-works">
            {t("How commissions work", "नई कृति बनवाने की प्रक्रिया")}
          </TextLink>
        </div>
      </section>

      <section id="closing" className="atelier-closing">
        <div className="site-width atelier-heading closing-copy">
          <BlockMark className="closing-stamp" />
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
        <AtelierFilm clip="video-07-closing" decorative />
      </section>
    </div>
  );
}
