import type { ReactNode } from "react";
import { PublicShell } from "@/components/public/shell";
import { getLocale } from "@/server/i18n/preference";

export default async function PublicLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <PublicShell locale={await getLocale()}>{children}</PublicShell>;
}
