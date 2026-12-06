import type { PGlite } from "@electric-sql/pglite";
import { audit, requireDemo } from "../src/server/data/database.ts";
import {
  digest,
  hashPassword,
  passwordIsValid,
  type Role,
} from "../src/server/data/identity.ts";

const demoAccounts = {
  "buyer@karigar.test": "buyer",
  "artisan@karigar.test": "artisan",
  "river-artisan@karigar.test": "artisan",
  "coordinator@karigar.test": "coordinator",
  "river-coordinator@karigar.test": "coordinator",
  "admin@karigar.test": "admin",
} satisfies Record<string, Role>;

export async function resetDemoPasswords(db: PGlite, password: string) {
  requireDemo();
  if (!passwordIsValid(password))
    throw new Error("Use a password with 12–128 characters.");

  const targets = Object.entries(demoAccounts);
  const hashes = await Promise.all(targets.map(() => hashPassword(password)));
  return db.transaction(async (tx) => {
    const { rows } = await tx.query<{
      id: string;
      email: string;
      role: Role;
      disabled: boolean;
    }>(
      `SELECT id,email,role,disabled FROM karigar.accounts
      WHERE email=ANY($1::text[]) ORDER BY email FOR UPDATE`,
      [Object.keys(demoAccounts)],
    );
    const accounts = targets.map(([email, role], index) => {
      const account = rows.find((row) => row.email === email);
      if (!account || account.role !== role || account.disabled)
        throw new Error(
          `Expected an enabled seeded ${role} account for ${email}. No passwords were changed.`,
        );
      return { ...account, hash: hashes[index] };
    });

    for (const { id, hash } of accounts) {
      await tx.query(
        "UPDATE karigar.accounts SET password_hash=$1 WHERE id=$2",
        [hash, id],
      );
      await audit(tx, null, "password.reset_operator_demo", id);
    }

    const ids = accounts.map(({ id }) => id);
    await tx.query(
      "UPDATE karigar.sessions SET expires_at=now() WHERE account_id=ANY($1::uuid[]) AND expires_at>now()",
      [ids],
    );
    await tx.query(
      `UPDATE karigar.recovery_tokens SET consumed_at=now()
      WHERE account_id=ANY($1::uuid[]) AND consumed_at IS NULL AND expires_at>now()`,
      [ids],
    );
    await tx.query(
      `UPDATE karigar.auth_attempts SET window_start=now()-interval '16 minutes'
      WHERE bucket=ANY($1::text[])`,
      [accounts.map(({ email }) => "login:" + digest(email))],
    );
    return accounts.length;
  });
}
