import { notFound, redirect } from "next/navigation";
import { Intro, TextLink } from "@/components/public/discovery-ui";
import { nameIn, translate } from "@/lib/discovery";
import { orderList } from "@/server/data/commerce";
import { getLocale } from "@/server/i18n/preference";
import { getActor, getDatabase } from "@/server/runtime";

export default async function HelpCases() {
  const actor = await getActor();
  if (!actor) redirect("/sign-in");
  if (actor.role !== "buyer") notFound();
  const locale = await getLocale();
  const t = translate(locale);
  const eligible = (await orderList(await getDatabase(), actor.id)).filter(
    ({ state }) =>
      ["paid", "preparing", "packed", "dispatched", "delivered"].includes(
        state,
      ),
  );
  return (
    <section className="site-width collection-page pending-page">
      <Intro
        eyebrow={t("DEMO · Order support", "डेमो · ऑर्डर सहायता")}
        title={t("Buyer Help Centre", "खरीदार सहायता केंद्र")}
      >
        <p>
          {t(
            "Choose an order to open a demonstration case. Public Help has answers about the current demo.",
            "डेमो मामला खोलने के लिए ऑर्डर चुनें। मौजूदा डेमो के बारे में सार्वजनिक मदद देखें।",
          )}
        </p>
      </Intro>
      {eligible.length ? (
        <ul className="access-records">
          {eligible.map(({ id, title }) => (
            <li key={id}>
              <TextLink to={"/orders/" + id + "#order-help"}>
                {nameIn(locale, title)} · {id.slice(0, 8).toUpperCase()}
              </TextLink>
            </li>
          ))}
        </ul>
      ) : (
        <p>
          {t(
            "You don’t have a paid demo order yet.",
            "अभी कोई भुगतान किया हुआ डेमो ऑर्डर नहीं है।",
          )}
        </p>
      )}
      <TextLink to="/help">{t("Return to Help", "मदद पर लौटें")}</TextLink>
    </section>
  );
}
