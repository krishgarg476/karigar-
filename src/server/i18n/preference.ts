import "server-only";

import { cookies } from "next/headers";
import { defaultLocale, isLocale, localeCookie } from "@/lib/i18n";

export async function getLocale() {
  const cookieStore = await cookies();
  const value = cookieStore.get(localeCookie)?.value;

  return isLocale(value) ? value : defaultLocale;
}
