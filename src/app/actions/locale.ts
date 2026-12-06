"use server";

import { cookies } from "next/headers";
import { isLocale, localeCookie } from "@/lib/i18n";

export async function setLocale(formData: FormData) {
  const value = formData.get("locale");

  if (!isLocale(value)) return;

  const cookieStore = await cookies();
  cookieStore.set(localeCookie, value, {
    httpOnly: true,
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
}
