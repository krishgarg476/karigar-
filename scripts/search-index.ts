import { loadEnvFile } from "node:process";
import { openDatabase } from "../src/server/data/database.ts";
import { refreshSearchIndex } from "../src/server/data/semantic-discovery.ts";

try {
  loadEnvFile(".env.local");
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
}
const db = await openDatabase();
try {
  const result = await refreshSearchIndex(
    db,
    process.argv.includes("--rebuild"),
  );
  console.log(
    `Indexed ${result.total} published search documents (${result.updated} updated) with ${result.model}.`,
  );
} finally {
  await db.close();
}
