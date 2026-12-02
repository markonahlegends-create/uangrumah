import "server-only";

import { Pool, type PoolClient, type QueryResultRow } from "pg";

const globalForDatabase = globalThis as typeof globalThis & {
  __uangrumahPool?: Pool;
  __uangrumahSchemaReady?: Promise<void>;
};

const schema = `
CREATE TABLE IF NOT EXISTS uangrumah.schema_migrations (
  version INTEGER PRIMARY KEY,
  applied_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS uangrumah.users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS uangrumah.households (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS uangrumah.household_members (
  household_id TEXT NOT NULL REFERENCES uangrumah.households(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES uangrumah.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'member', 'viewer')),
  created_at TEXT NOT NULL,
  PRIMARY KEY (household_id, user_id)
);

CREATE TABLE IF NOT EXISTS uangrumah.sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES uangrumah.users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS uangrumah.invites (
  code TEXT PRIMARY KEY,
  household_id TEXT NOT NULL REFERENCES uangrumah.households(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('admin', 'member', 'viewer')),
  expires_at TEXT NOT NULL,
  used_by TEXT REFERENCES uangrumah.users(id),
  used_at TEXT,
  created_by TEXT NOT NULL REFERENCES uangrumah.users(id),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS uangrumah.entities (
  household_id TEXT NOT NULL REFERENCES uangrumah.households(id) ON DELETE CASCADE,
  collection TEXT NOT NULL,
  id TEXT NOT NULL,
  data JSONB NOT NULL,
  version INTEGER NOT NULL,
  deleted_at TEXT,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (household_id, collection, id)
);

CREATE TABLE IF NOT EXISTS uangrumah.changes (
  seq BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  household_id TEXT NOT NULL REFERENCES uangrumah.households(id) ON DELETE CASCADE,
  collection TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  version INTEGER NOT NULL,
  deleted_at TEXT,
  changed_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS uangrumah.mutations (
  id TEXT PRIMARY KEY,
  household_id TEXT NOT NULL REFERENCES uangrumah.households(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES uangrumah.users(id),
  result JSONB NOT NULL,
  created_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower
  ON uangrumah.users (LOWER(email));
CREATE INDEX IF NOT EXISTS idx_members_user
  ON uangrumah.household_members(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_user
  ON uangrumah.sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expiry
  ON uangrumah.sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_changes_household_seq
  ON uangrumah.changes(household_id, seq);
CREATE INDEX IF NOT EXISTS idx_entities_household_collection
  ON uangrumah.entities(household_id, collection);
CREATE INDEX IF NOT EXISTS idx_mutations_household
  ON uangrumah.mutations(household_id, created_at);
`;

function connectionString() {
  const value = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
  if (!value) {
    throw new Error(
      "DATABASE_URL belum dikonfigurasi. Isi connection string PostgreSQL pada environment variable.",
    );
  }
  return value;
}

function shouldUseSsl(value: string) {
  if (process.env.DATABASE_SSL === "disable") return false;
  if (process.env.DATABASE_SSL === "require") return true;
  return !/@(localhost|127\.0\.0\.1|::1)(:|\/)/.test(value);
}

export function getPool() {
  if (!globalForDatabase.__uangrumahPool) {
    const value = connectionString();
    globalForDatabase.__uangrumahPool = new Pool({
      connectionString: value,
      max: Math.max(1, Number(process.env.DATABASE_POOL_MAX ?? 5)),
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 15_000,
      ssl: shouldUseSsl(value) ? { rejectUnauthorized: false } : undefined,
    });
  }
  return globalForDatabase.__uangrumahPool;
}

async function migrate(client: PoolClient) {
  await client.query("SELECT pg_advisory_xact_lock(94712001)");
  const schemaExists = await client.query(
    "SELECT 1 FROM pg_namespace WHERE nspname = 'uangrumah'",
  );
  if (schemaExists.rowCount === 0) {
    await client.query("CREATE SCHEMA uangrumah");
  }
  await client.query(schema);
  await client.query(
    `INSERT INTO uangrumah.schema_migrations (version, applied_at)
     VALUES (1, $1)
     ON CONFLICT (version) DO NOTHING`,
    [nowIso()],
  );
}

async function ensureSchema() {
  if (!globalForDatabase.__uangrumahSchemaReady) {
    globalForDatabase.__uangrumahSchemaReady = (async () => {
      const client = await getPool().connect();
      try {
        await client.query("BEGIN");
        await migrate(client);
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK").catch(() => undefined);
        throw error;
      } finally {
        client.release();
      }
    })().catch((error) => {
      globalForDatabase.__uangrumahSchemaReady = undefined;
      throw error;
    });
  }
  return globalForDatabase.__uangrumahSchemaReady;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  values: unknown[] = [],
) {
  await ensureSchema();
  return getPool().query<T>(text, values);
}

export async function withTransaction<T>(
  work: (client: PoolClient) => Promise<T>,
): Promise<T> {
  await ensureSchema();
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

export function nowIso() {
  return new Date().toISOString();
}

export function createId() {
  return crypto.randomUUID();
}