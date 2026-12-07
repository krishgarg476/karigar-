import Image from "next/image";
import { TextileStudy } from "@/components/creative/textile-study";
import { ImmersiveWorkshop } from "@/components/creative/immersive-workshop";
import { AtelierSound } from "@/components/creative/atelier-sound";
import { AudioGuide } from "@/components/creative/audio-guide";
import { Intro, TextLink } from "@/components/public/discovery-ui";
import { translate } from "@/lib/discovery";
import { discoveryContext } from "@/server/discovery";

const stations = [
  {
    id: "wheel",
    label: ["Wheel and clay", "चाक और मिट्टी"],
    description: [
      "Follow the shoulder where the rising wall starts to turn inward. Read the changing outline before looking for tool marks.",
      "जहाँ उठती दीवार भीतर मुड़ती है वहाँ पात्र का कंधा देखें। औज़ार के निशानों से पहले बदलती बाहरी रेखा पर ध्यान दें।",
    ],
    file: "img-03-g04-shaping-vessel",
    alt: ["Hands shaping clay on a wheel", "चाक पर मिट्टी को आकार देते हाथ"],
    stories: ["hands-on-the-wheel", "clay-and-light"],
    craft: "ceramics",
  },
  {
    id: "loom",
    label: ["Loom and threads", "करघा और धागे"],
    description: [
      "Find the threads stretched along the loom. Follow the edge of the cloth to see how long lines and crossing threads play different roles.",
      "करघे पर तने धागे देखें। कपड़े के किनारे से समझें कि लंबे धागे और आर-पार जाते धागे अलग काम करते हैं।",
    ],
    file: "img-03-g20-loom-threads",
    alt: ["Lines of thread stretched across a loom", "करघे पर तने हुए धागे"],
    stories: ["indigo-at-the-edge", "two-lines-of-thread"],
    craft: "textiles",
  },
  {
    id: "block",
    label: ["Block and impression", "छापा और उसकी छाप"],
    description: [
      "Look at the side of the block that meets the cloth. The space between impressions helps give a repeated motif its rhythm.",
      "कपड़े से मिलने वाली छापे की सतह देखें। छापों के बीच की जगह पैटर्न को लय देती है।",
    ],
    file: "img-03-g21-wooden-block-impression",
    alt: [
      "Illustration of a carved block above printed cloth",
      "छपे कपड़े के ऊपर नक्काशीदार छापे का चित्रण",
    ],
    stories: ["the-space-a-block-leaves", "space-between-impressions"],
    craft: "block-print",
  },
] as const;

export default async function Workshop() {
  const { locale, catalogue } = await discoveryContext();
  const t = translate(locale),
    i = locale === "hi" ? 1 : 0;
  return (
    <section className="site-width collection-page workshop-page">
      <Intro
        eyebrow={t("Process studies", "प्रक्रिया के अध्ययन")}
        title={t("Inside the workshop", "कार्यशाला के भीतर")}
      >
        <p>
          {t(
            "An illustrated workshop with three places to look closely at tools, materials and marks.",
            "औज़ारों, सामग्रियों और उनके निशानों को पास से देखने के लिए तीन जगहों वाला कार्यशाला चित्रण।",
          )}
        </p>
      </Intro>
      <ImmersiveWorkshop locale={locale} />
      <AtelierSound locale={locale} />
      <nav
        aria-label={t("Workshop stations", "कार्यशाला की जगहें")}
        className="chapter-index workshop-index"
      >
        {stations.map((station) => (
          <a
            key={station.id}
            className="editorial-link"
            href={"#" + station.id}
          >
            {station.label[i]}
          </a>
        ))}
        <a className="editorial-link" href="#textile-study">
          {t("Textile study", "कपड़े का अध्ययन")}
        </a>
      </nav>
      <div className="workshop-stations">
        {stations.map((station) => {
          const story = station.stories.find((slug) =>
            catalogue.stories.some((item) => item.slug === slug),
          );
          return (
            <section id={station.id} key={station.id}>
              <Image
                src={"/assets/images/process/" + station.file + ".webp"}
                alt={station.alt[i]}
                width={320}
                height={400}
                unoptimized
              />
              <h2>{station.label[i]}</h2>
              <p>{station.description[i]}</p>
              <AudioGuide
                text={station.label[i] + ". " + station.description[i]}
                language={locale}
                hindi={i === 1}
                title={t("Listen to this process", "इस प्रक्रिया को सुनें")}
              />
              {story ? (
                <TextLink to={"/explore/" + story}>
                  {t("Read the process story", "प्रक्रिया की कहानी पढ़ें")}
                </TextLink>
              ) : (
                catalogue.crafts.some(
                  (craft) => craft.slug === station.craft,
                ) && (
                  <TextLink to={"/shop?craft=" + station.craft}>
                    {t("See related work", "संबंधित काम देखें")}
                  </TextLink>
                )
              )}
            </section>
          );
        })}
      </div>
      <section id="textile-study" className="workshop-study">
        <h2>{t("Pattern at the loom", "करघे पर पैटर्न")}</h2>
        <p>
          {t(
            "Change the repeat and the distance between its marks. This study is separate from the maker’s approved product choices.",
            "दोहराव और उसके निशानों के बीच की दूरी बदलें। यह अध्ययन कारीगर के मंज़ूर विकल्पों से अलग है।",
          )}
        </p>
        <TextileStudy locale={locale} />
        <TextLink to="/shop?collection=thread-texture">
          {t("See the textile collection", "कपड़े का संग्रह देखें")}
        </TextLink>
      </section>
    </section>
  );
}
