import { cookies } from "next/headers";
import { HomeView } from "@/components/public/home-view";
import { PublicShell } from "@/components/public/shell";
import {
  FirstVisitGate,
  ReturningVisitSync,
} from "@/landing/components/FirstVisitGate";
import {
  APP_RETURN_COOKIE,
  LANDING_SEEN_COOKIE,
} from "@/landing/lib/firstVisit";
import { workspacePaths } from "@/server/data/identity";
import { getLocale } from "@/server/i18n/preference";
import { getActor } from "@/server/runtime";

export default async function RootEntryPage() {
  const [locale, actor, cookieStore] = await Promise.all([
    getLocale(),
    getActor(),
    cookies(),
  ]);

  const hasSeenCookie = cookieStore.get(LANDING_SEEN_COOKIE)?.value === "1";
  const hasAppReturn = cookieStore.get(APP_RETURN_COOKIE)?.value === "1";

  if (!hasSeenCookie && !actor && !hasAppReturn) {
    return <FirstVisitGate />;
  }

  return (
    <PublicShell
      locale={locale}
      accountPath={actor ? workspacePaths[actor.role] : undefined}
    >
      <ReturningVisitSync
        hasAppReturn={hasAppReturn}
        isAuthenticated={Boolean(actor)}
      />
      <HomeView />
    </PublicShell>
  );
}
