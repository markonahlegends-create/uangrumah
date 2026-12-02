// Pengujian API end-to-end terhadap server UangRumah.
const base = process.argv[2] ?? "http://127.0.0.1:3948";
let failures = 0;

function check(condition, label, detail) {
  if (condition) {
    console.log(`OK  ${label}`);
  } else {
    failures += 1;
    console.error(`FAIL ${label}`, detail ?? "");
  }
}

async function request(path, { method = "GET", body, cookie } = {}) {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body ? { "content-type": "application/json" } : {}),
      ...(cookie ? { cookie } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    redirect: "manual",
  });
  const text = await response.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  return { status: response.status, json, cookie: response.headers.get("set-cookie") };
}

const ownerEmail = `owner-${Date.now()}@example.com`;
const memberEmail = `member-${Date.now()}@example.com`;

const setup = await request("/api/setup", {
  method: "POST",
  body: {
    householdName: "Keluarga Uji",
    name: "Pemilik Uji",
    email: ownerEmail,
    password: "password-kuat-123",
  },
});
check(setup.status === 201, "setup pemilik", setup);
if (setup.status !== 201) {
  console.error(
    "Database pengujian harus kosong (belum ada rumah tangga). Hapus schema uangrumah lalu jalankan ulang.",
  );
  process.exit(1);
}
const ownerCookie = setup.cookie?.split(";")[0];
check(Boolean(ownerCookie), "cookie sesi pemilik");

const me = await request("/api/auth/me", { cookie: ownerCookie });
check(me.status === 200 && me.json.user.role === "owner", "profil pemilik", me);

const initialPull = await request("/api/sync/pull?cursor=0", { cookie: ownerCookie });
check(initialPull.status === 200, "pull awal", initialPull);
check(initialPull.json.entities.length === 5, "seed 5 dompet awal", initialPull.json.entities.length);
check(
  initialPull.json.entities.every((entity) => entity.version === 1),
  "versi seed = 1",
);

const invite = await request("/api/household/invite", {
  method: "POST",
  cookie: ownerCookie,
});
check(invite.status === 201 && invite.json.code, "buat undangan", invite);

const register = await request("/api/auth/register", {
  method: "POST",
  body: {
    name: "Anggota Uji",
    email: memberEmail,
    password: "password-kuat-456",
    inviteCode: invite.json.code,
  },
});
check(register.status === 201 && register.json.user.role === "member", "registrasi anggota", register);
const memberCookie = register.cookie?.split(";")[0];

const members = await request("/api/household/members", { cookie: ownerCookie });
check(
  members.status === 200 && members.json.members.length === 2,
  "daftar anggota",
  members,
);

const txId = crypto.randomUUID();
const mutationId = crypto.randomUUID();
const txData = {
  id: txId,
  type: "expense",
  amount: 25000,
  wallet: "BCA",
  category: "Makan & minum",
  date: new Date().toISOString(),
  note: "Makan siang",
};
const push1 = await request("/api/sync/push", {
  method: "POST",
  cookie: memberCookie,
  body: {
    mutations: [
      {
        id: mutationId,
        collection: "transactions",
        entityId: txId,
        operation: "put",
        baseVersion: 0,
        data: txData,
      },
    ],
  },
});
check(push1.status === 200, "push transaksi", push1);
check(push1.json.results[0].status === "applied", "transaksi applied", push1.json.results[0]);
check(push1.json.results[0].version === 1, "transaksi versi 1");

const pushRetry = await request("/api/sync/push", {
  method: "POST",
  cookie: memberCookie,
  body: {
    mutations: [
      {
        id: mutationId,
        collection: "transactions",
        entityId: txId,
        operation: "put",
        baseVersion: 0,
        data: txData,
      },
    ],
  },
});
check(
  pushRetry.json.results[0].status === push1.json.results[0].status &&
    pushRetry.json.results[0].version === push1.json.results[0].version &&
    pushRetry.json.results[0].entity.id === push1.json.results[0].entity.id &&
    pushRetry.json.results[0].entity.seq === push1.json.results[0].entity.seq,
  "mutation idempoten",
  {
    first: push1.json.results[0],
    retry: pushRetry.json.results[0],
  },
);

const conflict = await request("/api/sync/push", {
  method: "POST",
  cookie: memberCookie,
  body: {
    mutations: [
      {
        id: crypto.randomUUID(),
        collection: "transactions",
        entityId: txId,
        operation: "put",
        baseVersion: 0,
        data: { ...txData, amount: 99000 },
      },
    ],
  },
});
check(conflict.json.results[0].status === "conflict", "konflik baseVersion", conflict.json.results[0]);
check(conflict.json.results[0].version === 1, "konflik membawa versi server");

const update = await request("/api/sync/push", {
  method: "POST",
  cookie: ownerCookie,
  body: {
    mutations: [
      {
        id: crypto.randomUUID(),
        collection: "transactions",
        entityId: txId,
        operation: "put",
        baseVersion: 1,
        data: { ...txData, amount: 30000 },
      },
    ],
  },
});
check(
  update.json.results[0].status === "applied" && update.json.results[0].version === 2,
  "update versi 2",
  update.json.results[0],
);

