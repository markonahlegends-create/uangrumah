"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChevronRight,
  Eye,
  EyeOff,
  ReceiptText,
  TrendingUp,
  WalletCards,
} from "lucide-react";
import {
  budgetSpent,
  categoryIcon,
  compactRupiah,
  formatDate,
  rupiah,
  transactionTotals,
} from "@/lib/finance";
import { useFinance } from "./finance-provider";
import { Badge, Card, PageHeader, ProgressBar, SectionTitle } from "./ui";

export function Dashboard() {
  const { state, notify } = useFinance();
  const [showBalance, setShowBalance] = useState(true);

  const totals = useMemo(
    () => transactionTotals(state.transactions),
    [state.transactions],
  );
  const totalBalance = state.wallets.reduce((sum, wallet) => sum + wallet.balance, 0);
  const totalBudget = state.budgets.reduce((sum, budget) => sum + budget.limit, 0);
  const totalSpent = state.budgets.reduce(
    (sum, budget) => sum + budgetSpent(state.transactions, budget.category),
    0,
  );
  const budgetRemaining = Math.max(0, totalBudget - totalSpent);
  const recentTransactions = [...state.transactions]
    .sort((a, b) => +new Date(b.date) - +new Date(a.date))
    .slice(0, 5);
  const upcomingBills = state.bills.filter((bill) => !bill.paid).slice(0, 3);

  return (
    <div>
      <PageHeader
        eyebrow="Ringkasan keluarga"
        title="Uang rumah, satu pandangan."
        description="Pantau saldo, pengeluaran, dan kebutuhan yang akan datang tanpa spreadsheet yang rumit."
        action={
          <button
            type="button"
            className="flex h-10 items-center gap-2 rounded-xl border border-[#dfe6e1] bg-white px-3.5 text-xs font-bold text-[#44534a]"
            onClick={() => notify("Periode anggaran demo: 25 November–24 Desember 2026")}
            aria-label="Periode anggaran 25 November sampai 24 Desember 2026"
          >
            <CalendarDays size={16} className="text-emerald-700" />
            25 Nov–24 Des
          </button>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        <Card className="relative overflow-hidden border-0 bg-[#155b40] p-5 text-white sm:p-7">
          <div className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full bg-emerald-400/15 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-28 left-1/3 size-64 rounded-full bg-lime-300/10 blur-3xl" />
          <div className="relative">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-100/85">
                <WalletCards size={16} /> Total saldo keluarga
              </div>
              <button
                type="button"
                onClick={() => setShowBalance((value) => !value)}
                className="grid size-8 place-items-center rounded-full bg-white/10 text-emerald-50 transition hover:bg-white/20"
                aria-label={showBalance ? "Sembunyikan saldo" : "Tampilkan saldo"}
              >
                {showBalance ? <Eye size={16} /> : <EyeOff size={16} />}
              </button>
            </div>
            <p className="mt-3 text-[34px] font-extrabold tracking-[-0.045em] sm:text-[42px]">
              {showBalance ? rupiah(totalBalance) : "Rp •••••••••"}
            </p>
            <p className="mt-1 text-xs text-emerald-100/70">
              {state.wallets.length} dompet · tersinkron dari server rumah
            </p>

            <div className="mt-7 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white/10 p-3.5 backdrop-blur-sm">
                <div className="flex items-center gap-2 text-[11px] font-semibold text-emerald-100/80">
                  <span className="grid size-6 place-items-center rounded-full bg-emerald-300/20 text-emerald-200">
                    <ArrowDownLeft size={14} />
                  </span>
                  Pemasukan
                </div>
                <p className="mt-2 text-base font-bold sm:text-lg">{compactRupiah(totals.income)}</p>
              </div>
              <div className="rounded-2xl bg-white/10 p-3.5 backdrop-blur-sm">
                <div className="flex items-center gap-2 text-[11px] font-semibold text-emerald-100/80">
                  <span className="grid size-6 place-items-center rounded-full bg-orange-300/20 text-orange-200">
                    <ArrowUpRight size={14} />
                  </span>
                  Pengeluaran
                </div>
                <p className="mt-2 text-base font-bold sm:text-lg">{compactRupiah(totals.expense)}</p>
              </div>
            </div>
          </div>
        </Card>

        <Card className="flex flex-col p-5 sm:p-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-bold text-[#738078]">Sisa anggaran periode ini</p>
              <p className="mt-2 text-[30px] font-extrabold tracking-[-0.04em] text-[#1a2a20]">
                {rupiah(budgetRemaining)}
              </p>
            </div>
            <span className="grid size-11 place-items-center rounded-2xl bg-emerald-50 text-emerald-700">
              <TrendingUp size={21} />
            </span>
          </div>
          <div className="mt-5">
            <div className="mb-2 flex justify-between text-[11px] font-semibold">
              <span className="text-[#6d7971]">{compactRupiah(totalSpent)} terpakai</span>
              <span className="text-emerald-700">{Math.round((totalSpent / totalBudget) * 100)}%</span>
            </div>
            <ProgressBar value={totalSpent} max={totalBudget} className="h-2.5" />
            <p className="mt-2 text-[11px] text-[#89938d]">dari total limit {rupiah(totalBudget)}</p>
          </div>
          <div className="mt-auto pt-5">
            <Link
              href="/anggaran"
              className="flex h-10 items-center justify-center gap-2 rounded-xl border border-[#dfe6e1] text-xs font-bold text-emerald-800 transition hover:bg-emerald-50"
            >
              Lihat rincian anggaran <ArrowRight size={14} />
            </Link>
          </div>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.45fr_1fr]">
        <Card className="p-5 sm:p-6">
          <SectionTitle
            title="Transaksi terbaru"
            description="Aktivitas seluruh anggota keluarga"
            action={
              <Link href="/transaksi" className="flex items-center gap-1 text-xs font-bold text-emerald-700">
                Lihat semua <ChevronRight size={14} />
              </Link>
            }
          />
          <div className="divide-y divide-[#eef1ee]">
            {recentTransactions.map((transaction) => (
              <div key={transaction.id} className="flex items-center gap-3 py-3.5 first:pt-1 last:pb-0">
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#f3f6f3] text-xl">
                  {transaction.type === "transfer" ? "🔁" : categoryIcon(transaction.category)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-[#25332a]">{transaction.note}</p>
                  <p className="mt-1 truncate text-[11px] text-[#7c8880]">
                    {transaction.category} · {transaction.wallet}
                    {transaction.toWallet ? ` → ${transaction.toWallet}` : ""} · {transaction.member}
                  </p>
                </div>
                <div className="text-right">
                  <p
                    className={`text-sm font-extrabold tracking-[-0.02em] ${
                      transaction.type === "income"
                        ? "text-emerald-700"
                        : transaction.type === "transfer"
                          ? "text-sky-700"
                          : "text-[#27352c]"
                    }`}
                  >
                    {transaction.type === "income" ? "+" : transaction.type === "expense" ? "−" : ""}
                    {compactRupiah(transaction.amount)}
                  </p>
                  <p className="mt-1 text-[10px] text-[#929b95]">{formatDate(transaction.date)}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <SectionTitle
            title="Tagihan terdekat"
            description="Jangan sampai lewat jatuh tempo"
            action={<Badge tone="amber">{upcomingBills.length} tagihan</Badge>}
          />
          <div className="space-y-3">
            {upcomingBills.map((bill, index) => (
              <div key={bill.id} className="flex items-center gap-3 rounded-2xl border border-[#e9ede9] p-3.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700">
                  <ReceiptText size={18} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-[#2b3830]">{bill.name}</p>
                  <p className="mt-1 text-[10px] text-[#849087]">
                    {index === 0 ? "3 hari lagi" : formatDate(bill.dueDate)} · {bill.category}
                  </p>
                </div>
                <p className="text-xs font-extrabold text-[#2c3930]">{compactRupiah(bill.amount)}</p>
              </div>
            ))}
          </div>
          <Link
            href="/tagihan"
            className="mt-4 flex h-10 items-center justify-center gap-2 rounded-xl bg-[#f3f7f3] text-xs font-bold text-emerald-800 transition hover:bg-emerald-50"
          >
            Kelola tagihan <ArrowRight size={14} />
          </Link>
        </Card>
      </div>

      <Card className="mt-5 p-5 sm:p-6">
        <SectionTitle
          title="Anggaran bulan ini"
          description="Progres dihitung dari transaksi pada kategori terkait"
          action={
            <Link href="/anggaran" className="flex items-center gap-1 text-xs font-bold text-emerald-700">
              Semua anggaran <ChevronRight size={14} />
            </Link>
          }
        />
        <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2 xl:grid-cols-3">
          {state.budgets.slice(0, 6).map((budget) => {
            const spent = budgetSpent(state.transactions, budget.category);
            const percentage = Math.round((spent / budget.limit) * 100);
            const tone = percentage >= 100 ? "red" : percentage >= 80 ? "amber" : "green";
            return (
              <div key={budget.id}>
                <div className="mb-2.5 flex items-center gap-2.5">
                  <span className="grid size-8 place-items-center rounded-xl bg-[#f3f6f3] text-base">
                    {budget.icon}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[#334138]">{budget.category}</p>
                    <p className="mt-0.5 text-[10px] text-[#89938d]">
                      {compactRupiah(spent)} dari {compactRupiah(budget.limit)}
                    </p>
                  </div>
                  <span
                    className={`text-[11px] font-extrabold ${
                      tone === "red" ? "text-rose-600" : tone === "amber" ? "text-amber-600" : "text-emerald-700"
                    }`}
                  >
                    {percentage}%
                  </span>
                </div>
                <ProgressBar value={spent} max={budget.limit} tone={tone} />
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}