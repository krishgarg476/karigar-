import { notFound, redirect } from "next/navigation";
import { Intro, TextLink } from "@/components/public/discovery-ui";
import { translate } from "@/lib/discovery";
import { getLocale } from "@/server/i18n/preference";
import { getActor } from "@/server/runtime";

export default async function HelpCases() {
  const actor = await getActor();
  if (!actor) redirect("/sign-in");
  if (actor.role !== "buyer") notFound();
  const t = translate(await getLocale());
  return (
    <section className="site-width collection-page pending-page">
      <Intro
        eyebrow={t("DEMO · Planned", "डेमो · योजनाबद्ध")}
        title={t("Buyer Help Centre", "खरीदार सहायता केंद्र")}
      >
        <p>
          {t(
            "The order and commission case form is pending. Public Help has answers about the current demo.",
            "ऑर्डर और नई कृतियों पर मामले दर्ज करने का फ़ॉर्म आना बाकी है। मौजूदा डेमो के बारे में सार्वजनिक मदद देखें।",
          )}
        </p>
      </Intro>
      <TextLink to="/help">{t("Return to Help", "मदद पर लौटें")}</TextLink>
    </section>
  );
}
