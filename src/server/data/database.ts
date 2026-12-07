import { readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";

export interface DatabaseTransaction {
  query<T = Record<string, unknown>>(
    sql: string,
    params?: unknown[],
  ): Promise<{ rows: T[] }>;
  exec(sql: string): Promise<unknown>;
}

export interface Database extends DatabaseTransaction {
  transaction<T>(handler: (tx: DatabaseTransaction) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

export function requireDemo() {
  if ((process.env.KARIGAR_MODE ?? "demo") !== "demo") {
    throw new Error("This build accepts KARIGAR_MODE=demo only.");
  }
}

export async function openDatabase(
  directory = process.env.KARIGAR_DB_DIR ?? ".karigar-db",
) {
  requireDemo();
  const db = await PGlite.create(
    directory === "memory://" ? directory : resolve(directory),
  );
  try {
    await migrate(db);
    return db;
  } catch (error) {
    await db.close();
    throw error;
  }
}

export async function migrationFiles() {
  const directory = resolve("database/migrations");
  return (await readdir(directory))
    .filter((file) => /^\d+_.*\.sql$/.test(file))
    .sort();
}

export async function migrate(db: Database, { hosted = false } = {}) {
  const files = await migrationFiles();
  await db.transaction(async (tx) => {
    if (hosted) await tx.exec("SELECT pg_advisory_xact_lock(132908919, 1)");
    await tx.exec(
      "CREATE TABLE IF NOT EXISTS public.karigar_migrations (name text PRIMARY KEY)",
    );
    const applied = await tx.query<{ name: string }>(
      "SELECT name FROM public.karigar_migrations",
    );
    const names = new Set(applied.rows.map(({ name }) => name));
    if (hosted) {
      if ([...names].some((name) => !files.includes(name))) {
        throw new Error(
          "Hosted migration history contains an unexpected entry.",
        );
      }
      if (
        !names.size &&
        (
          await tx.query(
            "SELECT 1 FROM pg_namespace WHERE nspname IN ('karigar','catalogue')",
          )
        ).rows.length
      ) {
        throw new Error(
          "Existing hosted KARIGAR schemas have no migration history.",
        );
      }
    }
    for (const file of files) {
      if (names.has(file)) continue;
      await tx.exec(
        await readFile(resolve("database/migrations", file), "utf8"),
      );
      await tx.query("INSERT INTO public.karigar_migrations VALUES ($1)", [
        file,
      ]);
    }
  });
}

export async function asActor<T>(
  db: Database,
  actorId: string | null,
  query: (tx: DatabaseTransaction) => Promise<T>,
): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.exec("SET LOCAL ROLE karigar_access");
    await tx.query("SELECT set_config('karigar.actor_id', $1, true)", [
      actorId ?? "",
    ]);
    return query(tx);
  });
}

export async function audit(
  tx: DatabaseTransaction,
  actor: string | null,
  action: string,
  target: string,
) {
  await tx.query(
    "INSERT INTO karigar.audit_events(actor_id, action, target_id) VALUES ($1, $2, $3)",
    [actor, action, target],
  );
}
