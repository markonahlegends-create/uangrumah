"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  initialState,
  type FinanceState,
  type Transaction,
  type TransactionType,
  type Wallet,
} from "@/lib/finance";

type Collection =
  | "transactions"
  | "wallets"
  | "budgets"
  | "bills"
  | "goals"
  | "debts";

type AuthUser = {
  id: string;
  email: string;
  name: string;
  householdId: string;
  householdName: string;
  role: "owner" | "admin" | "member" | "viewer";
};

type AuthStatus = "loading" | "setup" | "anonymous" | "ready";
type SyncStatus = "idle" | "syncing" | "offline";

type OutboxMutation = {
  mutationId: string;
  collection: Collection;
  entityId: string;
  operation: "put" | "delete";
  baseVersion: number;
  data?: Record<string, unknown>;
};

type SyncMeta = {
  user: AuthUser | null;
  lastUserId: string | null;
  cursor: number;
  outbox: OutboxMutation[];
  versions: Record<string, number>;
  lastSyncAt: string | null;
};

type ServerEntity = {
  collection: Collection;
  id: string;
  data: Record<string, unknown> | null;
  version: number;
  deletedAt: string | null;
  seq: number;
};

type MutationResult = {
  mutationId: string;
  status: "applied" | "conflict" | "error";
  version?: number;
  entity?: ServerEntity;
  message?: string;
};

type NewTransaction = {
  type: TransactionType;
  amount: number;
  category: string;
  wallet: string;
  toWallet?: string;
  note: string;
  date: string;
};

type FinanceContextValue = {
  state: FinanceState;
  user: AuthUser | null;
  authStatus: AuthStatus;
  syncStatus: SyncStatus;
  serverReachable: boolean;
  pendingCount: number;
  lastSyncAt: string | null;
  addTransaction: (transaction: NewTransaction) => void;
  payBill: (billId: string) => void;
  updateBudgetLimit: (budgetId: string, limit: number) => void;
  resetDemo: () => void;
  exportData: (format: "json" | "csv") => void;
  notify: (message: string) => void;
  login: (email: string, password: string) => Promise<string | null>;
  register: (input: {
    name: string;
    email: string;
    password: string;
    inviteCode?: string;
    householdName?: string;
  }) => Promise<string | null>;
  setupHousehold: (input: {
    householdName: string;
    name: string;
    email: string;
    password: string;
  }) => Promise<string | null>;
  logout: () => Promise<void>;
  syncNow: () => void;
};

const STATE_KEY = "uangrumah-state-v2";
const META_KEY = "uangrumah-sync-v1";
const FinanceContext = createContext<FinanceContextValue | null>(null);

const emptyState = (): FinanceState => ({
  transactions: [],
  wallets: [],
  budgets: [],
  bills: [],
  goals: [],
  debts: [],
});

const defaultMeta = (): SyncMeta => ({
  user: null,
  lastUserId: null,
  cursor: 0,
  outbox: [],
  versions: {},
  lastSyncAt: null,
});

let currentState: FinanceState = initialState;
let initialized = false;
const listeners = new Set<() => void>();

class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      ...(init?.body ? { "content-type": "application/json" } : {}),
      ...init?.headers,
    },
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(
      response.status,
      typeof data?.error === "string" ? data.error : "Permintaan ke server gagal.",
    );
  }
  return data as T;
}

function readMeta(): SyncMeta {
  if (typeof window === "undefined") return defaultMeta();
  try {
    const saved = window.localStorage.getItem(META_KEY);
    if (!saved) return defaultMeta();
    const parsed = JSON.parse(saved) as Partial<SyncMeta>;
    return {
      user: parsed.user ?? null,
      lastUserId: parsed.lastUserId ?? null,
      cursor: Number(parsed.cursor) || 0,
      outbox: Array.isArray(parsed.outbox) ? parsed.outbox : [],
      versions: parsed.versions ?? {},
      lastSyncAt: parsed.lastSyncAt ?? null,
    };
  } catch {
    return defaultMeta();
  }
}

function writeMeta(meta: SyncMeta) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(META_KEY, JSON.stringify(meta));
}

