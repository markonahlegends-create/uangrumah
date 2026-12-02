import "server-only";

import type { CurrentUser } from "./auth";
import { createId, getDatabase, nowIso } from "./db";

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
  data: string;
  version: number;
  deleted_at: string | null;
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
    {
      collection: "budgets" as const,
      data: { category: "Belanja", limit: 3500000, icon: "🛒" },
    },
    {
      collection: "budgets" as const,
      data: { category: "Makan & minum", limit: 1200000, icon: "🍽️" },
    },
    {
      collection: "budgets" as const,
      data: { category: "Transport", limit: 900000, icon: "🛵" },
    },
    {
      collection: "budgets" as const,
      data: { category: "Tagihan", limit: 1800000, icon: "🧾" },
    },
    {
      collection: "budgets" as const,
      data: { category: "Hiburan", limit: 600000, icon: "🎬" },
    },
    {
      collection: "budgets" as const,
      data: { category: "Kesehatan", limit: 750000, icon: "💊" },
    },
  ];
}

function insertChange(
  householdId: string,
  collection: SyncCollection,
  entityId: string,
  version: number,
  deletedAt: string | null,
  timestamp: string,
) {
  return getDatabase()
    .prepare(
      `INSERT INTO changes
        (household_id, collection, entity_id, version, deleted_at, changed_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .run(householdId, collection, entityId, version, deletedAt, timestamp)
    .lastInsertRowid;
}

function upsertEntity(
  householdId: string,
  collection: SyncCollection,
  id: string,
  data: Record<string, unknown>,
  version: number,
  deletedAt: string | null,
  timestamp: string,
) {
  getDatabase()
    .prepare(
      `INSERT INTO entities
        (household_id, collection, id, data, version, deleted_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (household_id, collection, id) DO UPDATE SET
        data = excluded.data,
        version = excluded.version,
        deleted_at = excluded.deleted_at,
        updated_at = excluded.updated_at`,
    )
    .run(
      householdId,
      collection,
      id,
      JSON.stringify(data),
      version,
      deletedAt,
      timestamp,
    );

  return insertChange(
    householdId,
    collection,
    id,
    version,
    deletedAt,
    timestamp,
  );
}

export function seedHousehold(householdId: string) {
  const database = getDatabase();
  const seed = database.transaction(() => {
    for (const entity of defaultEntities()) {
      const id = createId();
      const data = { ...entity.data, id };
      upsertEntity(householdId, entity.collection, id, data, 1, null, nowIso());
    }
  });
  seed();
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
    if (!["expense", "income", "transfer"].includes(String(data.type))) {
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

  if (collection === "debts" && !Number.isInteger(data.total)) {
    return "Nilai utang/piutang tidak valid.";
  }

  return null;
}

function serializeEntity(
  row: EntityRow & { seq?: number | bigint },
): SyncEntity {
  return {
    collection: row.collection,
    id: row.id,
    data: row.deleted_at ? null : JSON.parse(row.data),
    version: row.version,
    deletedAt: row.deleted_at,
    seq: Number(row.seq ?? 0),
  };
}

export function pullChanges(
  householdId: string,
  cursor: number,
  limit = 500,
) {
  const safeCursor = Number.isFinite(cursor) && cursor > 0 ? cursor : 0;
  const safeLimit = Math.min(Math.max(limit, 1), 1000);
  const rows = getDatabase()
    .prepare(
      `SELECT
        changes.seq,
        changes.collection,
        changes.entity_id AS id,
        entities.data,
        entities.version,
        entities.deleted_at
      FROM changes
      JOIN entities
        ON entities.household_id = changes.household_id
        AND entities.collection = changes.collection
        AND entities.id = changes.entity_id
      WHERE changes.household_id = ? AND changes.seq > ?
      ORDER BY changes.seq ASC
      LIMIT ?`,
    )
    .all(householdId, safeCursor, safeLimit + 1) as Array<
    EntityRow & { seq: number }
  >;

  const hasMore = rows.length > safeLimit;
  const page = hasMore ? rows.slice(0, safeLimit) : rows;
  const nextCursor = page.length ? Number(page[page.length - 1].seq) : safeCursor;

  return {
    entities: page.map(serializeEntity),
    nextCursor,
    hasMore,
  };
}

function applyMutation(
  user: CurrentUser,
  mutation: MutationInput,
): MutationResult {
  const database = getDatabase();
  const timestamp = nowIso();

  if (!mutation.id || mutation.id.length > 128) {
    return {
      mutationId: mutation.id || "unknown",
      status: "error",
      message: "ID mutation tidak valid.",
    };
  }

  const existingMutation = database
    .prepare("SELECT household_id, result FROM mutations WHERE id = ?")
    .get(mutation.id) as
    | { household_id: string; result: string }
    | undefined;

  if (existingMutation) {
    if (existingMutation.household_id !== user.householdId) {
      return {
        mutationId: mutation.id,
        status: "error",
        message: "Mutation sudah digunakan oleh rumah tangga lain.",
      };
    }
    return JSON.parse(existingMutation.result) as MutationResult;
  }

  const storeResult = (result: MutationResult) => {
    database
      .prepare(
        `INSERT INTO mutations (id, household_id, user_id, result, created_at)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .run(
        mutation.id,
        user.householdId,
        user.id,
        JSON.stringify(result),
        timestamp,
      );
    return result;
  };

  if (!collectionSet.has(mutation.collection)) {
    return storeResult({
      mutationId: mutation.id,
      status: "error",
      message: "Koleksi tidak dikenal.",
    });
  }
  if (!mutation.entityId || mutation.entityId.length > 128) {
    return storeResult({
      mutationId: mutation.id,
      status: "error",
      message: "ID entitas tidak valid.",
    });
  }

  const current = database
    .prepare(
      `SELECT collection, id, data, version, deleted_at
       FROM entities
       WHERE household_id = ? AND collection = ? AND id = ?`,
    )
    .get(user.householdId, mutation.collection, mutation.entityId) as
    | EntityRow
    | undefined;

  const baseVersion = mutation.baseVersion ?? 0;
  const versionMatches = current
    ? baseVersion === current.version
    : baseVersion === 0;

  if (!versionMatches) {
    const conflict: MutationResult = {
      mutationId: mutation.id,
      status: "conflict",
      message: "Data telah berubah di perangkat lain.",
      version: current?.version,
      entity: current
        ? serializeEntity({ ...current, seq: 0 })
        : undefined,
    };
    return storeResult(conflict);
  }

  if (mutation.operation === "put") {
    const validationError = validateEntity(
      mutation.collection,
      mutation.entityId,
      mutation.data,
    );
    if (validationError) {
      return storeResult({
        mutationId: mutation.id,
        status: "error",
        message: validationError,
      });
    }
  }

  const nextVersion = current ? current.version + 1 : 1;
  const deletedAt = mutation.operation === "delete" ? timestamp : null;
  const data = mutation.operation === "delete" ? {} : mutation.data!;
  const seq = upsertEntity(
    user.householdId,
    mutation.collection,
    mutation.entityId,
    data,
    nextVersion,
    deletedAt,
    timestamp,
  );

  return storeResult({
    mutationId: mutation.id,
    status: "applied",
    version: nextVersion,
    entity: {
      collection: mutation.collection,
      id: mutation.entityId,
      data: deletedAt ? null : data,
      version: nextVersion,
      deletedAt,
      seq: Number(seq),
    },
  });
}

export function pushMutations(user: CurrentUser, mutations: MutationInput[]) {
  const database = getDatabase();
  return mutations.map((mutation) => {
    try {
      const apply = database.transaction(() => applyMutation(user, mutation));
      return apply();
    } catch (error) {
      return {
        mutationId: mutation.id || "unknown",
        status: "error",
        message:
          error instanceof Error
            ? `Gagal memproses mutation: ${error.message}`
            : "Gagal memproses mutation.",
      } satisfies MutationResult;
    }
  });
}

export function listHouseholdMembers(householdId: string) {
  return getDatabase()
    .prepare(
      `SELECT users.id, users.name, users.email, household_members.role,
        household_members.created_at AS joinedAt
       FROM household_members
       JOIN users ON users.id = household_members.user_id
       WHERE household_members.household_id = ?
       ORDER BY household_members.created_at`,
    )
    .all(householdId);
}
