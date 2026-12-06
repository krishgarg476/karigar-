import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SupportPage } from "@/components/public/support-pages";
import { copy } from "@/lib/i18n";
import { supportSections } from "@/lib/routes";
import { getLocale } from "@/server/i18n/preference";

type Props = { params: Promise<{ section: string }> };

async function resolveSection(props: Props) {
  const { section } = await props.params;
  const match = supportSections.find((value) => value === section);
  if (!match) notFound();
  return match;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const section = await resolveSection(props);
  return { ...copy[await getLocale()].sections[section] };
}

export default async function Page(props: Props) {
  const [locale, section] = await Promise.all([
    getLocale(),
    resolveSection(props),
  ]);
  return <SupportPage locale={locale} section={section} />;
}
