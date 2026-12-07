import { constants } from "node:fs";
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { loadEnvFile } from "node:process";
import { PGlite } from "@electric-sql/pglite";
import { requireDemo } from "../src/server/data/database.ts";

try {
  loadEnvFile(".env.local");
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
}
requireDemo();

const [action, archiveOption, destinationOption, ...extra] =
  process.argv.slice(2);
if (
  !archiveOption ||
  extra.length ||
  !["backup", "restore"].includes(action) ||
  (action === "restore") !== Boolean(destinationOption)
)
  throw new Error(
    "Use db:backup -- <archive.tar.gz> or db:restore -- <archive.tar.gz> <new-directory>.",
  );
const archive = resolve(archiveOption);
if (!archive.toLowerCase().endsWith(".tar.gz"))
  throw new Error("The archive must end in .tar.gz.");

if (action === "backup") {
  const source = resolve(process.env.KARIGAR_DB_DIR ?? ".karigar-db");
  await access(resolve(source, "PG_VERSION"), constants.R_OK);
  await mkdir(dirname(archive), { recursive: true });
  const db = await PGlite.create(source);
  try {
    const dump = await db.dumpDataDir("gzip");
    await writeFile(archive, new Uint8Array(await dump.arrayBuffer()), {
      flag: "wx",
      mode: 0o600,
    });
  } finally {
    await db.close();
  }
  console.log(
    "Local database archive written. Keep it private and outside Git.",
  );
} else {
  const destination = resolve(destinationOption);
  const input = await readFile(archive);
  if (input[0] !== 0x1f || input[1] !== 0x8b)
    throw new Error("The archive is not a gzip database dump.");
  await mkdir(destination, { mode: 0o700 });
  const db = await PGlite.create(destination, {
    loadDataDir: new Blob([input], { type: "application/gzip" }),
  });
  try {
    const { rows } = await db.query<{ count: number }>(
      "SELECT count(*)::int AS count FROM public.karigar_migrations",
    );
    console.log(
      `Restored to a new local directory with ${rows[0].count} migration records.`,
    );
  } finally {
    await db.close();
  }
}
