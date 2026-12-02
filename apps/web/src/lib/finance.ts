export type TransactionType = "expense" | "income" | "transfer";

export type Transaction = {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  wallet: string;
  toWallet?: string;
  note: string;
  date: string;
  member: string;
};

export type Wallet = {
  id: string;
  name: string;
  kind: string;
  balance: number;
  openingBalance?: number;
  tone: "green" | "blue" | "purple" | "orange" | "slate";
};

export type Budget = {
  id: string;
  category: string;
  limit: number;
  icon: string;
};

export type Bill = {
  id: string;
  name: string;
  amount: number;
  dueDate: string;
  category: string;
  paid: boolean;
};

export type Goal = {
  id: string;
  name: string;
  target: number;
  saved: number;
  dueDate: string;
  icon: string;
};

export type Debt = {
  id: string;
  name: string;
  party: string;
  total: number;
  paid: number;
  dueDate: string;
  kind: "debt" | "receivable";
};

export type FinanceState = {
  transactions: Transaction[];
  wallets: Wallet[];
  budgets: Budget[];
  bills: Bill[];
  goals: Goal[];
  debts: Debt[];
};

export const categories = [
  { name: "Belanja", icon: "🛒" },
  { name: "Makan & minum", icon: "🍽️" },
  { name: "Transport", icon: "🛵" },
  { name: "Tagihan", icon: "🧾" },
  { name: "Rumah", icon: "🏠" },
  { name: "Kesehatan", icon: "💊" },
  { name: "Anak & pendidikan", icon: "🎒" },
  { name: "Hiburan", icon: "🎬" },
  { name: "Gaji", icon: "💼" },
  { name: "Freelance", icon: "💻" },
  { name: "Lainnya", icon: "✨" },
];

const seedTransactions: Transaction[] = [
  {
    id: "trx-001",
    type: "expense",
    amount: 486000,
    category: "Belanja",
    wallet: "BCA",
    note: "Belanja mingguan",
    date: "2026-12-02T09:30:00+07:00",
    member: "Rina",
  },
  {
    id: "trx-002",
    type: "expense",
    amount: 68000,
    category: "Makan & minum",
    wallet: "Tunai",
    note: "Kopi & roti",
    date: "2026-12-02T07:45:00+07:00",
    member: "Andi",
  },
  {
    id: "trx-003",
    type: "expense",
    amount: 150000,
    category: "Transport",
    wallet: "GoPay",
    note: "Bensin",
    date: "2026-12-01T18:20:00+07:00",
    member: "Andi",
  },
  {
    id: "trx-004",
    type: "expense",
    amount: 350000,
    category: "Tagihan",
    wallet: "BCA",
    note: "Internet Desember",
    date: "2026-12-01T10:00:00+07:00",
    member: "Rina",
  },
  {
    id: "trx-005",
    type: "expense",
    amount: 185000,
    category: "Makan & minum",
    wallet: "OVO",
    note: "Makan malam keluarga",
    date: "2026-11-30T19:15:00+07:00",
    member: "Rina",
  },
  {
    id: "trx-006",
    type: "expense",
    amount: 220000,
    category: "Transport",
    wallet: "BCA",
    note: "Servis motor",
    date: "2026-11-30T14:00:00+07:00",
    member: "Andi",
  },
  {
    id: "trx-007",
    type: "expense",
    amount: 500000,
    category: "Tagihan",
    wallet: "BCA",
    note: "Listrik",
    date: "2026-11-29T11:10:00+07:00",
    member: "Rina",
  },
  {
    id: "trx-008",
    type: "transfer",
    amount: 1000000,
    category: "Transfer",
    wallet: "BCA",
    toWallet: "GoPay",
    note: "Top up GoPay",
    date: "2026-11-29T09:00:00+07:00",
    member: "Andi",
  },
  {
    id: "trx-009",
    type: "expense",
    amount: 250000,
    category: "Hiburan",
    wallet: "OVO",
    note: "Nonton & streaming",
    date: "2026-11-28T20:00:00+07:00",
    member: "Rina",
  },
  {
    id: "trx-010",
    type: "income",
    amount: 12500000,
    category: "Gaji",
    wallet: "BCA",
    note: "Gaji November",
    date: "2026-11-28T09:00:00+07:00",
    member: "Andi",
  },
  {
    id: "trx-011",
    type: "expense",
    amount: 750000,
    category: "Belanja",
    wallet: "BCA",
    note: "Belanja bulanan",
    date: "2026-11-27T16:30:00+07:00",
    member: "Rina",
  },
  {
    id: "trx-012",
    type: "expense",
    amount: 150000,
    category: "Transport",
    wallet: "Tunai",
    note: "Parkir & tol",
    date: "2026-11-27T12:00:00+07:00",
    member: "Rina",
  },
  {
    id: "trx-013",
    type: "expense",
    amount: 400000,
    category: "Tagihan",
    wallet: "BCA",
    note: "Air & kebersihan",
    date: "2026-11-26T10:20:00+07:00",
    member: "Andi",
  },
  {
    id: "trx-014",
    type: "income",
    amount: 2500000,
    category: "Freelance",
    wallet: "BCA",
    note: "Proyek desain",
    date: "2026-11-26T08:30:00+07:00",
    member: "Rina",
  },
  {
    id: "trx-015",
    type: "expense",
    amount: 432000,
    category: "Makan & minum",
    wallet: "BCA",
    note: "Belanja makan keluarga",
    date: "2026-11-25T18:00:00+07:00",
    member: "Rina",
  },
  {
    id: "trx-016",
    type: "expense",
    amount: 200000,
    category: "Kesehatan",
    wallet: "Tunai",
    note: "Vitamin & obat",
    date: "2026-11-25T15:00:00+07:00",
    member: "Andi",
  },
  {
    id: "trx-017",
    type: "expense",
    amount: 1214000,
    category: "Belanja",
    wallet: "BCA",
    note: "Kebutuhan bulanan",
    date: "2026-11-25T13:30:00+07:00",
    member: "Rina",
  },
];

