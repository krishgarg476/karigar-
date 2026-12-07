import "server-only";

import { cookies } from "next/headers";
import { openDatabase } from "./data/database";
import { openHostedDatabase } from "./data/postgres";
import { isSecret, sessionActor, sessionSeconds } from "./data/identity";
import { seed } from "./data/seed";
import { registerEditorialMedia } from "./data/editorial-media";

const sessionCookie = "karigar_session";
const database = globalThis as typeof globalThis & {
  karigarDatabase?: ReturnType<typeof initialize>;
};

async function initialize() {
  const backend = process.env.KARIGAR_DATABASE_BACKEND ?? "pglite";
  if (backend === "postgres") return openHostedDatabase();
  if (backend !== "pglite" || process.env.VERCEL === "1") {
    throw new Error(
      "Vercel requires the configured KARIGAR PostgreSQL backend.",
    );
  }
  const db = await openDatabase();
  try {
    if (
      process.env.KARIGAR_DB_DIR === "memory://" &&
      process.env.KARIGAR_TEST_PASSWORD
    ) {
      await seed(db, process.env.KARIGAR_TEST_PASSWORD);
    } else {
      await db.transaction(registerEditorialMedia);
    }
    return db;
  } catch (error) {
    await db.close();
    throw error;
  }
}

export function getDatabase() {
  database.karigarDatabase ??= initialize().catch((error) => {
    delete database.karigarDatabase;
    throw error;
  });
  return database.karigarDatabase;
}

export async function readSession() {
  return (await cookies()).get(sessionCookie)?.value ?? "";
}

export async function getActor() {
  const token = await readSession();
  return isSecret(token) ? sessionActor(await getDatabase(), token) : null;
}

export async function writeSession(token: string) {
  (await cookies()).set(sessionCookie, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: sessionSeconds,
  });
}

export async function clearSession() {
  (await cookies()).delete(sessionCookie);
}
