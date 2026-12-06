import { notFound, redirect } from "next/navigation";
import { href, label, nameIn, offerTypes, translate } from "@/lib/discovery";
import { discoveryContext } from "@/server/discovery";
import { getActor } from "@/server/runtime";
import { Intro, TextLink } from "./discovery-ui";

export async function PendingPurchase({
  intent,
  slug,
  makerSlug,
}: {
  intent: string;
  slug?: string;
  makerSlug?: string;
}) {
  const { locale, catalogue } = await discoveryContext();
  const listing = catalogue.listings.find((item) => item.slug === slug);
  const maker = catalogue.makers.find(
    (item) =>
      item.slug === makerSlug &&
      item.partner &&
      catalogue.listings.some(
        (listing) =>
          listing.maker_slug === item.slug && listing.type === "commission",
      ),
  );
  if (
    slug
      ? !listing || offerTypes[listing.type].intent !== intent
      : intent !== "commission" || !maker
  )
    notFound();
  const actor = await getActor();
  if (!actor) redirect("/sign-in");
  if (actor.role !== "buyer") notFound();

  const t = translate(locale);
  const offer = offerTypes[listing?.type ?? "commission"];
  const messages = {
    checkout: t(
      "Demo checkout is pending. This route will reserve the exact store-held piece before a simulated payment.",
      "डेमो चेकआउट अभी बाकी है। डेमो भुगतान से पहले स्टोर में रखी कृति आरक्षित की जाएगी।",
    ),
    request: t(
      "Availability requests are pending. The maker will confirm whether this specific piece is available before any payment.",
      "उपलब्धता का अनुरोध अभी शुरू नहीं हुआ है। किसी भी भुगतान से पहले कारीगर इस कृति की उपलब्धता बताएँगे।",
    ),
    configure: t(
      "The configurator is pending. It will show maker-approved choices and a separate review step.",
      "विकल्प चुनने की सुविधा अभी बाकी है। इसमें कारीगर के मंज़ूर विकल्प और अलग समीक्षा चरण होंगे।",
    ),
    commission: t(
      "Commission briefs are pending. A project will begin with a brief and maker discussion before a mutually approved proposal.",
      "नई कृति का ब्रीफ़ अभी उपलब्ध नहीं है। काम ब्रीफ़ और कारीगर से चर्चा के बाद दोनों की मंज़ूरी से आगे बढ़ेगा।",
    ),
  };
  return (
    <section className="site-width collection-page pending-page">
      <Intro
        eyebrow={t("DEMO · Planned", "डेमो · योजनाबद्ध")}
        title={label(locale, offer.action)}
      >
        <p>{nameIn(locale, listing?.title ?? maker?.name ?? "")}</p>
        <p>
          {listing?.type === "store" && !listing.demo_stock_available
            ? t(
                "This demo piece is currently unavailable.",
                "यह डेमो कृति अभी उपलब्ध नहीं है।",
              )
            : messages[offer.intent]}
        </p>
      </Intro>
      <TextLink
        to={listing ? "/shop/" + listing.slug : href("/makers/" + makerSlug)}
      >
        {t("Return to discovery", "खोज पर लौटें")}
      </TextLink>
    </section>
  );
}
