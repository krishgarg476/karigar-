import { access, mkdir, mkdtemp, rename, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { loadEnvFile } from "node:process";
import { openDatabase, requireDemo } from "../src/server/data/database.ts";
import { passwordIsValid, secret } from "../src/server/data/identity.ts";
import { populateShowcase, showcaseCounts } from "./showcase-records.ts";

const marker = ".karigar-operational-showcase-v1";
const root = resolve(".karigar-local");
const arguments_ = process.argv.slice(2);
if (arguments_.some((value) => value !== "--verification"))
  throw new Error("Use demo:showcase or demo:showcase -- --verification.");
const target = join(
  root,
  arguments_.includes("--verification")
    ? "operational-showcase-verification"
    : "operational-showcase",
);

try {
  loadEnvFile(".env.local");
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
}
requireDemo();

async function exists(path: string) {
  try {
    await access(path);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return false;
  }
}

if (await exists(target)) {
  if (!(await exists(join(target, marker))))
    throw new Error(
      "The target already exists and was not created by this command.",
    );
  const db = await openDatabase(target);
  try {
    console.table(await showcaseCounts(db));
  } finally {
    await db.close();
  }
  console.log("Existing operational showcase preserved at " + target);
} else {
  const configured = process.env.KARIGAR_DEMO_PASSWORD;
  const password = configured || secret();
  if (!passwordIsValid(password))
    throw new Error("The local password must be 12–128 characters.");
  await mkdir(root, { recursive: true });
  const directory = await mkdtemp(join(root, "operational-build-"));
  const db = await openDatabase(directory);
  try {
    await populateShowcase(db, password);
    console.table(await showcaseCounts(db));
  } finally {
    await db.close();
  }
  await writeFile(
    join(directory, marker),
    "Karigar isolated operational showcase\n",
    { flag: "wx" },
  );
  await rename(directory, target);
  console.log("Operational showcase created at " + target);
  if (!configured)
    console.log("Password for the new local showcase accounts: " + password);
}
