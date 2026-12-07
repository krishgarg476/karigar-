import assert from "node:assert/strict";
import { createHash, createHmac, pbkdf2Sync, randomBytes } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { parseEnv } from "node:util";
import {
  asActor,
  migrate,
  requireDemo,
  type Database,
} from "../src/server/data/database.ts";
import { publicCatalogue, readMedia } from "../src/server/data/catalogue.ts";
import {
  isSecret,
  normalizedEmail,
  pendingRecoveryToken,
  secret,
  sessionActor,
  signIn,
  signOut,
} from "../src/server/data/identity.ts";
import {
  assertHostedRuntime,
  hostedRuntimeFile,
  openPostgres,
  postgresConnection,
  readSupabaseCertificate,
  runtimeRole,
  supabasePoolerUrl,
} from "../src/server/data/postgres.ts";
import { fixtureAccounts, seed } from "../src/server/data/seed.ts";

const setupFile = ".env.supabase.setup.local";
const accountsFile = ".env.supabase.accounts.json";

class OperatorError extends Error {}

async function readEnv(file: string) {
  try {
    return parseEnv(await readFile(file, "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

async function setupCredentials() {
  // Preserve unescaped password punctuation. A setup value occupies one line.
  let contents = "";
  try {
    contents = await readFile(setupFile, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  const entries = new Map<string, string>();
  for (const line of contents.split(/\r?\n/)) {
    const match =
      /^\s*(KARIGAR_SUPABASE_(?:SESSION|TRANSACTION)_URL)=(.*)$/.exec(line);
    if (!match) continue;
    if (entries.has(match[1])) {
      throw new OperatorError(`Use one entry per pooler URI in ${setupFile}.`);
    }
    entries.set(match[1], match[2].trim());
  }
  return entries;
}

// Send a verifier rather than the runtime password in SQL administration statements.
function scramVerifier(password: string) {
  const salt = randomBytes(16);
  const iterations = 4096;
  const salted = pbkdf2Sync(password, salt, iterations, 32, "sha256");
  const clientKey = createHmac("sha256", salted).update("Client Key").digest();
  const stored = createHash("sha256").update(clientKey).digest("base64");
  const server = createHmac("sha256", salted)
    .update("Server Key")
    .digest("base64");
  return `SCRAM-SHA-256$${iterations}:${salt.toString("base64")}$${stored}:${server}`;
}

async function provisionRuntime(
  owner: Database,
  transaction: ReturnType<typeof supabasePoolerUrl>,
  ca: string,
) {
  return owner.transaction(async (tx) => {
    await tx.exec("SELECT pg_advisory_xact_lock(132908919, 2)");
    const {
      rows: [role],
    } = await tx.query<{ rolcanlogin: boolean }>(
      "SELECT rolcanlogin FROM pg_roles WHERE rolname=$1",
      [runtimeRole],
    );
    if (!role)
      throw new OperatorError("Apply the hosted runtime role migration first.");
    const saved = await readEnv(hostedRuntimeFile);
    if (saved) {
      const current = supabasePoolerUrl(
        saved.KARIGAR_DATABASE_URL,
        "6543",
        runtimeRole,
        "Saved runtime URI",
      );
      if (
        current.ref !== transaction.ref ||
        current.url.hostname !== transaction.url.hostname
      ) {
        throw new OperatorError(
          "The saved runtime credentials belong to a different project.",
        );
      }
      if (saved.KARIGAR_DATABASE_CA !== Buffer.from(ca).toString("base64")) {
        throw new OperatorError(
          "The TLS certificate differs from the saved runtime configuration.",
        );
      }
      if (!role.rolcanlogin) {
        await activateRuntime(tx, current.password);
      }
      return current;
    }
    if (role.rolcanlogin) {
      throw new OperatorError(
        "The existing runtime login needs its original local credentials file.",
      );
    }
    const password = secret();
    const url = new URL(transaction.url);
    url.username = `${runtimeRole}.${transaction.ref}`;
    url.password = password;
    await writeFile(
      hostedRuntimeFile,
      `KARIGAR_DATABASE_BACKEND=postgres\nKARIGAR_DATABASE_URL=${url.href}\nKARIGAR_DATABASE_CA=${Buffer.from(ca).toString("base64")}\n`,
      { flag: "wx", mode: 0o600 },
    );
    await activateRuntime(tx, password);
    return { url, ref: transaction.ref, password };
  });
}

async function activateRuntime(
  tx: Pick<Database, "query" | "exec">,
  password: string,
) {
  // Generated from fixed-format bytes using base64; pg parameter binding is unsupported in ALTER ROLE.
  await tx.exec(
    `ALTER ROLE karigar_runtime LOGIN PASSWORD '${scramVerifier(password)}'`,
  );
}

async function fixturePasswords(ref: string, create: boolean) {
  type SavedPasswords = { project: string; passwords: Record<string, string> };
  let saved: SavedPasswords | null = null;
  try {
    saved = JSON.parse(
      await readFile(accountsFile, "utf8"),
    ) as SavedPasswords | null;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      throw new OperatorError(
        "The local fictional account passwords file is invalid.",
      );
    }
  }
  if (saved && saved.project !== ref) {
    throw new OperatorError(
      "The saved fictional account passwords belong to a different project.",
    );
  }
  if (!saved && !create) {
    throw new OperatorError(
      "The local hosted account password file is missing.",
    );
  }
  const passwords = Object.fromEntries(
    fixtureAccounts(true).map(({ email }) => [
      email,
      saved ? saved.passwords?.[email] : secret(),
    ]),
  );
  if (
    !Object.values(passwords).every(
      (password) => typeof password === "string" && isSecret(password),
    )
  ) {
    throw new OperatorError(
      "The local fictional account passwords file is invalid.",
    );
  }
  if (!saved) {
    await writeFile(
      accountsFile,
      JSON.stringify({ project: ref, passwords }, null, 2) + "\n",
      { flag: "wx", mode: 0o600 },
    );
  }
  return passwords;
}

async function verifyRuntime(db: Database, passwords: Record<string, string>) {
  await assertHostedRuntime(db);
  const catalogue = await publicCatalogue(db);
  assert.ok(catalogue.listings.length >= 22);
  assert.equal(new Set(catalogue.listings.map(({ type }) => type)).size, 4);
  assert.ok((await readMedia(db, null, "thread-study"))?.content.length);
  assert.equal(await readMedia(db, null, "clay-reference"), null);
  await assert.rejects(
    asActor(db, null, (tx) => tx.query("SELECT email FROM karigar.accounts")),
    { code: "42501" },
  );
  assert.equal(await readMedia(db, null, "review-study"), null);
  for (const { email, role } of fixtureAccounts(false)) {
    const token = await signIn(db, email, passwords[email]);
    if (!token) {
      throw new OperatorError(
        `Hosted verification could not authenticate ${email}. Existing passwords are preserved.`,
      );
    }
    try {
      assert.equal((await sessionActor(db, token))?.role, role);
    } finally {
      await signOut(db, token);
    }
    console.log(
      `Verified hosted ${role} sign-in and session revocation for ${email}.`,
    );
  }
  console.log(
    `Verified ${catalogue.listings.length} hosted listings, four listing types, TLS and public/private media access.`,
  );
}

let stage = "configuration";

async function main() {
  requireDemo();
  if (process.env.VERCEL === "1") {
    throw new OperatorError("Run hosted database operator commands locally.");
  }
  const command = process.argv[2];
  if (command !== "setup" && command !== "verify" && command !== "inbox") {
    throw new OperatorError(
      "Expected a hosted database setup, verify or inbox command.",
    );
  }
  const ca = await readSupabaseCertificate().catch(() => {
    throw new OperatorError(
      "Save the Supabase dashboard certificate as .env.supabase-ca.crt.",
    );
  });
  let runtime: ReturnType<typeof supabasePoolerUrl>;
  let passwords: Record<string, string> | undefined;
  if (command === "setup") {
    const entries = await setupCredentials();
    const sessionValue = entries.get("KARIGAR_SUPABASE_SESSION_URL");
    const transactionValue = entries.get("KARIGAR_SUPABASE_TRANSACTION_URL");
    if (!sessionValue || !transactionValue) {
      throw new OperatorError(
        `Both pooler URIs must be saved in ${setupFile}.`,
      );
    }
    let session: ReturnType<typeof supabasePoolerUrl>;
    let transaction: ReturnType<typeof supabasePoolerUrl>;
    try {
      session = supabasePoolerUrl(
        sessionValue,
        "5432",
        "postgres",
        "KARIGAR_SUPABASE_SESSION_URL",
        true,
      );
      transaction = supabasePoolerUrl(
        transactionValue,
        "6543",
        "postgres",
        "KARIGAR_SUPABASE_TRANSACTION_URL",
        true,
      );
    } catch (error) {
      throw new OperatorError((error as Error).message);
    }
    if (
      session.ref !== transaction.ref ||
      session.url.hostname !== transaction.url.hostname
    ) {
      throw new OperatorError(
        "Both pooler URIs must belong to the same Supabase project.",
      );
    }
    const owner = openPostgres({ ...postgresConnection(session, ca), max: 1 });
    try {
      stage = "session-pooler authentication";
      const connected = await owner.query<{ owner: boolean }>(
        "SELECT current_user='postgres' AS owner",
      );
      assert.equal(connected.rows[0]?.owner, true);
      stage = "forward migrations";
      await migrate(owner, { hosted: true });
      stage = "runtime role provisioning";
      runtime = await provisionRuntime(owner, transaction, ca);
      stage = "fictional fixture setup";
      const fixtures = await fixturePasswords(session.ref, true);
      passwords = fixtures;
      const created = await seed(owner, (email) => fixtures[email], {
        showcase: true,
      });
      console.log(
        `Hosted migrations applied. Seeded ${created.length} new fictional accounts.`,
      );
    } finally {
      await owner.close();
    }
  } else {
    const saved = await readEnv(hostedRuntimeFile);
    runtime = supabasePoolerUrl(
      saved?.KARIGAR_DATABASE_URL,
      "6543",
      runtimeRole,
      "Saved runtime URI",
    );
    if (command === "verify")
      passwords = await fixturePasswords(runtime.ref, false);
  }
  stage = "transaction-pooler runtime verification";
  const db = openPostgres(postgresConnection(runtime, ca));
  try {
    if (command === "inbox") {
      if (!process.stdout.isTTY) {
        throw new OperatorError(
          "Open the hosted demo inbox from a private interactive terminal.",
        );
      }
      const email = normalizedEmail(process.argv[3] ?? "");
      if (!email) throw new OperatorError("Supply the hosted account email.");
      await assertHostedRuntime(db);
      const token = await pendingRecoveryToken(db, email);
      console.log(
        token
          ? "DEMO reset path: /recover/" + token
          : "No pending hosted recovery link.",
      );
      return;
    }
    assert.ok(passwords);
    await verifyRuntime(db, passwords);
    console.log(
      `Vercel runtime values are in ${hostedRuntimeFile}. Fictional account passwords are in ${accountsFile}.`,
    );
  } finally {
    await db.close();
  }
}

main().catch((error: unknown) => {
  if (error instanceof OperatorError) {
    console.error(error.message);
  } else {
    const code = (error as NodeJS.ErrnoException).code;
    const hint = code && /^[A-Z0-9_]+$/.test(code) ? ` (${code})` : "";
    console.error(`Hosted database ${stage} failed${hint}.`);
  }
  process.exitCode = 1;
});