function readStorage(): FinanceState {
  if (typeof window === "undefined") return initialState;
  try {
    const saved =
      window.localStorage.getItem(STATE_KEY) ??
      window.localStorage.getItem("uangrumah-prototype-v1");
    if (!saved) return initialState;
    const parsed = JSON.parse(saved) as FinanceState;
    if (!Array.isArray(parsed.transactions) || !Array.isArray(parsed.wallets)) {
      return initialState;
    }
    return parsed;
  } catch {
    return initialState;
  }
}

function entityKey(collection: Collection, id: string) {
  return `${collection}:${id}`;
}

function normalizeEntity(collection: Collection, data: Record<string, unknown>) {
  if (collection === "wallets") {
    const openingBalance = Number(data.openingBalance ?? data.balance ?? 0);
    const wallet: Wallet = {
      id: String(data.id),
      name: String(data.name ?? "Dompet"),
      kind: String(data.kind ?? ""),
      balance: openingBalance,
      openingBalance,
      tone: (data.tone as Wallet["tone"]) ?? "green",
    };
    return wallet;
  }
  return data;
}

function deriveBalances(state: FinanceState): FinanceState {
  const balances = new Map<string, number>();
  for (const wallet of state.wallets) {
    balances.set(wallet.name, wallet.openingBalance ?? 0);
  }
  for (const transaction of state.transactions) {
    if (transaction.type === "expense") {
      balances.set(
        transaction.wallet,
        (balances.get(transaction.wallet) ?? 0) - transaction.amount,
      );
    }
    if (transaction.type === "income") {
      balances.set(
        transaction.wallet,
        (balances.get(transaction.wallet) ?? 0) + transaction.amount,
      );
    }
    if (transaction.type === "transfer") {
      balances.set(
        transaction.wallet,
        (balances.get(transaction.wallet) ?? 0) - transaction.amount,
      );
      if (transaction.toWallet) {
        balances.set(
          transaction.toWallet,
          (balances.get(transaction.toWallet) ?? 0) + transaction.amount,
        );
      }
    }
  }
  return {
    ...state,
    wallets: state.wallets.map((wallet) => ({
      ...wallet,
      balance: balances.get(wallet.name) ?? wallet.balance,
    })),
  };
}

function applyWalletMovement(
  state: FinanceState,
  transaction: Pick<Transaction, "type" | "amount" | "wallet" | "toWallet">,
  reverse = false,
) {
  const direction = reverse ? -1 : 1;

  return state.wallets.map((wallet) => {
    if (transaction.type === "expense" && wallet.name === transaction.wallet) {
      return { ...wallet, balance: wallet.balance - transaction.amount * direction };
    }
    if (transaction.type === "income" && wallet.name === transaction.wallet) {
      return { ...wallet, balance: wallet.balance + transaction.amount * direction };
    }
    if (transaction.type === "transfer") {
      if (wallet.name === transaction.wallet) {
        return { ...wallet, balance: wallet.balance - transaction.amount * direction };
      }
      if (wallet.name === transaction.toWallet) {
        return { ...wallet, balance: wallet.balance + transaction.amount * direction };
      }
    }
    return wallet;
  });
}

function upsertEntity(
  state: FinanceState,
  collection: Collection,
  data: Record<string, unknown>,
): FinanceState {
  const normalized = normalizeEntity(collection, data);
  const list = state[collection] as Array<{ id: string }>;
  const exists = list.some((item) => item.id === normalized.id);
  return {
    ...state,
    [collection]: exists
      ? list.map((item) => (item.id === normalized.id ? normalized : item))
      : [normalized, ...list],
  } as FinanceState;
}

function removeEntity(
  state: FinanceState,
  collection: Collection,
  id: string,
): FinanceState {
  const list = state[collection] as Array<{ id: string }>;
  return {
    ...state,
    [collection]: list.filter((item) => item.id !== id),
  } as FinanceState;
}

function applyRemoteEntity(state: FinanceState, entity: ServerEntity): FinanceState {
  if (entity.deletedAt || !entity.data) {
    return removeEntity(state, entity.collection, entity.id);
  }
  return upsertEntity(state, entity.collection, entity.data);
}

function getSnapshot() {
  if (!initialized && typeof window !== "undefined") {
    currentState = readStorage();
    initialized = true;
  }
  return currentState;
}

function getServerSnapshot() {
  return initialState;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function commit(nextState: FinanceState) {
  const connected = Boolean(readMeta().user);
  currentState = connected ? deriveBalances(nextState) : nextState;
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STATE_KEY, JSON.stringify(currentState));
  }
  listeners.forEach((listener) => listener());
}

