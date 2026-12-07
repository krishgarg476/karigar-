"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { APP_RETURN_COOKIE } from "@/landing/lib/firstVisit";
import { purchaseAccountPath, purchaseReturn } from "@/lib/purchase-return";
import { getLocale } from "@/server/i18n/preference";
import {
  clearSession,
  getDatabase,
  readSession,
  writeSession,
} from "@/server/runtime";
import {
  isSecret,
  register,
  requestRecovery,
  resetPassword,
  sessionActor,
  signIn,
  signOut,
} from "@/server/data/identity";

function field(data: FormData, name: string) {
  const value = data.get(name);
  return typeof value === "string" ? value : "";
}

export async function authenticate(data: FormData) {
  const next = purchaseReturn(field(data, "next"));
  const db = await getDatabase();
  const token = await signIn(db, field(data, "email"), field(data, "password"));
  if (!token) redirect(purchaseAccountPath("sign-in", next, true));
  await signOut(db, await readSession());
  await writeSession(token);
  redirect(
    next && (await sessionActor(db, token))?.role === "buyer" ? next : "/",
  );
}

export async function createAccount(data: FormData) {
  const next = purchaseReturn(field(data, "next"));
  const db = await getDatabase();
  const token = await register(db, {
    email: field(data, "email"),
    password: field(data, "password"),
    name: field(data, "name"),
    mobile: field(data, "mobile"),
    locale: await getLocale(),
  });
  if (!token) redirect(purchaseAccountPath("register", next, true));
  await signOut(db, await readSession());
  await writeSession(token);
  redirect(next || "/");
}

export async function recoverAccount(data: FormData) {
  await requestRecovery(await getDatabase(), field(data, "email"));
  redirect("/recover?status=requested");
}

export async function changePassword(token: string, data: FormData) {
  if (!isSecret(token)) redirect("/recover?status=invalid");
  if (
    !(await resetPassword(await getDatabase(), token, field(data, "password")))
  ) {
    redirect("/recover?status=invalid");
  }
  await clearSession();
  redirect("/sign-in?status=reset");
}

export async function leaveAccount() {
  await signOut(await getDatabase(), await readSession());
  await clearSession();
  (await cookies()).set(APP_RETURN_COOKIE, "1", {
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60,
  });
  redirect("/");
}
