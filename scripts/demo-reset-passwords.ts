import { realpath, stat } from "node:fs/promises";
import { join, resolve } from "node:path";
import { exit, loadEnvFile, stderr, stdin, stdout } from "node:process";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { PGlite } from "@electric-sql/pglite";
import { requireDemo } from "../src/server/data/database.ts";
import { passwordIsValid } from "../src/server/data/identity.ts";
import { resetDemoPasswords } from "./demo-passwords.ts";

async function enterPassword() {
  const abort = new AbortController();
  const prompt = createInterface({
    input: stdin,
    // Keep normal terminal editing and discard its echo.
    output: new Writable({
      write(_chunk, _encoding, done) {
        done();
      },
    }),
    terminal: true,
    historySize: 0,
  });
  prompt.once("SIGINT", () => abort.abort());
  prompt.once("close", () => abort.abort());
  try {
    stdout.write("New demo password (12–128 characters, hidden): ");
    const password = await prompt.question("", { signal: abort.signal });
    if (!passwordIsValid(password))
      throw new Error("Use a password with 12–128 characters.");
    stdout.write("\nConfirm new demo password (hidden): ");
    if (password !== (await prompt.question("", { signal: abort.signal })))
      throw new Error("Passwords do not match. No passwords were changed.");
    return password;
  } finally {
    prompt.close();
    stdin.unref();
    stdout.write("\n");
  }
}

async function main() {
  try {
    loadEnvFile(".env.local");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  requireDemo();
  if (process.argv.length !== 2 || !stdin.isTTY || !stdout.isTTY)
    throw new Error(
      "Run demo:reset-passwords in an interactive terminal without arguments or redirection.",
    );

  const directory = process.env.KARIGAR_DB_DIR ?? ".karigar-db";
  if (directory.includes("://"))
    throw new Error("The command requires an existing local PGlite directory.");
  const location = await realpath(resolve(directory)).catch(() => null);
  const markers =
    location &&
    !/^[\\/]{2}/.test(location) &&
    (await Promise.all([
      stat(join(location, "PG_VERSION")).catch(() => null),
      stat(join(location, "global", "pg_control")).catch(() => null),
    ]));
  if (!location || !markers || !markers.every((marker) => marker?.isFile()))
    throw new Error(
      "No existing local PGlite database found. Check KARIGAR_DB_DIR.",
    );

  console.log("Resetting the six seeded demo accounts in " + location);
  const password = await enterPassword();
  // Open the existing cluster directly so this command never seeds or migrates it.
  const db = await PGlite.create(location);
  return resetDemoPasswords(db, password).finally(() => db.close());
}

// Flush the final message before leaving the interactive terminal.
void main().then(
  (count) => {
    stdout.write(
      `Reset ${count} demo passwords. Sign in again with the password you entered.\n`,
      () => exit(0),
    );
  },
  (error: unknown) => {
    const message =
      error instanceof Error
        ? error.name === "AbortError"
          ? "Password reset cancelled."
          : error.message
        : "Password reset failed.";
    stderr.write(message + "\n", () => exit(1));
  },
);
