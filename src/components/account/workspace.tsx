import { notFound, redirect } from "next/navigation";
import { leaveAccount } from "@/app/actions/account";
import { workspaceRecords } from "@/server/data/catalogue";
import { workspacePaths, type Role } from "@/server/data/identity";
import { getLocale } from "@/server/i18n/preference";
import { getActor, getDatabase } from "@/server/runtime";
import { PublicShell } from "@/components/public/shell";
import Link from "next/link";
import { recordSlots } from "@/app/actions/commerce";
import { PendingButton } from "@/components/commerce/pending-button";
import { statusLabel } from "@/components/commerce/status";
import { nameIn, translate } from "@/lib/discovery";
import { makerCommitments, orderList } from "@/server/data/commerce";
import { commissionList } from "@/server/data/commissions";
import { commissionLabel } from "@/components/commission/controls";

const labels = {
  en: {
    buyer: "Buyer workspace",
    artisan: "Artisan Studio",
    coordinator: "Coordinator workspace",
    admin: "Central Admin",
    signOut: "Sign out",
    contributions: "Your contributions",
    makers: "Makers in your scope",
    empty: "There are no records in your scope yet.",
  },
  hi: {
    buyer: "खरीदार कार्यक्षेत्र",
    artisan: "कारीगर स्टूडियो",
    coordinator: "समन्वयक कार्यक्षेत्र",
    admin: "केंद्रीय प्रशासन",
    signOut: "साइन आउट करें",
    contributions: "आपके योगदान",
    makers: "आपके कार्यक्षेत्र में कारीगर",
    empty: "अभी यहाँ कोई रिकॉर्ड नहीं है।",
  },
};

export async function Workspace({ role }: { role: Role }) {
  const actor = await getActor();
  if (!actor) redirect("/sign-in");
  if (actor.role !== role) notFound();

  const locale = await getLocale();
  const t = labels[locale];
  const copy = translate(locale);
  const db = await getDatabase();
  const [records, orders, commitments, commissions] = await Promise.all([
    workspaceRecords(db, actor),
    orderList(db, actor.id),
    role === "artisan" ? makerCommitments(db, actor.id) : [],
    commissionList(db, actor.id),
  ]);
  return (
    <PublicShell locale={locale} accountPath={workspacePaths[role]}>
      <section className="site-width access-page">
        <h1>{t[role]}</h1>
        <p className="section-intro">{actor.display_name}</p>
        <section className="commerce-workspace" id="commerce-orders">
          <h2>{copy("Orders & requests", "ऑर्डर और अनुरोध")}</h2>
          {orders.length ? (
            <ul>
              {orders.map((order) => (
                <li key={order.id}>
                  <Link href={"/orders/" + order.id}>
                    <span>
                      {nameIn(locale, order.title)} ·{" "}
                      {order.id.slice(0, 8).toUpperCase()}
                    </span>
                    <span>{statusLabel(locale, order.state)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p>
              {copy(
                "No orders or requests in this workspace yet.",
                "इस कार्यक्षेत्र में अभी कोई ऑर्डर या अनुरोध नहीं है।",
              )}
            </p>
          )}
          {commitments.map((item) => (
            <form
              key={item.slug}
              className="commerce-form commerce-panel"
              action={recordSlots.bind(null, item.slug)}
            >
              <h3>
                {copy("Committed capacity · DEMO", "तय क्षमता · डेमो")} ·{" "}
                {nameIn(locale, item.title)}
              </h3>
              <p>
                {copy("Slots remaining", "बाकी स्लॉट")} · {item.remaining}
              </p>
              <label className="editorial-field">
                {copy(
                  "New slots for the next seven days",
                  "अगले सात दिनों के नए स्लॉट",
                )}
                <input
                  type="number"
                  name="count"
                  min={1}
                  max={5}
                  defaultValue={1}
                  required
                />
              </label>
              <label className="commerce-check">
                <input type="checkbox" name="commitment" required />
                {copy(
                  "I commit these slots. Matching approved configurations can proceed to demo payment without another capacity confirmation.",
                  "मैं ये स्लॉट तय करता हूँ। मंज़ूर विकल्पों के लिए क्षमता की दोबारा पुष्टि के बिना डेमो भुगतान हो सकता है।",
                )}
              </label>
              <PendingButton
                locale={locale}
                text={copy("Record capacity commitment", "क्षमता दर्ज करें")}
              />
            </form>
          ))}
        </section>
        <section className="commerce-workspace" id="workspace-commissions">
          <h2>{copy("Commissions", "कमीशन")}</h2>
          {commissions.length ? (
            <ul>
              {commissions.map((project) => (
                <li key={project.id}>
                  <Link href={"/commissions/" + project.id}>
                    <span>
                      {project.brief.object} · {nameIn(locale, project.maker)}
                    </span>
                    <span>
                      {commissionLabel(
                        locale,
                        role === "coordinator"
                          ? project.delivery_state
                          : project.status,
                      )}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p>
              {copy(
                "No commission projects in this workspace yet.",
                "इस कार्यक्षेत्र में अभी कमीशन परियोजना नहीं है।",
              )}
            </p>
          )}
        </section>
        <h2>{role === "buyer" ? t.contributions : t.makers}</h2>
        {records.length ? (
          <ul className="access-records">
            {records.map((record) => (
              <li key={record.slug}>{record.name ?? record.slug}</li>
            ))}
          </ul>
        ) : (
          <p>{t.empty}</p>
        )}
        <form action={leaveAccount}>
          <button className="button-link button-link-outline">
            {t.signOut}
          </button>
        </form>
      </section>
    </PublicShell>
  );
}
