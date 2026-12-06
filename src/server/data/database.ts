import { readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { PGlite, type Transaction } from "@electric-sql/pglite";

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

export async function migrate(db: PGlite) {
  const directory = resolve("database/migrations");
  const files = (await readdir(directory))
    .filter((file) => /^\d+_.*\.sql$/.test(file))
    .sort();
  await db.transaction(async (tx) => {
    await tx.exec(
      "CREATE TABLE IF NOT EXISTS public.karigar_migrations (name text PRIMARY KEY)",
    );
    const applied = await tx.query<{ name: string }>(
      "SELECT name FROM public.karigar_migrations",
    );
    const names = new Set(applied.rows.map(({ name }) => name));
    for (const file of files) {
      if (names.has(file)) continue;
      await tx.exec(await readFile(resolve(directory, file), "utf8"));
      await tx.query("INSERT INTO public.karigar_migrations VALUES ($1)", [
        file,
      ]);
    }
  });
}

export async function asActor<T>(
  db: PGlite,
  actorId: string | null,
  query: (tx: Transaction) => Promise<T>,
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
  tx: Transaction,
  actor: string | null,
  action: string,
  target: string,
) {
  await tx.query(
    "INSERT INTO karigar.audit_events(actor_id, action, target_id) VALUES ($1, $2, $3)",
    [actor, action, target],
  );
}
