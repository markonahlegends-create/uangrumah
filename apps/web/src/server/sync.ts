import "server-only";

import type { PoolClient } from "pg";
import type { CurrentUser } from "./auth";
import { createId, nowIso, query, withTransaction } from "./db";

export const syncCollections = [
  "transactions",
  "wallets",
  "budgets",
  "bills",
  "goals",
  "debts",
] as const;

export type SyncCollection = (typeof syncCollections)[number];

export type SyncEntity = {
  collection: SyncCollection;
  id: string;
  data: Record<string, unknown> | null;
  version: number;
  deletedAt: string | null;
  seq: number;
};

export type MutationInput = {
  id: string;
  collection: SyncCollection;
  entityId: string;
  operation: "put" | "delete";
  baseVersion: number | null;
  data?: Record<string, unknown>;
};

export type MutationResult = {
  mutationId: string;
  status: "applied" | "conflict" | "error";
  version?: number;
  entity?: SyncEntity;
  message?: string;
};

type EntityRow = {
  collection: SyncCollection;
  id: string;
  data: unknown;
  version: number;
  deleted_at: string | null;
  seq?: string | number;
};

const collectionSet = new Set<string>(syncCollections);

function defaultEntities() {
  return [
    {
      collection: "wallets" as const,
      data: { name: "BCA", kind: "Rekening utama", openingBalance: 0, tone: "blue" },
    },
    {
      collection: "wallets" as const,
      data: { name: "Tunai", kind: "Uang cash", openingBalance: 0, tone: "green" },
    },
    {
      collection: "wallets" as const,
      data: { name: "GoPay", kind: "E-wallet", openingBalance: 0, tone: "purple" },
    },
    {
      collection: "wallets" as const,
      data: { name: "OVO", kind: "E-wallet", openingBalance: 0, tone: "orange" },
    },
    {
      collection: "wallets" as const,
      data: { name: "Tabungan", kind: "Dana cadangan", openingBalance: 0, tone: "slate" },
    },
  ];
}

async function insertChange(
  client: PoolClient,
  householdId: string,
  collection: SyncCollection,
  entityId: string,
  version: number,
  deletedAt: string | null,
  timestamp: string,
) {
  const result = await client.query<{ seq: string }>(
    `INSERT INTO uangrumah.changes
      (household_id, collection, entity_id, version, deleted_at, changed_at)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING seq`,
    [householdId, collection, entityId, version, deletedAt, timestamp],
  );
  return Number(result.rows[0].seq);
}

async function upsertEntity(
  client: PoolClient,
  householdId: string,
  collection: SyncCollection,
  id: string,
  data: Record<string, unknown>,
  version: number,
  deletedAt: string | null,
  timestamp: string,
) {
  await client.query(
    `INSERT INTO uangrumah.entities
      (household_id, collection, id, data, version, deleted_at, updated_at)
     VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7)
     ON CONFLICT (household_id, collection, id) DO UPDATE SET
      data = excluded.data,
      version = excluded.version,
      deleted_at = excluded.deleted_at,
      updated_at = excluded.updated_at`,
    [
      householdId,
      collection,
      id,
      JSON.stringify(data),
      version,
      deletedAt,
      timestamp,
    ],
  );

  return insertChange(
    client,
    householdId,
    collection,
    id,
    version,
    deletedAt,
    timestamp,
  );
}

export async function seedHousehold(
  client: PoolClient,
  householdId: string,
) {
  for (const entity of defaultEntities()) {
    const id = createId();
    const data = { ...entity.data, id };
    await upsertEntity(
      client,
      householdId,
      entity.collection,
      id,
      data,
      1,
      null,
      nowIso(),
    );
  }
}

