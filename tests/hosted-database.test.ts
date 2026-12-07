import assert from "node:assert/strict";
import { test } from "node:test";
import { asActor, openDatabase } from "../src/server/data/database.ts";
import {
  postgresConnection,
  runtimeRole,
  supabasePoolerUrl,
} from "../src/server/data/postgres.ts";
import { publicCatalogue } from "../src/server/data/catalogue.ts";
import { seed } from "../src/server/data/seed.ts";

const host = "aws-0-fixture.pooler.supabase.com";
const uri = (role: string, port: string, password: string) =>
  `postgresql://${role}.testref:${password}@${host}:${port}/postgres`;

test("hosted pooler input validates the role and port and preserves password punctuation", () => {
  const session = supabasePoolerUrl(
    uri("postgres", "5432", "  fixture#pass@word  ") + "?sslmode=require",
    "5432",
    "postgres",
    "session",
    true,
  );
  assert.equal(session.password, "fixture#pass@word");
  assert.equal(session.url.search, "");
  const config = postgresConnection(session, "-----BEGIN CERTIFICATE-----");
  assert.deepEqual(config.ssl, {
    ca: "-----BEGIN CERTIFICATE-----",
    rejectUnauthorized: true,
  });
  assert.throws(() =>
    supabasePoolerUrl(
      uri("postgres", "6543", "fixture"),
      "6543",
      runtimeRole,
      "runtime",
    ),
  );
  assert.throws(() =>
    supabasePoolerUrl(
      uri(runtimeRole, "5432", "fixture"),
      "6543",
      runtimeRole,
      "runtime",
    ),
  );
  assert.throws(() =>
    supabasePoolerUrl(
      uri(runtimeRole, "6543", "fixture") + "?host=other.example",
      "6543",
      runtimeRole,
      "runtime",
    ),
  );
  assert.throws(() =>
    supabasePoolerUrl(
      uri(runtimeRole, "6543", "fixture").replace(host, host + ".example"),
      "6543",
      runtimeRole,
      "runtime",
    ),
  );
  assert.throws(() =>
    supabasePoolerUrl(
      uri("postgres", "5432", "[YOUR-PASSWORD]"),
      "5432",
      "postgres",
      "session",
      true,
    ),
  );
});

test("forward migration restricts runtime database capabilities and preserves the anonymous role", async () => {
  const db = await openDatabase("memory://");
  try {
    await seed(db, "karigar-fixture-only-hosted");
    await db.exec("SET ROLE karigar_runtime");
    const {
      rows: [role],
    } = await db.query<{
      may_login: boolean;
      may_manage_roles: boolean;
      may_bypass_rls: boolean;
      may_write_migrations: boolean;
      may_change_role: boolean;
      may_change_snapshot: boolean;
      may_truncate: boolean;
    }>(`SELECT rolcanlogin AS may_login, rolcreaterole AS may_manage_roles,
      rolbypassrls AS may_bypass_rls,
      has_table_privilege(current_user, 'public.karigar_migrations', 'INSERT') AS may_write_migrations,
      has_column_privilege(current_user, 'karigar.accounts', 'role', 'UPDATE') AS may_change_role,
      has_table_privilege(current_user, 'karigar.order_snapshots', 'UPDATE') AS may_change_snapshot,
      has_table_privilege(current_user, 'karigar.orders', 'TRUNCATE') AS may_truncate
      FROM pg_roles WHERE rolname = current_user`);
    assert.equal(
      Object.values(role).every((allowed) => allowed === false),
      true,
    );
    await assert.rejects(
      db.query(`INSERT INTO karigar.accounts(email,display_name,role,password_hash)
      VALUES ('forbidden@karigar.test','Forbidden','admin','unused')`),
      { code: "42501" },
    );
    assert.equal((await publicCatalogue(db)).listings.length, 4);
    await assert.rejects(
      asActor(db, null, (tx) => tx.query("SELECT email FROM karigar.accounts")),
      { code: "42501" },
    );
    const { rows } = await db.query<{ current_user: string }>(
      "SELECT current_user",
    );
    assert.equal(rows[0].current_user, runtimeRole);
  } finally {
    await db.close();
  }
});
