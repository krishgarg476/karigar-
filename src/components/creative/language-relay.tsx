import type { Locale } from "@/lib/i18n";
import { translate } from "@/lib/discovery";
import { sampleBuyerMessage, sampleMakerReply } from "@/lib/commission";

const wave = [6, 13, 23, 14, 28, 41, 19, 31, 18, 34, 46, 26, 18, 28, 13, 7];

export function LanguageRelay({ locale }: { locale: Locale }) {
  const t = translate(locale);
  return (
    <ol
      className="relay-steps relay-demonstration"
      aria-label={t(
        "Illustrative asynchronous commission relay",
        "अलग-अलग समय पर कमीशन संदेश भेजने का उदाहरण",
      )}
    >
      <li>
        <strong>{t("Buyer brief · English", "खरीदार का ब्रीफ़ · अंग्रेज़ी")}</strong>
        <p className="relay-sample" lang="en">
          {sampleBuyerMessage}
        </p>
      </li>
      <li>
        <strong>
          {t("Simulated readout · Hindi", "सुनाया गया अभ्यास संदेश · हिंदी")}
        </strong>
        <svg
          className="relay-wave"
          viewBox="0 0 160 54"
          width="160"
          height="54"
          aria-hidden="true"
        >
          {wave.map((height, index) => (
            <rect
              key={index}
              x={index * 10 + 2}
              y={27 - height / 2}
              width="5"
              height={height}
              rx="2.5"
              style={{ animationDelay: index * 48 + "ms" }}
            />
          ))}
        </svg>
        <p lang="hi">क्या आप नील और प्राकृतिक सूत में दीवार की सजावट बना सकती हैं?</p>
      </li>
      <li>
        <strong>
          {t(
            "Maker reply · original and translated",
            "कारीगर का जवाब · मूल और अनुवाद",
          )}
        </strong>
        <p className="relay-sample" lang="hi">
          {sampleMakerReply}
        </p>
        <p className="relay-translation" lang="en">
          Yes, I can make a wall hanging in indigo and natural cotton.
        </p>
      </li>
    </ol>
  );
}
