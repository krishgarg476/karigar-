"use server";

import { redirect } from "next/navigation";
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
  signIn,
  signOut,
} from "@/server/data/identity";

function field(data: FormData, name: string) {
  const value = data.get(name);
  return typeof value === "string" ? value : "";
}

export async function authenticate(data: FormData) {
  const db = await getDatabase();
  const token = await signIn(db, field(data, "email"), field(data, "password"));
  if (!token) redirect("/sign-in?status=invalid");
  await signOut(db, await readSession());
  await writeSession(token);
  redirect("/");
}

export async function createAccount(data: FormData) {
  const db = await getDatabase();
  const token = await register(db, {
    email: field(data, "email"),
    password: field(data, "password"),
    name: field(data, "name"),
    mobile: field(data, "mobile"),
    locale: await getLocale(),
  });
  if (!token) redirect("/register?status=invalid");
  await signOut(db, await readSession());
  await writeSession(token);
  redirect("/");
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
  redirect("/");
}