function validateEntity(
  collection: SyncCollection,
  entityId: string,
  data: Record<string, unknown> | undefined,
) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return "Data entitas tidak valid.";
  }
  if (data.id !== entityId) {
    return "ID entitas tidak cocok dengan mutation.";
  }
  if (JSON.stringify(data).length > 32_000) {
    return "Ukuran data entitas terlalu besar.";
  }

  if (collection === "transactions") {
    if (
      !["expense", "income", "transfer", "debt_payment"].includes(String(data.type))
    ) {
      return "Jenis transaksi tidak valid.";
    }
    if (!Number.isInteger(data.amount) || Number(data.amount) <= 0) {
      return "Nominal transaksi harus berupa bilangan bulat positif.";
    }
    if (typeof data.wallet !== "string" || !data.wallet) {
      return "Dompet transaksi wajib diisi.";
    }
    if (data.type === "transfer") {
      if (typeof data.toWallet !== "string" || !data.toWallet) {
        return "Dompet tujuan transfer wajib diisi.";
      }
      if (data.wallet === data.toWallet) {
        return "Dompet asal dan tujuan tidak boleh sama.";
      }
    }
    if (typeof data.date !== "string" || Number.isNaN(Date.parse(data.date))) {
      return "Tanggal transaksi tidak valid.";
    }
  }

  if (collection === "wallets") {
    if (typeof data.name !== "string" || !data.name.trim()) {
      return "Nama dompet wajib diisi.";
    }
    if (!Number.isInteger(data.openingBalance)) {
      return "Saldo awal dompet harus berupa bilangan bulat.";
    }
  }

  if (collection === "budgets") {
    if (typeof data.category !== "string" || !data.category) {
      return "Kategori anggaran wajib diisi.";
    }
    if (!Number.isInteger(data.limit) || Number(data.limit) < 0) {
      return "Limit anggaran tidak valid.";
    }
  }

  if (collection === "bills") {
    if (!Number.isInteger(data.amount) || Number(data.amount) <= 0) {
      return "Nominal tagihan tidak valid.";
    }
  }

  if (collection === "goals" && !Number.isInteger(data.target)) {
    return "Nilai target tabungan tidak valid.";
  }

  if (collection === "debts") {
    if (!Number.isInteger(data.total) || Number(data.total) <= 0) {
      return "Nilai utang/piutang tidak valid.";
    }
    if (!Number.isInteger(data.paid) || Number(data.paid) < 0) {
      return "Nilai pembayaran utang tidak valid.";
    }
    if (
      data.installmentAmount !== undefined &&
      (!Number.isInteger(data.installmentAmount) || Number(data.installmentAmount) <= 0)
    ) {
      return "Nominal cicilan tidak valid.";
    }
    if (
      data.tenorMonths !== undefined &&
      (!Number.isInteger(data.tenorMonths) || Number(data.tenorMonths) <= 0)
    ) {
      return "Tenor cicilan tidak valid.";
    }
    if (
      data.loanType !== undefined &&
      !["cash", "goods", "ewallet", "personal", "other"].includes(
        String(data.loanType),
      )
    ) {
      return "Jenis pinjaman tidak valid.";
    }
  }

  return null;
}

function serializeEntity(row: EntityRow): SyncEntity {
  return {
    collection: row.collection,
    id: row.id,
    data:
      row.deleted_at || row.data === null
        ? null
        : typeof row.data === "string"
          ? (JSON.parse(row.data) as Record<string, unknown>)
          : (row.data as Record<string, unknown>),
    version: Number(row.version),
    deletedAt: row.deleted_at,
    seq: Number(row.seq ?? 0),
  };
}

export async function pullChanges(
  householdId: string,
  cursor: number,
  limit = 500,
) {
  const safeCursor = Number.isFinite(cursor) && cursor > 0 ? cursor : 0;
  const safeLimit = Math.min(Math.max(limit, 1), 1000);
  const result = await query<EntityRow & { seq: string }>(
    `SELECT
      changes.seq,
      changes.collection,
      changes.entity_id AS id,
      entities.data,
      entities.version,
      entities.deleted_at
    FROM uangrumah.changes AS changes
    JOIN uangrumah.entities AS entities
      ON entities.household_id = changes.household_id
      AND entities.collection = changes.collection
      AND entities.id = changes.entity_id
    WHERE changes.household_id = $1 AND changes.seq > $2
    ORDER BY changes.seq ASC
    LIMIT $3`,
    [householdId, safeCursor, safeLimit + 1],
  );

  const rows = result.rows;
  const hasMore = rows.length > safeLimit;
  const page = hasMore ? rows.slice(0, safeLimit) : rows;
  const nextCursor = page.length
    ? Number(page[page.length - 1].seq)
    : safeCursor;

  return {
    entities: page.map(serializeEntity),
    nextCursor,
    hasMore,
  };
}

async function storeMutationResult(
  client: PoolClient,
  mutationId: string,
  result: MutationResult,
) {
  await client.query(
    "UPDATE uangrumah.mutations SET result = $2::jsonb WHERE id = $1",
    [mutationId, JSON.stringify(result)],
  );
  return result;
}

