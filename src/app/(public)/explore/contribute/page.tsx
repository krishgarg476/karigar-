import { notFound, redirect } from "next/navigation";
import { contributeStory } from "@/app/actions/discovery";
import {
  Intro,
  SelectFilter,
  TextLink,
} from "@/components/public/discovery-ui";
import { nameIn, param, translate, type QueryProps } from "@/lib/discovery";
import { discoveryContext } from "@/server/discovery";
import { getActor } from "@/server/runtime";

export default async function Contribute({ searchParams }: QueryProps) {
  const actor = await getActor();
  if (!actor) redirect("/sign-in");
  if (actor.role !== "buyer") notFound();
  const [{ locale, catalogue }, query] = await Promise.all([
    discoveryContext(),
    searchParams,
  ]);
  const t = translate(locale);
  const optional = t("Optional", "वैकल्पिक");
  return (
    <section className="site-width collection-page contribution-page">
      <div className="contribution-intro">
        <Intro
          eyebrow={t("Community journal · DEMO", "समुदाय की पत्रिका · डेमो")}
          title={t("Contribute a story", "कहानी साझा करें")}
        >
          <p>
            {t(
              "Tell us what you saw, made or learned. Credit the maker when you know them, and keep personal contact details in the private field.",
              "बताएँ आपने क्या देखा, बनाया या सीखा। कारीगर का नाम पता हो तो उन्हें श्रेय दें। संपर्क की निजी जानकारी अलग फ़ील्ड में दें।",
            )}
          </p>
        </Intro>
        <TextLink to="/explore">{t("Back to Explore", "खोज पर लौटें")}</TextLink>
      </div>
      {param(query, "feedback") === "invalid" && (
        <p role="alert" className="access-feedback">
          {t(
            "Check the required fields, maker and craft pairing, photo description and rights information.",
            "ज़रूरी फ़ील्ड, कारीगर और शिल्प, तस्वीर का विवरण और उसके अधिकार जाँचें।",
          )}
        </p>
      )}
      <form action={contributeStory} className="contribution-form access-form">
        <fieldset>
          <legend>{t("The story", "कहानी")}</legend>
          <label>
            {t("Title", "शीर्षक")}
            <input name="title" required maxLength={100} />
          </label>
          <label>
            {t("Tell the story in your own words", "कहानी अपने शब्दों में बताएँ")}
            <textarea
              name="body"
              required
              minLength={25}
              maxLength={3200}
              rows={7}
            />
          </label>
          <label>
            {t("Public maker credit", "कारीगर का नाम")}
            <input name="makerCredit" maxLength={100} placeholder={optional} />
          </label>
          <SelectFilter
            name="maker"
            title={t("Known maker profile", "ज्ञात कारीगर की प्रोफ़ाइल")}
            value=""
            all={optional}
            choices={catalogue.makers.map(({ slug, name }) => [
              slug,
              nameIn(locale, name),
            ])}
          />
          <div className="form-columns">
            <SelectFilter
              name="craft"
              title={t("Craft", "शिल्प")}
              value=""
              all={optional}
              choices={catalogue.crafts.map(({ slug, name }) => [
                slug,
                nameIn(locale, name),
              ])}
            />
            <SelectFilter
              name="region"
              title={t("Approximate region", "अनुमानित क्षेत्र")}
              value=""
              all={optional}
              choices={catalogue.regions.map(({ slug, name }) => [
                slug,
                nameIn(locale, name),
              ])}
            />
          </div>
          <label>
            {t("Public place context", "जगह का सार्वजनिक परिचय")}
            <input name="location" maxLength={100} placeholder={optional} />
          </label>
          <label>
            {t(
              "Which details came directly from the maker?",
              "कौन-से विवरण कारीगर से सीधे मिले?",
            )}
            <textarea name="makerSource" maxLength={600} rows={3} />
          </label>
        </fieldset>
        <fieldset>
          <legend>{t("Photo and rights", "तस्वीर और उसके अधिकार")}</legend>
          <label>
            {t("Photo (optional, up to 2 MB)", "तस्वीर (वैकल्पिक, 2 एमबी तक)")}
            <input
              name="photo"
              type="file"
              accept="image/png,image/jpeg,image/webp"
            />
          </label>
          <label>
            {t("Describe the photo for readers", "पाठकों के लिए तस्वीर का वर्णन")}
            <input name="alt" maxLength={160} />
          </label>
          <div className="editorial-field">
            <label htmlFor="photo-rights">
              {t("Permission to use the photo", "तस्वीर उपयोग करने की अनुमति")}
            </label>
            <select id="photo-rights" name="rights">
              <option value="">
                {t("Select for a photo", "तस्वीर के लिए चुनें")}
              </option>
              <option value="original">
                {t("I took this photo", "मैंने यह तस्वीर ली है")}
              </option>
              <option value="permission">
                {t(
                  "The rights holder gave permission",
                  "अधिकार रखने वाले ने अनुमति दी है",
                )}
              </option>
              <option value="licensed">
                {t(
                  "The licence permits this use",
                  "लाइसेंस इसके उपयोग की अनुमति देता है",
                )}
              </option>
            </select>
          </div>
          <label>
            {t(
              "Public photographer or source credit",
              "फ़ोटोग्राफ़र या स्रोत का सार्वजनिक श्रेय",
            )}
            <input name="photoCredit" maxLength={100} />
          </label>
          <label>
            {t("Permission details (private)", "अनुमति का विवरण (निजी)")}
            <textarea name="rightsNotes" maxLength={600} rows={3} />
          </label>
        </fieldset>
        <fieldset>
          <legend>
            {t("Private context for Karigar", "कारीगर के लिए निजी जानकारी")}
          </legend>
          <label>
            {t("How do you know the maker?", "आप कारीगर को कैसे जानते हैं?")}
            <textarea name="relationship" maxLength={600} rows={3} />
          </label>
          <label>
            {t("Private contact lead", "संपर्क की निजी जानकारी")}
            <input name="contact" maxLength={600} placeholder={optional} />
          </label>
          <p className="micro-copy">
            {t(
              "This section is separate from the public story.",
              "यह भाग सार्वजनिक कहानी से अलग है।",
            )}
          </p>
        </fieldset>
        <label className="consent-field">
          <input type="checkbox" name="consent" required />
          <span>
            {t(
              "Publish my story, display name and any permitted photo in this local demo.",
              "इस स्थानीय डेमो में मेरी कहानी, प्रदर्शन नाम और अनुमति वाली तस्वीर प्रकाशित करें।",
            )}
          </span>
        </label>
        <button className="button-link">
          {t("Publish demo story", "डेमो कहानी प्रकाशित करें")}
        </button>
      </form>
    </section>
  );
}
