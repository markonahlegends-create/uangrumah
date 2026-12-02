export type TransactionType =
  | "expense"
  | "income"
  | "transfer"
  | "debt_payment";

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
  debtId?: string;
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

export type DebtLoanType =
  | "cash"
  | "goods"
  | "ewallet"
  | "personal"
  | "other";

export type Debt = {
  id: string;
  name: string;
  party: string;
  /** Total kewajiban yang harus dibayar, termasuk cicilan berjalan. */
  total: number;
  /** Akumulasi pembayaran yang sudah tercatat. */
  paid: number;
  /** Jatuh tempo berikutnya; untuk utang fleksibel dapat berupa target tanggal. */
  dueDate: string;
  kind: "debt" | "receivable";
  installmentAmount?: number;
  tenorMonths?: number;
  paidInstallments?: number;
  startDate?: string;
  note?: string;
  /** Membedakan pinjaman dana, kredit barang, paylater, dan utang pribadi. */
  loanType?: DebtLoanType;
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
  { name: "Pembayaran utang", icon: "💳" },
  { name: "Lainnya", icon: "✨" },
];

export const initialState: FinanceState = {
  transactions: [],
  wallets: [],
  budgets: [],
  bills: [],
  goals: [],
  debts: [],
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
  const debtPayment = transactions
    .filter((transaction) => transaction.type === "debt_payment")
    .reduce((sum, transaction) => sum + transaction.amount, 0);

  return {
    income,
    expense,
    debtPayment,
    cashflow: income - expense - debtPayment,
  };
}

export const debtRemaining = (debt: Pick<Debt, "total" | "paid">) =>
  Math.max(0, debt.total - debt.paid);

export const debtMonthlyAmount = (
  debt: Pick<Debt, "total" | "paid" | "installmentAmount">,
) => Math.min(debt.installmentAmount ?? debtRemaining(debt), debtRemaining(debt));

export function addMonths(dateValue: string, months: number) {
  const date = new Date(`${dateValue.slice(0, 10)}T12:00:00+07:00`);
  const day = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() + months);
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  date.setDate(Math.min(day, lastDay));
  return date.toISOString().slice(0, 10);
}

export function budgetSpent(transactions: Transaction[], category: string) {
  return transactions
    .filter(
      (transaction) =>
        transaction.type === "expense" && transaction.category === category,
    )
    .reduce((sum, transaction) => sum + transaction.amount, 0);
}