import { randomUUID } from "node:crypto";
import { notFound, redirect } from "next/navigation";
import { purchaseAccountPath } from "@/lib/purchase-return";
import { startPurchase } from "@/app/actions/commerce";
import { Configurator } from "@/components/commerce/configurator";
import { PendingButton } from "@/components/commerce/pending-button";
import { PriceBreakdown, Specifications } from "@/components/commerce/quote";
import {
  Caption,
  Intro,
  MediaPhoto,
  TextLink,
} from "@/components/public/discovery-ui";
import {
  label,
  nameIn,
  offerTypes,
  param,
  translate,
  type QueryProps,
} from "@/lib/discovery";
import {
  purchaseOffer,
  reviewedQuote,
  reviewKey,
} from "@/server/data/commerce";
import { discoveryContext } from "@/server/discovery";
import { getActor, getDatabase } from "@/server/runtime";

export default async function Purchase({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; intent: string }>;
} & QueryProps) {
  const [{ slug, intent }, query, { locale, catalogue }, actor] =
    await Promise.all([params, searchParams, discoveryContext(), getActor()]);
  const listing = catalogue.listings.find((item) => item.slug === slug);
  if (
    !listing ||
    listing.type === "commission" ||
    (intent !== "checkout" && intent !== "request" && intent !== "configure") ||
    offerTypes[listing.type].intent !== intent
  )
    notFound();
  const route = "/shop/" + slug + "/" + intent;
  if (!actor) redirect(purchaseAccountPath("sign-in", route));
  if (actor.role !== "buyer") notFound();
  const details = await purchaseOffer(await getDatabase(), slug, actor.id);
  if (!details) notFound();
  if (details.resumeOrder) redirect("/orders/" + details.resumeOrder);
  const { item, unavailable } = details;
  const t = translate(locale);
  const image = catalogue.media.find(
    (asset) => asset.piece_slug === listing.piece_slug,
  );
  const reviewing =
    intent === "configure" && param(query, "stage") === "review";
  const selected = Object.fromEntries(
    item.rules?.groups.map(({ id }) => [id, param(query, "choice-" + id)]) ??
      [],
  );
  const snap = reviewedQuote(item, selected, param(query, "requested-date"));
  const feedback = param(query, "feedback");
  return (
    <section className="site-width commerce-page collection-page">
      <nav className="discovery-breadcrumb">
        <TextLink to={"/shop/" + slug}>
          {nameIn(locale, listing.title)}
        </TextLink>
      </nav>
      <div className="commerce-layout">
        <aside className="commerce-image">
          <figure>
            <MediaPhoto
              media={image}
              locale={locale}
              missing={nameIn(locale, listing.material)}
              eager
            />
            <Caption media={image} locale={locale} />
          </figure>
          {intent === "configure" && (
            <p>
              {t(
                "The photo shows an example. Each handmade finish varies. Your reviewed size and finish are the agreed specifications.",
                "फ़ोटो एक उदाहरण है। हाथ से बनी सतह में भिन्नता होगी। समीक्षा में चुने आकार और सतह पर सहमति होगी।",
              )}
            </p>
          )}
        </aside>
        <div className="commerce-flow">
          <Intro
            eyebrow={t("The order atelier", "अभ्यास · ऑर्डर कार्यशाला")}
            title={
              reviewing
                ? t("Review configuration", "कॉन्फ़िगरेशन की समीक्षा करें")
                : label(locale, offerTypes[listing.type].action)
            }
          >
            <p>
              {nameIn(locale, listing.title)} · {nameIn(locale, listing.maker)}
            </p>
          </Intro>
          {feedback && (
            <p role="alert" className="commerce-feedback">
              {feedback === "unavailable"
                ? t(
                    "Another buyer holds this piece or it is no longer available.",
                    "कृति अभी आरक्षित है या उपलब्ध नहीं है।",
                  )
                : t(
                    "Review the current choices and confirm them before continuing.",
                    "आगे बढ़ने से पहले मौजूदा विकल्पों की समीक्षा और पुष्टि करें।",
                  )}
            </p>
          )}
          {unavailable ? (
            <div className="commerce-panel">
              <h2>{t("Currently unavailable", "अभी उपलब्ध नहीं")}</h2>
              <p>
                {t(
                  "This piece is held for another request or has been reserved through the preview. Once a hold ends, you can check again.",
                  "कृति किसी और के लिए आरक्षित है या अभ्यास में बिक गई है। आरक्षण समाप्त होने पर फिर देखें।",
                )}
              </p>
              <TextLink to={route}>
                {t("Check availability again", "उपलब्धता फिर देखें")}
              </TextLink>
            </div>
          ) : intent === "configure" && !reviewing && item.rules ? (
            <Configurator
              listing={slug}
              rules={item.rules}
              base={item.price_minor}
              locale={locale}
              action={route}
            />
          ) : !snap ? (
            <div className="commerce-panel">
              <p role="alert">
                {t(
                  "This configuration or date isn’t available. Edit your selections and review again.",
                  "यह मेल या तारीख उपलब्ध नहीं है। विकल्प बदलकर फिर देखें।",
                )}
              </p>
              <TextLink to={route}>
                {t("Edit configuration", "विकल्प बदलें")}
              </TextLink>
            </div>
          ) : (
            <>
              {intent === "checkout" && (
                <div className="commerce-panel">
                  <h2>
                    {t("Confirmed store custody", "स्टोर की अभिरक्षा की पुष्टि")}
                  </h2>
                  <p>{item.condition_note}</p>
                  <p>
                    {t(
                      "Estimated dispatch is 2–4 days in the simulated timeline after payment.",
                      "भुगतान के बाद भेजने का अनुमान 2–4 अभ्यास दिन है।",
                    )}
                  </p>
                  <p>
                    {item.reference} ·{" "}
                    {t("15-minute checkout hold", "15 मिनट का आरक्षण")}
                  </p>
                  <p>
                    {t(
                      "Reserve this piece to open your order and run a simulated payment. You won’t need card or UPI details.",
                      "ऑर्डर खोलने और अभ्यास भुगतान के लिए कृति आरक्षित करें। कार्ड या यूपीआई विवरण की आवश्यकता नहीं है।",
                    )}
                  </p>
                </div>
              )}
              {intent === "request" && (
                <p>
                  {t(
                    "The maker holds the finished piece. They have 24 hours in the simulated timeline to confirm availability. After confirmation you have 24 hours in the simulated timeline to pay. Dispatch follows collection and packing.",
                    "तैयार कृति कारीगर के पास है। पुष्टि के लिए 24 अभ्यास घंटे हैं। भुगतान का निमंत्रण पुष्टि के बाद आएगा।",
                  )}
                </p>
              )}
              {snap.specification && (
                <>
                  <Specifications
                    specification={snap.specification}
                    locale={locale}
                    requestedDate={snap.requestedDate}
                  />
                  <p>
                    {t(
                      "Your written request and a simulated call go to the maker. Payment follows capacity confirmation or an explicitly committed slot.",
                      "लिखित अनुरोध और अभ्यास कॉल कारीगर को जाते हैं। क्षमता की पुष्टि या पहले से तय स्लॉट के बाद भुगतान करें।",
                    )}
                  </p>
                  <TextLink to={route}>
                    {t("Edit configuration", "विकल्प बदलें")}
                  </TextLink>
                </>
              )}
              <PriceBreakdown quote={snap.quote} locale={locale} />
              <p>
                {snap.terms}{" "}
                {t(
                  "Change-of-mind returns are unavailable. Report damage, a wrong item or non-delivery through order Help.",
                  "मन बदलने पर वापसी नहीं है। नुकसान, गलत कृति या डिलीवरी न होने की सूचना ऑर्डर सहायता में दें।",
                )}
              </p>
              <form
                action={startPurchase.bind(
                  null,
                  slug,
                  intent,
                  randomUUID(),
                  reviewKey(snap),
                )}
                className="commerce-form"
              >
                {Object.entries(snap.specification?.selected ?? {}).map(
                  ([key, value]) => (
                    <input
                      key={key}
                      type="hidden"
                      name={"choice-" + key}
                      value={value}
                    />
                  ),
                )}
                <input
                  type="hidden"
                  name="requested-date"
                  value={snap.requestedDate ?? ""}
                />
                <label className="commerce-check">
                  <input type="checkbox" name="reviewed" required />
                  {t(
                    "I’ve reviewed this specification and the simulated charges.",
                    "मैंने विवरण और अभ्यास शुल्क देख लिए हैं।",
                  )}
                </label>
                <PendingButton
                  locale={locale}
                  text={
                    intent === "checkout"
                      ? t("Reserve for checkout", "चेकआउट के लिए आरक्षित करें")
                      : t("Send request to maker", "कारीगर को अनुरोध भेजें")
                  }
                />
              </form>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