async function applyMutation(
  client: PoolClient,
  user: CurrentUser,
  mutation: MutationInput,
): Promise<MutationResult> {
  const timestamp = nowIso();

  if (!mutation.id || mutation.id.length > 128) {
    return {
      mutationId: mutation.id || "unknown",
      status: "error",
      message: "ID mutation tidak valid.",
    };
  }

  const claim = await client.query(
    `INSERT INTO uangrumah.mutations
      (id, household_id, user_id, result, created_at)
     VALUES ($1, $2, $3, '{}'::jsonb, $4)
     ON CONFLICT (id) DO NOTHING
     RETURNING id`,
    [mutation.id, user.householdId, user.id, timestamp],
  );

  if (claim.rowCount === 0) {
    const existingResult = await client.query<{
      household_id: string;
      result: MutationResult;
    }>(
      "SELECT household_id, result FROM uangrumah.mutations WHERE id = $1",
      [mutation.id],
    );
    const existing = existingResult.rows[0];
    if (!existing) {
      return {
        mutationId: mutation.id,
        status: "error",
        message: "Mutation sedang diproses. Coba lagi.",
      };
    }
    if (existing.household_id !== user.householdId) {
      return {
        mutationId: mutation.id,
        status: "error",
        message: "Mutation sudah digunakan oleh rumah tangga lain.",
      };
    }
    return existing.result;
  }

  if (!collectionSet.has(mutation.collection)) {
    return storeMutationResult(client, mutation.id, {
      mutationId: mutation.id,
      status: "error",
      message: "Koleksi tidak dikenal.",
    });
  }
  if (!mutation.entityId || mutation.entityId.length > 128) {
    return storeMutationResult(client, mutation.id, {
      mutationId: mutation.id,
      status: "error",
      message: "ID entitas tidak valid.",
    });
  }

  await client.query("SELECT pg_advisory_xact_lock(hashtext($1)::bigint)", [
    `${user.householdId}:${mutation.collection}:${mutation.entityId}`,
  ]);

  const currentResult = await client.query<EntityRow>(
    `SELECT collection, id, data, version, deleted_at
     FROM uangrumah.entities
     WHERE household_id = $1 AND collection = $2 AND id = $3`,
    [user.householdId, mutation.collection, mutation.entityId],
  );
  const current = currentResult.rows[0];

  const baseVersion = mutation.baseVersion ?? 0;
  const versionMatches = current
    ? baseVersion === Number(current.version)
    : baseVersion === 0;

  if (!versionMatches) {
    const conflict: MutationResult = {
      mutationId: mutation.id,
      status: "conflict",
      message: "Data telah berubah di perangkat lain.",
      version: current ? Number(current.version) : undefined,
      entity: current ? serializeEntity({ ...current, seq: 0 }) : undefined,
    };
    return storeMutationResult(client, mutation.id, conflict);
  }

  if (mutation.operation === "put") {
    const validationError = validateEntity(
      mutation.collection,
      mutation.entityId,
      mutation.data,
    );
    if (validationError) {
      return storeMutationResult(client, mutation.id, {
        mutationId: mutation.id,
        status: "error",
        message: validationError,
      });
    }
  }

  const nextVersion = current ? Number(current.version) + 1 : 1;
  const deletedAt = mutation.operation === "delete" ? timestamp : null;
  const data = mutation.operation === "delete" ? {} : mutation.data!;
  const seq = await upsertEntity(
    client,
    user.householdId,
    mutation.collection,
    mutation.entityId,
    data,
    nextVersion,
    deletedAt,
    timestamp,
  );

  return storeMutationResult(client, mutation.id, {
    mutationId: mutation.id,
    status: "applied",
    version: nextVersion,
    entity: {
      collection: mutation.collection,
      id: mutation.entityId,
      data: deletedAt ? null : data,
      version: nextVersion,
      deletedAt,
      seq,
    },
  });
}

export async function pushMutations(
  user: CurrentUser,
  mutations: MutationInput[],
) {
  const results: MutationResult[] = [];
  for (const mutation of mutations) {
    try {
      const result = await withTransaction((client) =>
        applyMutation(client, user, mutation),
      );
      results.push(result);
    } catch (error) {
      results.push({
        mutationId: mutation.id || "unknown",
        status: "error",
        message:
          error instanceof Error
            ? `Gagal memproses mutation: ${error.message}`
            : "Gagal memproses mutation.",
      });
    }
  }
  return results;
}

export async function listHouseholdMembers(householdId: string) {
  const result = await query(
    `SELECT users.id, users.name, users.email, household_members.role,
      household_members.created_at AS "joinedAt"
     FROM uangrumah.household_members AS household_members
     JOIN uangrumah.users AS users
       ON users.id = household_members.user_id
     WHERE household_members.household_id = $1
     ORDER BY household_members.created_at`,
    [householdId],
  );
  return result.rows;
}