const deletion = await request("/api/sync/push", {
  method: "POST",
  cookie: ownerCookie,
  body: {
    mutations: [
      {
        id: crypto.randomUUID(),
        collection: "transactions",
        entityId: txId,
        operation: "delete",
        baseVersion: 2,
      },
    ],
  },
});
check(
  deletion.json.results[0].status === "applied" && deletion.json.results[0].version === 3,
  "hapus versi 3",
  deletion.json.results[0],
);
check(Boolean(deletion.json.results[0].entity.deletedAt), "tombstone terisi");

const pullAfter = await request("/api/sync/pull?cursor=0", { cookie: memberCookie });
const txEntities = pullAfter.json.entities.filter(
  (entity) => entity.collection === "transactions" && entity.id === txId,
);
const uniqueTxIds = new Set(txEntities.map((entity) => entity.id));
check(uniqueTxIds.size === 1, "satu ID transaksi setelah retry", uniqueTxIds.size);
const latestTx = txEntities[txEntities.length - 1];
check(latestTx.data === null && latestTx.version === 3, "pull tombstone", latestTx);

const debtId = crypto.randomUUID();
const debtData = {
  id: debtId,
  name: "Dana Tunai Indodana",
  party: "Indodana",
  kind: "debt",
  loanType: "cash",
  total: 3120000,
  paid: 0,
  installmentAmount: 260000,
  tenorMonths: 12,
  paidInstallments: 0,
  dueDate: "2026-12-20",
  note: "Pencairan bukan pemasukan",
};
const debtPush = await request("/api/sync/push", {
  method: "POST",
  cookie: ownerCookie,
  body: {
    mutations: [
      {
        id: crypto.randomUUID(),
        collection: "debts",
        entityId: debtId,
        operation: "put",
        baseVersion: 0,
        data: debtData,
      },
    ],
  },
});
check(
  debtPush.json.results[0].status === "applied",
  "cicilan 260.000 x 12 tersimpan",
  debtPush.json.results[0],
);

const badLoanType = await request("/api/sync/push", {
  method: "POST",
  cookie: ownerCookie,
  body: {
    mutations: [
      {
        id: crypto.randomUUID(),
        collection: "debts",
        entityId: crypto.randomUUID(),
        operation: "put",
        baseVersion: 0,
        data: { ...debtData, id: crypto.randomUUID(), loanType: "kredit-aneh" },
      },
    ],
  },
});
check(
  badLoanType.json.results[0].status === "error",
  "jenis pinjaman tidak valid ditolak",
  badLoanType.json.results[0],
);

const badTenor = await request("/api/sync/push", {
  method: "POST",
  cookie: ownerCookie,
  body: {
    mutations: [
      {
        id: crypto.randomUUID(),
        collection: "debts",
        entityId: crypto.randomUUID(),
        operation: "put",
        baseVersion: 0,
        data: { ...debtData, id: crypto.randomUUID(), tenorMonths: 0 },
      },
    ],
  },
});
check(
  badTenor.json.results[0].status === "error",
  "tenor 0 ditolak",
  badTenor.json.results[0],
);

const paymentId = crypto.randomUUID();
const paymentPush = await request("/api/sync/push", {
  method: "POST",
  cookie: memberCookie,
  body: {
    mutations: [
      {
        id: crypto.randomUUID(),
        collection: "transactions",
        entityId: paymentId,
        operation: "put",
        baseVersion: 0,
        data: {
          id: paymentId,
          type: "debt_payment",
          amount: 260000,
          wallet: "BCA",
          category: "Pembayaran utang",
          date: new Date().toISOString(),
          note: "Cicilan Dana Tunai Indodana",
          debtId,
        },
      },
      {
        id: crypto.randomUUID(),
        collection: "debts",
        entityId: debtId,
        operation: "put",
        baseVersion: 1,
        data: { ...debtData, paid: 260000, paidInstallments: 1, dueDate: "2027-01-20" },
      },
    ],
  },
});
check(
  paymentPush.json.results.every((result) => result.status === "applied"),
  "pembayaran cicilan dan update sisa kewajiban",
  paymentPush.json.results,
);

const debtPull = await request("/api/sync/pull?cursor=0", { cookie: ownerCookie });
const savedDebt = debtPull.json.entities.filter(
  (entity) => entity.collection === "debts" && entity.id === debtId,
);
const latestDebt = savedDebt[savedDebt.length - 1];
check(
  latestDebt?.data?.paid === 260000 &&
    latestDebt?.data?.paidInstallments === 1 &&
    latestDebt?.data?.tenorMonths === 12,
  "kewajiban tersinkron dengan progres cicilan",
  latestDebt?.data,
);

const unauthenticated = await request("/api/sync/pull?cursor=0");
check(unauthenticated.status === 401, "tanpa sesi ditolak", unauthenticated.status);

const login = await request("/api/auth/login", {
  method: "POST",
  body: { email: ownerEmail, password: "password-kuat-123" },
});
check(login.status === 200, "login ulang", login);
const loginCookie = login.cookie?.split(";")[0];
const logout = await request("/api/auth/logout", { method: "POST", cookie: loginCookie });
check(logout.status === 200, "logout", logout);
const afterLogout = await request("/api/auth/me", { cookie: loginCookie });
check(afterLogout.status === 401, "sesi dihapus saat logout", afterLogout.status);

const badLogin = await request("/api/auth/login", {
  method: "POST",
  body: { email: ownerEmail, password: "salah-password" },
});
check(badLogin.status === 401, "password salah ditolak", badLogin.status);

if (failures > 0) {
  console.error(`\n${failures} pengujian gagal.`);
  process.exit(1);
}
console.log("\nSeluruh pengujian API lulus.");