import { notFound, redirect } from "next/navigation";
import { Intro, TextLink } from "@/components/public/discovery-ui";
import { nameIn, translate } from "@/lib/discovery";
import { orderList } from "@/server/data/commerce";
import { commissionList } from "@/server/data/commissions";
import { getLocale } from "@/server/i18n/preference";
import { getActor, getDatabase } from "@/server/runtime";

export default async function HelpCases() {
  const actor = await getActor();
  if (!actor) redirect("/sign-in");
  if (actor.role !== "buyer") notFound();
  const locale = await getLocale();
  const t = translate(locale);
  const db = await getDatabase();
  const [orders, projects] = await Promise.all([
    orderList(db, actor.id),
    commissionList(db, actor.id),
  ]);
  const eligible = orders.filter(({ state }) =>
    ["paid", "preparing", "packed", "dispatched", "delivered"].includes(state),
  );
  return (
    <section className="site-width collection-page pending-page">
      <Intro
        eyebrow={t("Buyer support", "अभ्यास · खरीदार सहायता")}
        title={t("Buyer Help Centre", "खरीदार सहायता केंद्र")}
      >
        <p>
          {t(
            "Choose an order or commission to open a support case. Public Help explains how the preview works.",
            "अभ्यास मामला खोलने के लिए ऑर्डर या कमीशन चुनें। मौजूदा अभ्यास के बारे में सार्वजनिक मदद देखें।",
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
            "You don’t have a order with a simulated payment yet.",
            "अभी कोई भुगतान किया हुआ अभ्यास ऑर्डर नहीं है।",
          )}
        </p>
      )}
      {projects.some((project) => project.status !== "draft") && (
        <ul className="access-records">
          {projects
            .filter((project) => project.status !== "draft")
            .map((project) => (
              <li key={project.id}>
                <TextLink
                  to={"/commissions/" + project.id + "#commission-help"}
                >
                  {project.brief.object} ·{" "}
                  {t("Commission Help", "कमीशन सहायता")}
                </TextLink>
              </li>
            ))}
        </ul>
      )}
      <TextLink to="/help">{t("Return to Help", "मदद पर लौटें")}</TextLink>
    </section>
  );
}
