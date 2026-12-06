import Link from "next/link";
import { PublicShell } from "@/components/public/shell";
import { copy } from "@/lib/i18n";
import { getLocale } from "@/server/i18n/preference";

export default async function NotFound() {
  const locale = await getLocale();
  const { missing } = copy[locale];

  return (
    <PublicShell locale={locale}>
      <section
        className="site-width section-page"
        aria-labelledby="missing-title"
      >
        <h1 id="missing-title">{missing.title}</h1>
        <p className="section-intro">{missing.description}</p>
        <Link className="button-link" href="/">
          {missing.back}
        </Link>
      </section>
    </PublicShell>
  );
}
