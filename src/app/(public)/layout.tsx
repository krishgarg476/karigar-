import type { ReactNode } from "react";
import { PublicShell } from "@/components/public/shell";
import { getLocale } from "@/server/i18n/preference";
import { workspacePaths } from "@/server/data/identity";
import { getActor } from "@/server/runtime";

export default async function PublicLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [locale, actor] = await Promise.all([getLocale(), getActor()]);
  return (
    <PublicShell
      locale={locale}
      accountPath={actor ? workspacePaths[actor.role] : undefined}
    >
      {children}
    </PublicShell>
  );
}