function mutationKey(mutation: OutboxMutation) {
  return entityKey(mutation.collection, mutation.entityId);
}

export function FinanceProvider({ children }: { children: ReactNode }) {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [notice, setNotice] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatus>("loading");
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");
  const [serverReachable, setServerReachable] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const [lastSyncAt, setLastSyncAt] = useState<string | null>(null);
  const syncInFlight = useRef(false);
  const syncQueued = useRef(false);
  const syncTimer = useRef<number | null>(null);
  const synchronizeRef = useRef<() => void>(() => {});

  const notify = useCallback((message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(null), 3600);
  }, []);

  const refreshSetupStatus = useCallback(async () => {
    try {
      const status = await api<{ setupComplete: boolean }>("/api/setup/status");
      setServerReachable(true);
      setAuthStatus(status.setupComplete ? "anonymous" : "setup");
    } catch {
      setServerReachable(false);
      setAuthStatus("anonymous");
    }
  }, []);

  const handleSessionExpired = useCallback(() => {
    const meta = readMeta();
    writeMeta({ ...meta, user: null });
    setUser(null);
    setSyncStatus("idle");
    setAuthStatus("anonymous");
    void refreshSetupStatus();
  }, [refreshSetupStatus]);

  const synchronize = useCallback(async () => {
    const initialMeta = readMeta();
    if (!initialMeta.user) return;
    if (syncInFlight.current) {
      syncQueued.current = true;
      return;
    }

    syncInFlight.current = true;
    setSyncStatus("syncing");

    try {
      while (true) {
        const meta = readMeta();
        const batch = meta.outbox.slice(0, 50);
        if (batch.length === 0) break;

        const response = await api<{ results: MutationResult[] }>(
          "/api/sync/push",
          {
            method: "POST",
            body: JSON.stringify({
              mutations: batch.map((mutation) => ({
                id: mutation.mutationId,
                collection: mutation.collection,
                entityId: mutation.entityId,
                operation: mutation.operation,
                baseVersion: mutation.baseVersion,
                data: mutation.data,
              })),
            }),
          },
        );

        const after = readMeta();
        const processed = new Set(batch.map((mutation) => mutation.mutationId));
        after.outbox = after.outbox.filter(
          (mutation) => !processed.has(mutation.mutationId),
        );

        for (const result of response.results) {
          const mutation = batch.find(
            (item) => item.mutationId === result.mutationId,
          );
          if (!mutation) continue;
          const key = mutationKey(mutation);

          if (result.status === "applied") {
            after.versions[key] = Math.max(
              after.versions[key] ?? 0,
              result.version ?? 0,
            );
            const stillPending = after.outbox.some(
              (item) => mutationKey(item) === key,
            );
            if (!stillPending && result.entity) {
              currentState = applyRemoteEntity(currentState, result.entity);
            }
          } else if (result.status === "conflict") {
            after.outbox = after.outbox.filter(
              (item) => mutationKey(item) !== key,
            );
            if (result.entity) {
              currentState = applyRemoteEntity(currentState, result.entity);
              after.versions[key] = result.entity.version;
            } else {
              currentState = removeEntity(
                currentState,
                mutation.collection,
                mutation.entityId,
              );
              delete after.versions[key];
            }
            notify(
              "Data di server lebih baru. Perubahan lokal pada item yang sama telah disesuaikan.",
            );
          } else {
            after.outbox = after.outbox.filter(
              (item) => mutationKey(item) !== key,
            );
            notify(result.message ?? "Sebagian perubahan ditolak oleh server.");
          }
        }

        writeMeta(after);
        commit(currentState);
        setPendingCount(after.outbox.length);
      }

      while (true) {
        const meta = readMeta();
        const page = await api<{
          entities: ServerEntity[];
          nextCursor: number;
          hasMore: boolean;
        }>(`/api/sync/pull?cursor=${meta.cursor}&limit=500`);

        const after = readMeta();
        const pendingKeys = new Set(after.outbox.map(mutationKey));
        let nextState = currentState;

        for (const entity of page.entities) {
          const key = entityKey(entity.collection, entity.id);
          if (pendingKeys.has(key)) continue;
          nextState = applyRemoteEntity(nextState, entity);
          after.versions[key] = entity.version;
        }

        after.cursor = page.nextCursor;
        after.lastSyncAt = new Date().toISOString();
        writeMeta(after);
        commit(nextState);
        setLastSyncAt(after.lastSyncAt);

        if (!page.hasMore) break;
      }

      setServerReachable(true);
      setSyncStatus("idle");
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        handleSessionExpired();
        return;
      }
      setServerReachable(false);
      setSyncStatus("offline");
    } finally {
      syncInFlight.current = false;
      setPendingCount(readMeta().outbox.length);
      if (syncQueued.current) {
        syncQueued.current = false;
        synchronizeRef.current();
      }
    }
  }, [handleSessionExpired, notify]);

  useEffect(() => {
    synchronizeRef.current = () => {
      void synchronize();
    };
  }, [synchronize]);

  const scheduleSync = useCallback(() => {
    if (syncTimer.current) window.clearTimeout(syncTimer.current);
    syncTimer.current = window.setTimeout(() => {
      syncTimer.current = null;
      synchronizeRef.current();
    }, 600);
  }, []);

  useEffect(
    () => () => {
      if (syncTimer.current) window.clearTimeout(syncTimer.current);
    },
    [],
  );

  const enqueue = useCallback(
    (
      mutation: Omit<OutboxMutation, "mutationId" | "baseVersion"> & {
        baseVersion?: number;
      },
    ) => {
      const meta = readMeta();
      const key = entityKey(mutation.collection, mutation.entityId);
      const baseVersion = mutation.baseVersion ?? meta.versions[key] ?? 0;
      const full: OutboxMutation = {
        ...mutation,
        mutationId: crypto.randomUUID(),
        baseVersion,
      };
      meta.outbox.push(full);
      meta.versions[key] = baseVersion + 1;
      writeMeta(meta);
      setPendingCount(meta.outbox.length);
    },
    [],
  );

  const establishSession = useCallback(
    (nextUser: AuthUser, preserveLocal: boolean) => {
      const meta = readMeta();
      const sameUser =
        meta.user?.id === nextUser.id || meta.lastUserId === nextUser.id;
      const nextMeta: SyncMeta =
        preserveLocal && sameUser
          ? { ...meta, user: nextUser, lastUserId: nextUser.id }
          : {
              user: nextUser,
              lastUserId: nextUser.id,
              cursor: 0,
              outbox: [],
              versions: {},
              lastSyncAt: null,
            };
      writeMeta(nextMeta);
      if (!preserveLocal || !sameUser) commit(emptyState());
      setUser(nextUser);
      setAuthStatus("ready");
      setPendingCount(nextMeta.outbox.length);
      setLastSyncAt(nextMeta.lastSyncAt);
      synchronizeRef.current();
    },
    [],
  );

  const login = useCallback(
    async (email: string, password: string) => {
      try {
        const result = await api<{ user: AuthUser }>("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
        establishSession(result.user, true);
        return null;
      } catch (error) {
        if (error instanceof ApiError) return error.message;
        return "Server rumah tidak terjangkau. Pastikan perangkat berada di jaringan yang sama.";
      }
    },
    [establishSession],
  );

  const register = useCallback(
    async (input: {
      name: string;
      email: string;
      password: string;
      inviteCode?: string;
      householdName?: string;
    }) => {
      try {
        const result = await api<{ user: AuthUser }>("/api/auth/register", {
          method: "POST",
          body: JSON.stringify(input),
        });
        establishSession(result.user, false);
        return null;
      } catch (error) {
        if (error instanceof ApiError) return error.message;
        return "Server rumah tidak terjangkau. Pastikan perangkat berada di jaringan yang sama.";
      }
    },
    [establishSession],
  );

  const setupHousehold = useCallback(
    async (input: {
      householdName: string;
      name: string;
      email: string;
      password: string;
    }) => {
      try {
        const result = await api<{ user: AuthUser }>("/api/setup", {
          method: "POST",
          body: JSON.stringify(input),
        });
        establishSession(result.user, false);
        return null;
      } catch (error) {
        if (error instanceof ApiError) return error.message;
        return "Server rumah tidak terjangkau. Pastikan komputer server menyala dan perangkat berada di Wi-Fi yang sama.";
      }
    },
    [establishSession],
  );

  const logout = useCallback(async () => {
    try {
      await api("/api/auth/logout", { method: "POST" });
    } catch {
      // Local logout still proceeds when the server is unreachable.
    }
    writeMeta(defaultMeta());
    commit(emptyState());
    setUser(null);
    setPendingCount(0);
    setLastSyncAt(null);
    setAuthStatus("anonymous");
    void refreshSetupStatus();
  }, [refreshSetupStatus]);

  useEffect(() => {
    let active = true;

    const initialize = async () => {
      const meta = readMeta();
      await Promise.resolve();
      if (!active) return;

      if (!meta.user) {
        await refreshSetupStatus();
        return;
      }

      setUser(meta.user);
      setAuthStatus("ready");
      setPendingCount(meta.outbox.length);
      setLastSyncAt(meta.lastSyncAt);

      try {
        const result = await api<{ user: AuthUser }>("/api/auth/me");
        if (!active) return;
        const latest = readMeta();
        writeMeta({ ...latest, user: result.user });
        setUser(result.user);
        synchronizeRef.current();
      } catch (error) {
        if (!active) return;
        if (error instanceof ApiError && error.status === 401) {
          handleSessionExpired();
        } else {
          setServerReachable(false);
          setSyncStatus("offline");
        }
      }
    };

    void initialize();
    return () => {
      active = false;
    };
  }, [handleSessionExpired, refreshSetupStatus]);

  useEffect(() => {
    if (authStatus !== "ready") return;

    const interval = window.setInterval(() => synchronizeRef.current(), 20000);
    const onOnline = () => synchronizeRef.current();
    const onVisible = () => {
      if (document.visibilityState === "visible") synchronizeRef.current();
    };

    window.addEventListener("online", onOnline);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("online", onOnline);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [authStatus]);

  useEffect(() => {
    const syncFromAnotherTab = (event: StorageEvent) => {
      if (event.key === STATE_KEY || event.key === META_KEY) {
        currentState = readStorage();
        listeners.forEach((listener) => listener());
        setPendingCount(readMeta().outbox.length);
      }
    };

    window.addEventListener("storage", syncFromAnotherTab);
    return () => window.removeEventListener("storage", syncFromAnotherTab);
  }, []);

  const addTransaction = useCallback(
    (input: NewTransaction) => {
      const connected = Boolean(readMeta().user);
      const transaction: Transaction = {
        ...input,
        id: connected ? crypto.randomUUID() : `trx-${crypto.randomUUID()}`,
        member: user?.name ?? "Anda",
        date: new Date(`${input.date}T12:00:00+07:00`).toISOString(),
      };

      const nextState: FinanceState = {
        ...currentState,
        transactions: [transaction, ...currentState.transactions],
        wallets: connected
          ? currentState.wallets
          : applyWalletMovement(currentState, transaction),
      };
      commit(nextState);

      if (connected) {
        enqueue({
          collection: "transactions",
          entityId: transaction.id,
          operation: "put",
          data: transaction as unknown as Record<string, unknown>,
        });
        scheduleSync();
      }

      notify(
        connected
          ? "Transaksi disimpan dan akan disinkronkan ke server rumah"
          : "Transaksi berhasil disimpan di perangkat ini",
      );
    },
    [enqueue, notify, scheduleSync, user],
  );

  const payBill = useCallback(
    (billId: string) => {
      const bill = currentState.bills.find((item) => item.id === billId);
      if (!bill || bill.paid) return;

      const connected = Boolean(readMeta().user);
      const walletName =
        currentState.wallets.find((wallet) => wallet.name === "BCA")?.name ??
        currentState.wallets[0]?.name ??
        "Tunai";
      const transaction: Transaction = {
        id: connected ? crypto.randomUUID() : `trx-${crypto.randomUUID()}`,
        type: "expense",
        amount: bill.amount,
        category: bill.category,
        wallet: walletName,
        note: `Bayar ${bill.name}`,
        date: new Date().toISOString(),
        member: user?.name ?? "Anda",
      };
      const updatedBill = { ...bill, paid: true };
      const nextState: FinanceState = {
        ...currentState,
        transactions: [transaction, ...currentState.transactions],
        wallets: connected
          ? currentState.wallets
          : applyWalletMovement(currentState, transaction),
        bills: currentState.bills.map((item) =>
          item.id === billId ? updatedBill : item,
        ),
      };
      commit(nextState);

      if (connected) {
        enqueue({
          collection: "transactions",
          entityId: transaction.id,
          operation: "put",
          data: transaction as unknown as Record<string, unknown>,
        });
        enqueue({
          collection: "bills",
          entityId: billId,
          operation: "put",
          data: updatedBill as unknown as Record<string, unknown>,
        });
        scheduleSync();
      }

      notify(`${bill.name} ditandai lunas dan transaksinya tercatat`);
    },
    [enqueue, notify, scheduleSync, user],
  );

  const updateBudgetLimit = useCallback(
    (budgetId: string, limit: number) => {
      const budget = currentState.budgets.find((item) => item.id === budgetId);
      if (!budget) return;
      const updatedBudget = { ...budget, limit };
      const nextState = {
        ...currentState,
        budgets: currentState.budgets.map((item) =>
          item.id === budgetId ? updatedBudget : item,
        ),
      };
      commit(nextState);

      if (readMeta().user) {
        enqueue({
          collection: "budgets",
          entityId: budgetId,
          operation: "put",
          data: updatedBudget as unknown as Record<string, unknown>,
        });
        scheduleSync();
      }

      notify("Limit anggaran berhasil diperbarui");
    },
    [enqueue, notify, scheduleSync],
  );

  const resetDemo = useCallback(() => {
    if (readMeta().user) {
      const meta = readMeta();
      writeMeta({
        ...meta,
        cursor: 0,
        outbox: [],
        versions: {},
        lastSyncAt: null,
      });
      commit(emptyState());
      setPendingCount(0);
      notify("Memuat ulang seluruh data dari server rumah…");
      synchronizeRef.current();
      return;
    }
    commit(initialState);
    notify("Data demo berhasil dikembalikan");
  }, [notify]);

  const exportData = useCallback(
    (format: "json" | "csv") => {
      const date = new Date().toISOString().slice(0, 10);
      let content: string;
      let mimeType: string;
      let extension: string;

      if (format === "json") {
        content = JSON.stringify(currentState, null, 2);
        mimeType = "application/json";
        extension = "json";
      } else {
        const rows = [
          ["Tanggal", "Jenis", "Kategori", "Dompet", "Dompet tujuan", "Catatan", "Nominal", "Anggota"],
          ...currentState.transactions.map((transaction) => [
            transaction.date,
            transaction.type,
            transaction.category,
            transaction.wallet,
            transaction.toWallet ?? "",
            transaction.note,
            String(transaction.amount),
            transaction.member,
          ]),
        ];
        content = rows
          .map((row) =>
            row
              .map((cell) => `"${String(cell).replaceAll('"', '""')}"`)
              .join(","),
          )
          .join("\n");
        mimeType = "text/csv;charset=utf-8";
        extension = "csv";
      }

      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `uangrumah-${date}.${extension}`;
      anchor.click();
      URL.revokeObjectURL(url);
      notify(`Ekspor ${extension.toUpperCase()} berhasil dibuat`);
    },
    [notify],
  );

  const value = useMemo(
    () => ({
      state,
      user,
      authStatus,
      syncStatus,
      serverReachable,
      pendingCount,
      lastSyncAt,
      addTransaction,
      payBill,
      updateBudgetLimit,
      resetDemo,
      exportData,
      notify,
      login,
      register,
      setupHousehold,
      logout,
      syncNow: () => synchronizeRef.current(),
    }),
    [
      state,
      user,
      authStatus,
      syncStatus,
      serverReachable,
      pendingCount,
      lastSyncAt,
      addTransaction,
      payBill,
      updateBudgetLimit,
      resetDemo,
      exportData,
      notify,
      login,
      register,
      setupHousehold,
      logout,
    ],
  );

  return (
    <FinanceContext.Provider value={value}>
      {children}
      {notice ? (
        <div
          role="status"
          className="fixed left-1/2 top-5 z-[120] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center gap-3 rounded-2xl border border-emerald-200 bg-white px-4 py-3 text-sm font-medium text-emerald-950 shadow-xl shadow-emerald-950/10"
        >
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700">
            ✓
          </span>
          {notice}
        </div>
      ) : null}
    </FinanceContext.Provider>
  );
}

export function useFinance() {
  const context = useContext(FinanceContext);
  if (!context) throw new Error("useFinance harus digunakan di dalam FinanceProvider");
  return context;
}