import { notFound, redirect } from "next/navigation";
import { leaveAccount } from "@/app/actions/account";
import { workspaceRecords } from "@/server/data/catalogue";
import { workspacePaths, type Role } from "@/server/data/identity";
import { getLocale } from "@/server/i18n/preference";
import { getActor, getDatabase } from "@/server/runtime";
import { PublicShell } from "@/components/public/shell";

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
  const records = await workspaceRecords(await getDatabase(), actor);
  return (
    <PublicShell locale={locale} accountPath={workspacePaths[role]}>
      <section className="site-width access-page">
        <h1>{t[role]}</h1>
        <p className="section-intro">{actor.display_name}</p>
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
