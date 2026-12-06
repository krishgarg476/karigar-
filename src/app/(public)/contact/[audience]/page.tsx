import { notFound } from "next/navigation";
import { ContactDetail, isAudience } from "@/components/public/support-pages";
import { getLocale } from "@/server/i18n/preference";

export default async function Contact({
  params,
}: {
  params: Promise<{ audience: string }>;
}) {
  const { audience } = await params;
  if (!isAudience(audience)) notFound();
  return <ContactDetail locale={await getLocale()} audience={audience} />;
}
