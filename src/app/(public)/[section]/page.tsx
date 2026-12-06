import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { copy } from "@/lib/i18n";
import { isPublicSection } from "@/lib/routes";
import { getLocale } from "@/server/i18n/preference";

type Props = { params: Promise<{ section: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { section } = await params;
  if (!isPublicSection(section)) notFound();

  return { title: copy[await getLocale()].sections[section].title };
}

export default async function SectionPage({ params }: Props) {
  const { section } = await params;
  if (!isPublicSection(section)) notFound();

  const content = copy[await getLocale()];
  const { title, description } = content.sections[section];
  const isPolicy = section === "privacy" || section === "terms";

  return (
    <section
      className="site-width section-page"
      aria-labelledby="section-title"
    >
      <p className="planned-label">
        {isPolicy ? content.policyDraft : content.planned}
      </p>
      <h1 id="section-title">{title}</h1>
      <p className="section-intro">{description}</p>
      {section === "sign-in" && (
        <ul className="account-links">
          <li>
            <Link href="/register">{content.sections.register.title}</Link>
          </li>
          <li>
            <Link href="/recover">{content.sections.recover.title}</Link>
          </li>
        </ul>
      )}
    </section>
  );
}