export const initialState: FinanceState = {
  transactions: seedTransactions,
  wallets: [
    { id: "bca", name: "BCA", kind: "Rekening utama", balance: 12450000, tone: "blue" },
    { id: "tunai", name: "Tunai", kind: "Uang cash", balance: 1250000, tone: "green" },
    { id: "gopay", name: "GoPay", kind: "E-wallet", balance: 640000, tone: "purple" },
    { id: "ovo", name: "OVO", kind: "E-wallet", balance: 400000, tone: "orange" },
    { id: "tabungan", name: "Tabungan", kind: "Dana cadangan", balance: 8000000, tone: "slate" },
  ],
  budgets: [
    { id: "belanja", category: "Belanja", limit: 3500000, icon: "🛒" },
    { id: "makan", category: "Makan & minum", limit: 1200000, icon: "🍽️" },
    { id: "transport", category: "Transport", limit: 900000, icon: "🛵" },
    { id: "tagihan", category: "Tagihan", limit: 1800000, icon: "🧾" },
    { id: "hiburan", category: "Hiburan", limit: 600000, icon: "🎬" },
    { id: "kesehatan", category: "Kesehatan", limit: 750000, icon: "💊" },
  ],
  bills: [
    { id: "internet", name: "Internet rumah", amount: 350000, dueDate: "2026-12-05", category: "Tagihan", paid: false },
    { id: "listrik", name: "Listrik", amount: 620000, dueDate: "2026-12-08", category: "Tagihan", paid: false },
    { id: "sekolah", name: "SPP sekolah", amount: 1500000, dueDate: "2026-12-10", category: "Anak & pendidikan", paid: false },
    { id: "air", name: "Air & kebersihan", amount: 400000, dueDate: "2026-12-12", category: "Tagihan", paid: false },
  ],
  goals: [
    { id: "darurat", name: "Dana darurat", target: 30000000, saved: 18000000, dueDate: "2027-06-30", icon: "🛡️" },
    { id: "liburan", name: "Liburan keluarga", target: 12000000, saved: 4500000, dueDate: "2027-03-15", icon: "🏖️" },
    { id: "sekolah", name: "Pendidikan anak", target: 25000000, saved: 7500000, dueDate: "2027-07-20", icon: "🎓" },
  ],
  debts: [
    { id: "motor", name: "Cicilan motor", party: "Pembiayaan Nusantara", total: 12000000, paid: 7500000, dueDate: "2027-08-15", kind: "debt" },
    { id: "pinjaman-kakak", name: "Pinjaman Kak Sari", party: "Kak Sari", total: 2000000, paid: 500000, dueDate: "2027-01-20", kind: "debt" },
    { id: "piutang-budi", name: "Piutang Budi", party: "Budi", total: 1500000, paid: 500000, dueDate: "2026-12-20", kind: "receivable" },
  ],
};

export const rupiah = (value: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);

export const compactRupiah = (value: number) => {
  if (value >= 1_000_000_000) return `Rp${(value / 1_000_000_000).toFixed(1)} M`;
  if (value >= 1_000_000) return `Rp${(value / 1_000_000).toFixed(value % 1_000_000 === 0 ? 0 : 1)} jt`;
  if (value >= 1_000) return `Rp${Math.round(value / 1_000)} rb`;
  return rupiah(value);
};

export const formatDate = (value: string, withTime = false) =>
  new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: withTime ? undefined : "numeric",
    hour: withTime ? "2-digit" : undefined,
    minute: withTime ? "2-digit" : undefined,
  }).format(new Date(value));

export const categoryIcon = (category: string) =>
  categories.find((item) => item.name === category)?.icon ??
  (category === "Transfer" ? "🔁" : "💸");

export function transactionTotals(transactions: Transaction[]) {
  const income = transactions
    .filter((transaction) => transaction.type === "income")
    .reduce((sum, transaction) => sum + transaction.amount, 0);
  const expense = transactions
    .filter((transaction) => transaction.type === "expense")
    .reduce((sum, transaction) => sum + transaction.amount, 0);

  return { income, expense, cashflow: income - expense };
}

export function budgetSpent(transactions: Transaction[], category: string) {
  return transactions
    .filter(
      (transaction) =>
        transaction.type === "expense" && transaction.category === category,
    )
    .reduce((sum, transaction) => sum + transaction.amount, 0);
}