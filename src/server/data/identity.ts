import {
  createHash,
  randomBytes,
  scrypt as derive,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import type { Database, DatabaseTransaction } from "./database.ts";
import { audit } from "./database.ts";

const scrypt = promisify(derive);
export const workspacePaths = {
  buyer: "/buyer",
  artisan: "/studio",
  coordinator: "/coordinator",
  admin: "/admin",
} as const;
export type Role = keyof typeof workspacePaths;
export type Actor = { id: string; role: Role; display_name: string };
type Identity = Actor & { password_hash: string };
export const sessionSeconds = 60 * 60 * 12;
export const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
export const secret = () => randomBytes(32).toString("base64url");
export const isSecret = (value: string) => /^[A-Za-z0-9_-]{43}$/.test(value);
export const passwordIsValid = (value: string) =>
  value.length >= 12 && value.length <= 128;

export function normalizedEmail(value: string) {
  const email = value.trim().toLowerCase();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ? email
    : null;
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const key = (await scrypt(password, salt, 64)) as Buffer;
  return salt + ":" + key.toString("hex");
}

async function verifyPassword(password: string, hash?: string) {
  const [salt, expected] = (
    hash ?? "0".repeat(32) + ":" + "0".repeat(128)
  ).split(":");
  const key = (await scrypt(password, salt, 64)) as Buffer;
  return timingSafeEqual(key, Buffer.from(expected, "hex")) && Boolean(hash);
}

async function attempt(db: Database, operation: string, identity: string) {
  const result = await db.query<{ attempts: number }>(
    `
    INSERT INTO karigar.auth_attempts VALUES ($1, 1, now())
    ON CONFLICT (bucket) DO UPDATE SET
      attempts = CASE WHEN auth_attempts.window_start < now() - interval '15 minutes'
        THEN 1 ELSE least(auth_attempts.attempts + 1, 9) END,
      window_start = CASE WHEN auth_attempts.window_start < now() - interval '15 minutes'
        THEN now() ELSE auth_attempts.window_start END
    RETURNING attempts`,
    [operation + ":" + digest(identity)],
  );
  return result.rows[0].attempts <= 8;
}

async function createSession(tx: DatabaseTransaction, id: string) {
  const token = secret();
  await tx.query(
    "INSERT INTO karigar.sessions VALUES ($1,$2,now() + $3::int * interval '1 second')",
    [digest(token), id, sessionSeconds],
  );
  return token;
}

export async function register(
  db: Database,
  input: {
    email: string;
    password: string;
    name: string;
    mobile: string;
    locale: string;
  },
) {
  const email = normalizedEmail(input.email);
  const name = input.name.trim();
  const mobile = input.mobile.trim();
  if (
    !email ||
    !passwordIsValid(input.password) ||
    !name ||
    name.length > 100 ||
    mobile.length > 32
  )
    return null;
  if (!(await attempt(db, "register", email))) return null;
  const hash = await hashPassword(input.password);
  return db.transaction(async (tx) => {
    const result = await tx.query<{ id: string }>(
      `
      INSERT INTO karigar.accounts(email,password_hash,display_name,mobile,locale)
      VALUES ($1,$2,$3,$4,$5) ON CONFLICT(email) DO NOTHING RETURNING id`,
      [email, hash, name, mobile || null, input.locale === "hi" ? "hi" : "en"],
    );
    const account = result.rows[0];
    if (!account) return null;
    await audit(tx, account.id, "account.registered", account.id);
    return createSession(tx, account.id);
  });
}

export async function signIn(db: Database, address: string, password: string) {
  const email = normalizedEmail(address);
  if (!email || password.length > 128 || !(await attempt(db, "login", email)))
    return null;
  const {
    rows: [account],
  } = await db.query<Identity>(
    "SELECT id, password_hash FROM karigar.accounts WHERE email=$1 AND NOT disabled",
    [email],
  );
  if (!(await verifyPassword(password, account?.password_hash))) return null;
  return db.transaction(async (tx) => {
    const active = await tx.query(
      `
      SELECT id FROM karigar.accounts WHERE id=$1 AND password_hash=$2 AND NOT disabled FOR UPDATE`,
      [account.id, account.password_hash],
    );
    if (!active.rows.length) return null;
    await tx.query("DELETE FROM karigar.auth_attempts WHERE bucket=$1", [
      "login:" + digest(email),
    ]);
    await audit(tx, account.id, "session.created", account.id);
    return createSession(tx, account.id);
  });
}

export async function sessionActor(db: Database, token: string) {
  if (!isSecret(token)) return null;
  const result = await db.query<Actor>(
    `
    SELECT a.id, a.role, a.display_name FROM karigar.accounts a
    JOIN karigar.sessions s ON s.account_id = a.id
    WHERE s.digest=$1 AND s.expires_at>now() AND NOT a.disabled`,
    [digest(token)],
  );
  return result.rows[0] ?? null;
}

export async function signOut(db: Database, token: string) {
  if (!isSecret(token)) return;
  await db.transaction(async (tx) => {
    const {
      rows: [session],
    } = await tx.query<{ account_id: string }>(
      "DELETE FROM karigar.sessions WHERE digest=$1 RETURNING account_id",
      [digest(token)],
    );
    if (session)
      await audit(
        tx,
        session.account_id,
        "session.revoked",
        session.account_id,
      );
  });
}

export async function requestRecovery(db: Database, address: string) {
  const email = normalizedEmail(address);
  if (!email || !(await attempt(db, "recover", email))) return;
  await db.transaction(async (tx) => {
    const {
      rows: [account],
    } = await tx.query<{ id: string }>(
      "SELECT id FROM karigar.accounts WHERE email=$1 AND NOT disabled FOR UPDATE",
      [email],
    );
    if (!account) return;
    await tx.query("DELETE FROM karigar.recovery_tokens WHERE account_id=$1", [
      account.id,
    ]);
    const token = secret();
    const hash = digest(token);
    await tx.query(
      "INSERT INTO karigar.recovery_tokens VALUES ($1,$2,now() + interval '30 minutes',NULL)",
      [hash, account.id],
    );
    await tx.query(
      "INSERT INTO karigar.demo_recovery_outbox(digest, token) VALUES ($1,$2)",
      [hash, token],
    );
    await audit(tx, account.id, "recovery.queued_demo", account.id);
  });
}

export async function pendingRecoveryToken(db: Database, email: string) {
  const { rows } = await db.query<{ token: string }>(
    `SELECT o.token FROM karigar.demo_recovery_outbox o JOIN karigar.recovery_tokens t USING (digest)
    JOIN karigar.accounts a ON a.id=t.account_id
    WHERE a.email=$1 AND t.expires_at>now() AND t.consumed_at IS NULL AND NOT a.disabled`,
    [email],
  );
  return rows[0]?.token ?? null;
}

export async function resetPassword(
  db: Database,
  token: string,
  password: string,
) {
  if (!isSecret(token) || !passwordIsValid(password)) return false;
  const hash = digest(token);
  const lookup = await db.query<{ account_id: string }>(
    `
    SELECT account_id FROM karigar.recovery_tokens
    WHERE digest=$1 AND expires_at>now() AND consumed_at IS NULL`,
    [hash],
  );
  if (!lookup.rows.length) return false;
  const id = lookup.rows[0].account_id;
  const passwordHash = await hashPassword(password);
  return db.transaction(async (tx) => {
    const account = await tx.query(
      "SELECT id FROM karigar.accounts WHERE id=$1 AND NOT disabled FOR UPDATE",
      [id],
    );
    if (!account.rows.length) return false;
    const consumed = await tx.query(
      `UPDATE karigar.recovery_tokens SET consumed_at=now()
      WHERE digest=$1 AND account_id=$2 AND expires_at>now() AND consumed_at IS NULL RETURNING digest`,
      [hash, id],
    );
    if (!consumed.rows.length) return false;
    await tx.query("DELETE FROM karigar.demo_recovery_outbox WHERE digest=$1", [
      hash,
    ]);
    await tx.query("UPDATE karigar.accounts SET password_hash=$1 WHERE id=$2", [
      passwordHash,
      id,
    ]);
    await tx.query("DELETE FROM karigar.sessions WHERE account_id=$1", [id]);
    await audit(tx, id, "password.reset", id);
    return true;
  });
}
