import { readFile } from "node:fs/promises";
import pg from "pg";
import type { PoolClient, PoolConfig } from "pg";
import {
  migrationFiles,
  requireDemo,
  type Database,
  type DatabaseTransaction,
} from "./database.ts";

export const runtimeRole = "karigar_runtime";
export const supabaseCertificate = ".env.supabase-ca.crt";
export const hostedRuntimeFile = ".env.supabase.runtime.local";

export function supabasePoolerUrl(
  value: string | undefined,
  port: "5432" | "6543",
  role: string,
  variable: string,
  operatorInput = false,
) {
  const invalid = () =>
    new Error(
      `${variable} must be the ${role} shared Supabase pooler URI on port ${port}.`,
    );
  try {
    let input = value?.trim() ?? "";
    if (operatorInput) {
      // The dashboard template leaves the password unencoded. Delimit it
      // against the expected provider hostname, then encode it as a URI value.
      const wrapped = /^(['"])(.*)\1$/.exec(input);
      if (wrapped) input = wrapped[2];
      const parts =
        /^(postgres(?:ql)?:\/\/postgres\.[a-z0-9]+:)(.+)(@[a-z0-9-]+\.pooler\.supabase\.com:\d+\/postgres(?:\?sslmode=[a-z-]+)?)$/.exec(
          input,
        );
      if (!parts) throw invalid();
      const password = decodeURIComponent(
        parts[2].trim().replace(/%(?![0-9a-f]{2})/gi, "%25"),
      );
      input = parts[1] + encodeURIComponent(password) + parts[3];
    }
    const url = new URL(input);
    const [login, ref, extra] = url.username.split(".");
    const password = decodeURIComponent(url.password);
    if (
      !["postgresql:", "postgres:"].includes(url.protocol) ||
      !/^[a-z0-9-]+\.pooler\.supabase\.com$/.test(url.hostname) ||
      url.port !== port ||
      url.pathname !== "/postgres" ||
      login !== role ||
      !/^[a-z0-9]+$/.test(ref ?? "") ||
      extra !== undefined ||
      !password ||
      /\[.*password.*\]/i.test(password) ||
      url.hash ||
      [...url.searchParams.keys()].some((key) => key !== "sslmode")
    )
      throw invalid();
    // TLS policy is set in code. URI parameters cannot override it.
    url.search = "";
    return { url, ref, password };
  } catch {
    throw invalid();
  }
}

export function postgresConnection(
  connection: ReturnType<typeof supabasePoolerUrl>,
  ca: string,
): PoolConfig {
  if (!ca.includes("-----BEGIN CERTIFICATE-----")) {
    throw new Error("The Supabase TLS root must be a PEM certificate.");
  }
  return {
    host: connection.url.hostname,
    port: Number(connection.url.port),
    database: "postgres",
    user: connection.url.username,
    password: connection.password,
    ssl: { ca, rejectUnauthorized: true },
  };
}

export async function readSupabaseCertificate() {
  return readFile(supabaseCertificate, "utf8").catch(() => {
    throw new Error(
      `Supabase TLS certificate missing. Save the dashboard certificate as ${supabaseCertificate}.`,
    );
  });
}

const parsers: NonNullable<PoolConfig["types"]> = {
  getTypeParser(oid, format) {
    if (format !== "binary") {
      if (oid === pg.types.builtins.DATE) {
        return (day: string) => new Date(`${day}T00:00:00.000Z`);
      }
      if (oid === pg.types.builtins.INT8) {
        return (value: string) => {
          const number = Number(value);
          return Number.isSafeInteger(number) ? number : BigInt(value);
        };
      }
    }
    return pg.types.getTypeParser(oid, format);
  },
};

function queries(connection: pg.Pool | PoolClient): DatabaseTransaction {
  return {
    async query<T>(sql: string, params?: unknown[]) {
      return connection.query<T & pg.QueryResultRow>(
        sql,
        params?.map((value) =>
          value instanceof Uint8Array ? Buffer.from(value) : value,
        ),
      );
    },
    async exec(sql: string) {
      await connection.query(sql);
    },
  };
}

export function openPostgres(config: PoolConfig): Database {
  const pool = new pg.Pool({
    max: 2,
    idleTimeoutMillis: 5_000,
    connectionTimeoutMillis: 8_000,
    allowExitOnIdle: true,
    types: parsers,
    ...config,
  });
  pool.on("error", () =>
    console.error("An idle PostgreSQL connection closed."),
  );
  return {
    ...queries(pool),
    async transaction(handler) {
      const client = await pool.connect();
      let discard = false;
      const onConnectionError = () => {
        discard = true;
      };
      client.on("error", onConnectionError);
      try {
        await client.query("BEGIN");
        const result = await handler(queries(client));
        await client.query("COMMIT");
        return result;
      } catch (error) {
        if (!discard) {
          try {
            await client.query("ROLLBACK");
          } catch {
            discard = true;
          }
        }
        throw error;
      } finally {
        client.release(discard);
        client.off("error", onConnectionError);
      }
    },
    close: () => pool.end(),
  };
}

export async function assertHostedRuntime(db: Database) {
  const expected = await migrationFiles();
  const { rows } = await db.query<{ name: string }>(
    "SELECT name FROM public.karigar_migrations ORDER BY name",
  );
  // Older instances can continue serving while forward migrations are being rolled out.
  const applied = new Set(rows.map(({ name }) => name));
  if (expected.some((name) => !applied.has(name))) {
    throw new Error(
      "The hosted database is missing required KARIGAR migrations.",
    );
  }
  const result = await db.query<{ restricted: boolean }>(
    `SELECT current_user = $1 AND rolcanlogin AND NOT (
      rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls OR
      has_database_privilege(current_user, current_database(), 'CREATE') OR
      has_schema_privilege(current_user, 'karigar', 'CREATE') OR
      has_schema_privilege(current_user, 'catalogue', 'CREATE') OR
      has_schema_privilege(current_user, 'public', 'CREATE') OR
      has_table_privilege(current_user, 'public.karigar_migrations', 'INSERT') OR
      has_table_privilege(current_user, 'karigar.order_snapshots', 'UPDATE')
    ) AS restricted FROM pg_roles WHERE rolname = current_user`,
    [runtimeRole],
  );
  if (!result.rows[0]?.restricted) {
    throw new Error("The hosted database login has unexpected privileges.");
  }
}

export async function openHostedDatabase(): Promise<Database> {
  requireDemo();
  const connection = supabasePoolerUrl(
    process.env.KARIGAR_DATABASE_URL,
    "6543",
    runtimeRole,
    "KARIGAR_DATABASE_URL",
  );
  const ca = process.env.KARIGAR_DATABASE_CA
    ? Buffer.from(process.env.KARIGAR_DATABASE_CA, "base64").toString("utf8")
    : await readSupabaseCertificate();
  const db = openPostgres(postgresConnection(connection, ca));
  try {
    await assertHostedRuntime(db);
    return db;
  } catch (error) {
    await db.close();
    throw error;
  }
}
