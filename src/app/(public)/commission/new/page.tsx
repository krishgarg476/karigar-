import { notFound, redirect } from "next/navigation";
import { purchaseAccountPath } from "@/lib/purchase-return";
import { saveBrief } from "@/app/actions/commission";
import { PendingButton } from "@/components/commerce/pending-button";
import {
  Caption,
  Intro,
  MediaPhoto,
  TextLink,
} from "@/components/public/discovery-ui";
import { briefFields, visualBriefFee } from "@/lib/commission";
import {
  nameIn,
  param,
  priceText,
  purchasePath,
  translate,
  type QueryProps,
} from "@/lib/discovery";
import { discoveryContext } from "@/server/discovery";
import { getActor } from "@/server/runtime";

export default async function Commission({ searchParams }: QueryProps) {
  const [query, { catalogue, locale }, actor] = await Promise.all([
    searchParams,
    discoveryContext(),
    getActor(),
  ]);
  const requested = param(query, "listing"),
    makerSlug = param(query, "maker");
  const listing = catalogue.listings.find(
    (item) =>
      item.type === "commission" &&
      (requested
        ? item.slug === requested
        : makerSlug
          ? item.maker_slug === makerSlug
          : false),
  );
  if (!listing) notFound();
  if (!actor) redirect(purchaseAccountPath("sign-in", purchasePath(listing)));
  if (actor.role !== "buyer") notFound();
  const t = translate(locale);
  const image = catalogue.media.find(
    (item) => item.piece_slug === listing.piece_slug,
  );
  return (
    <section className="site-width commission-page collection-page">
      <TextLink to={"/shop/" + listing.slug}>
        {nameIn(locale, listing.title)}
      </TextLink>
      <div className="commission-intake">
        <aside className="commission-intake-photo">
          <figure>
            <MediaPhoto
              media={image}
              locale={locale}
              missing={nameIn(locale, listing.material)}
              eager
            />
            <Caption media={image} locale={locale} />
          </figure>
        </aside>
        <div>
          <Intro
            eyebrow={t("A work in conversation", "अभ्यास · बातचीत से बनती कृति")}
            title={t("Enquire about commission", "कमीशन के बारे में पूछें")}
          >
            <p>
              {nameIn(locale, listing.maker)} · {nameIn(locale, listing.title)}
            </p>
            <p>
              {t(
                "Describe what you have in mind. The maker reviews your request and sets the design, price and timing in a separate proposal.",
                "अपना विचार बताएँ। कारीगर अनुरोध देखकर अलग प्रस्ताव में डिज़ाइन, कीमत और समय तय करेंगे।",
              )}
            </p>
          </Intro>
          {param(query, "feedback") === "invalid" && (
            <p role="alert" className="commerce-feedback">
              {t(
                "Check the brief, budget range and date. For each image add alt text and a note. Confirm permission and select an image for physical delivery.",
                "ब्रीफ़, बजट और तारीख जाँचें। प्रत्येक चित्र का वर्णन और नोट भरें। अनुमति की पुष्टि करें और भौतिक डिलीवरी के लिए चित्र चुनें।",
              )}
            </p>
          )}
          <form
            className="commission-form"
            action={saveBrief.bind(null, listing.slug)}
          >
            <fieldset>
              <legend>{t("Describe the work", "कृति का विवरण")}</legend>
              {briefFields.map(([key, en, hi]) => (
                <label key={key} className="editorial-field">
                  {t(en, hi)}
                  <textarea
                    name={key}
                    rows={key === "object" || key === "requirements" ? 3 : 2}
                    maxLength={1200}
                    required
                  />
                </label>
              ))}
            </fieldset>
            <fieldset>
              <legend>{t("Budget and timing", "बजट और समय")}</legend>
              <div className="commission-pair">
                <label className="editorial-field">
                  {t("Minimum budget (₹)", "न्यूनतम बजट (₹)")}
                  <input
                    name="budgetMin"
                    min="0"
                    step="0.01"
                    max="1000000"
                    type="number"
                    required
                  />
                </label>
                <label className="editorial-field">
                  {t("Maximum budget (₹)", "अधिकतम बजट (₹)")}
                  <input
                    name="budgetMax"
                    min="0"
                    step="0.01"
                    max="1000000"
                    type="number"
                    required
                  />
                </label>
              </div>
              <label className="editorial-field">
                {t("Requested date (optional)", "माँगी गई तारीख (वैकल्पिक)")}
                <input name="date" type="date" />
              </label>
              <label className="editorial-field">
                {t("Preferred reply language", "उत्तर की पसंदीदा भाषा")}
                <select name="language" defaultValue={locale}>
                  <option value="en">English</option>
                  <option value="hi">हिन्दी</option>
                </select>
              </label>
            </fieldset>
            <fieldset>
              <legend>{t("Reference images", "संदर्भ चित्र")}</legend>
              <p>
                {t(
                  "Add up to three JPG, PNG or WebP images, 700 KB each. Indicate what the maker should take from each reference.",
                  "तीन तक JPG, PNG या WebP चित्र जोड़ें, हर चित्र 700 KB तक। बताएँ हर संदर्भ में क्या देखना है।",
                )}
              </p>
              {[1, 2, 3].map((index) => (
                <details
                  key={index}
                  className="commission-disclosure"
                  open={index === 1}
                >
                  <summary>
                    {t("Reference", "संदर्भ")} {index}
                  </summary>
                  <label className="editorial-field">
                    {t("Image file", "चित्र फ़ाइल")} {index}
                    <input
                      name={"reference-" + index}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                    />
                  </label>
                  <label className="editorial-field">
                    {t("Image description", "चित्र का वर्णन")} {index}
                    <input name={"alt-" + index} maxLength={160} />
                  </label>
                  <label className="editorial-field">
                    {t("Note to the maker", "कारीगर के लिए नोट")} {index}
                    <textarea name={"note-" + index} maxLength={500} rows={2} />
                  </label>
                </details>
              ))}
              <label className="commerce-check">
                <input type="checkbox" name="permission" />
                {t(
                  "I have permission to share these references for this private brief.",
                  "मुझे इस निजी ब्रीफ़ के लिए ये संदर्भ साझा करने की अनुमति है।",
                )}
              </label>
              <label className="editorial-field">
                {t("Reference delivery", "संदर्भ पहुँचाने का तरीका")}
                <select name="route">
                  <option value="digital">
                    {t("Lightweight digital link", "हल्का डिजिटल लिंक")}
                  </option>
                  <option value="physical">
                    {t(
                      "Simulated coordinator print delivery",
                      "समन्वयक द्वारा प्रिंट डिलीवरी · अभ्यास",
                    )}{" "}
                    · {priceText(locale, visualBriefFee)}
                  </option>
                </select>
              </label>
              <p className="results-note">
                {t(
                  "Print preparation and delivery have a separate simulated fee. After successful delivery it applies even if the commission ends. Failed delivery returns the fee.",
                  "प्रिंट और डिलीवरी का अलग अभ्यास शुल्क है। सफल डिलीवरी के बाद कमीशन रुकने पर भी शुल्क लागू है। डिलीवरी असफल होने पर शुल्क लौटेगा।",
                )}
              </p>
            </fieldset>
            <PendingButton
              locale={locale}
              text={t(
                "Review brief and references",
                "ब्रीफ़ और संदर्भों की समीक्षा करें",
              )}
            />
          </form>
        </div>
      </div>
    </section>
  );
}
