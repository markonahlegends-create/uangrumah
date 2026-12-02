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
  compactPeriodLabel,
  currentPeriodLabel,
  formatDate,
  rupiah,
  transactionTotals,
} from "@/lib/finance";
import { useFinance } from "./finance-provider";
import { Badge, Card, EmptyState, PageHeader, ProgressBar, SectionTitle } from "./ui";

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
  const budgetPercentage = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0;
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
            className="flex h-10 items-center gap-2 rounded-xl border border-[#d9dfd6] bg-white px-3.5 text-xs font-bold text-[#365044] shadow-sm transition hover:border-[#c39a3b]/60"
            onClick={() => notify(`Periode anggaran berjalan: ${currentPeriodLabel()}`)}
            aria-label={`Periode anggaran ${currentPeriodLabel()}`}
          >
            <CalendarDays size={16} className="text-emerald-700" />
            {compactPeriodLabel()}
          </button>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        <Card className="relative overflow-hidden border-[#c39a3b]/25 bg-[#0a4230] p-5 text-white shadow-[0_24px_55px_-30px_rgba(5,45,32,0.7)] sm:p-7">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_90%_5%,rgba(215,183,94,0.2),transparent_22rem),linear-gradient(135deg,rgba(255,255,255,0.05),transparent_55%)]" />
          <div className="pointer-events-none absolute -bottom-24 -right-16 size-64 rounded-full border border-[#d7b75e]/10" />
          <div className="pointer-events-none absolute -bottom-14 -right-6 size-44 rounded-full border border-[#d7b75e]/10" />
          <div className="relative">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#e2c777]">
                  <WalletCards size={15} /> Total saldo keluarga
                </div>
                <p className="mt-1 text-[11px] text-emerald-50/75">Seluruh dompet dalam satu pandangan</p>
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
            <p className="mt-4 text-[34px] font-extrabold leading-none tracking-[-0.05em] text-white sm:text-[42px]">
              {showBalance ? rupiah(totalBalance) : "Rp •••••••••"}
            </p>
            <p className="mt-2.5 text-[11px] text-emerald-50/75">
              {state.wallets.length} dompet · tersinkron dari cloud
            </p>

            <div className="mt-7 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/[0.075] p-3.5 backdrop-blur-sm">
                <div className="flex items-center gap-2 text-[10px] font-semibold text-emerald-50/75">
                  <span className="grid size-6 place-items-center rounded-full bg-[#d7b75e]/20 text-[#e7cd81]">
                    <ArrowDownLeft size={14} />
                  </span>
                  Pemasukan
                </div>
                <p className="mt-2 text-base font-extrabold tracking-[-0.02em] sm:text-lg">{compactRupiah(totals.income)}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.075] p-3.5 backdrop-blur-sm">
                <div className="flex items-center gap-2 text-[10px] font-semibold text-emerald-50/75">
                  <span className="grid size-6 place-items-center rounded-full bg-orange-200/15 text-orange-200">
                    <ArrowUpRight size={14} />
                  </span>
                  Pengeluaran
                </div>
                <p className="mt-2 text-base font-extrabold tracking-[-0.02em] sm:text-lg">{compactRupiah(totals.expense)}</p>
                {totals.debtPayment > 0 ? (
                  <p className="mt-1 text-[10px] text-emerald-50/75">
                    Cicilan {compactRupiah(totals.debtPayment)} terpisah
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        </Card>

        <Card className="relative flex flex-col overflow-hidden p-5 sm:p-6">
          <span className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-emerald-700 via-[#c39a3b] to-[#e3cb83]" />
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-bold text-[#647268]">Sisa anggaran periode ini</p>
              <p className="mt-2 text-[30px] font-extrabold tracking-[-0.04em] text-[#1a2a20]">
                {totalBudget > 0 ? rupiah(budgetRemaining) : "Belum diatur"}
              </p>
            </div>
            <span className="grid size-11 place-items-center rounded-2xl border border-amber-200/70 bg-amber-50 text-[#8a6a1f]">
              <TrendingUp size={21} />
            </span>
          </div>
          <div className="mt-5">
            <div className="mb-2 flex justify-between text-[11px] font-semibold">
              <span className="text-[#647268]">{compactRupiah(totalSpent)} terpakai</span>
              <span className="text-emerald-700">{budgetPercentage}%</span>
            </div>
            <ProgressBar value={totalSpent} max={totalBudget} className="h-2.5" />
            <p className="mt-2 text-[11px] text-[#647268]">
              {totalBudget > 0
                ? `dari total limit ${rupiah(totalBudget)}`
                : "Belum ada anggaran. Buat di menu Anggaran agar sisa dana terpantau."}
            </p>
          </div>
          <div className="mt-auto pt-5">
            <Link
              href="/anggaran"
              className="flex h-10 items-center justify-center gap-2 rounded-xl border border-[#dfe5dd] bg-[#fafbf8] text-xs font-bold text-emerald-800 transition hover:border-[#c39a3b]/60 hover:bg-amber-50/50"
            >
              {totalBudget > 0 ? "Lihat rincian anggaran" : "Atur anggaran"} <ArrowRight size={14} />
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
          {recentTransactions.length === 0 ? (
            <EmptyState
              icon={<ReceiptText size={23} />}
              title="Belum ada transaksi"
              description="Transaksi pertama keluarga akan tampil di sini dan langsung tersedia untuk semua anggota."
            />
          ) : null}
          <div className="divide-y divide-[#eef1ee]">
            {recentTransactions.map((transaction) => (
              <div key={transaction.id} className="flex items-center gap-3 py-3.5 first:pt-1 last:pb-0">
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl border border-[#e6eadf] bg-[#f6f8f3] text-xl">
                  {transaction.type === "transfer" ? "🔁" : categoryIcon(transaction.category)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-[#25332a]">{transaction.note}</p>
                  <p className="mt-1 truncate text-[11px] text-[#647268]">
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
                          : transaction.type === "debt_payment"
                            ? "text-[#8f6a1c]"
                            : "text-[#27352c]"
                    }`}
                  >
                    {transaction.type === "income"
                      ? "+"
                      : transaction.type === "expense" || transaction.type === "debt_payment"
                        ? "−"
                        : ""}
                    {compactRupiah(transaction.amount)}
                  </p>
                  <p className="mt-1 text-[10px] text-[#647268]">{formatDate(transaction.date)}</p>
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
          {upcomingBills.length === 0 ? (
            <EmptyState
              icon={<ReceiptText size={23} />}
              title="Tidak ada tagihan aktif"
              description="Semua tagihan sudah lunas. Jadwal berikutnya akan muncul di sini."
            />
          ) : null}
          <div className="space-y-3">
            {upcomingBills.map((bill, index) => (
              <div key={bill.id} className="flex items-center gap-3 rounded-2xl border border-[#e6e9df] bg-[#fcfcfa] p-3.5 transition hover:border-[#c39a3b]/50">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700">
                  <ReceiptText size={18} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-[#2b3830]">{bill.name}</p>
                  <p className="mt-1 text-[10px] text-[#647268]">
                    {index === 0 ? "3 hari lagi" : formatDate(bill.dueDate)} · {bill.category}
                  </p>
                </div>
                <p className="text-xs font-extrabold text-[#2c3930]">{compactRupiah(bill.amount)}</p>
              </div>
            ))}
          </div>
          <Link
            href="/tagihan"
            className="mt-4 flex h-10 items-center justify-center gap-2 rounded-xl border border-[#e3e8de] bg-[#f7f9f4] text-xs font-bold text-emerald-800 transition hover:border-[#c39a3b]/50 hover:bg-amber-50/40"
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
        {state.budgets.length === 0 ? (
          <EmptyState
            icon={<TrendingUp size={23} />}
            title="Anggaran belum dibuat"
            description="Tetapkan batas pengeluaran per kategori agar realisasi transaksi mudah dipantau."
          />
        ) : null}
        <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2 xl:grid-cols-3">
          {state.budgets.slice(0, 6).map((budget) => {
            const spent = budgetSpent(state.transactions, budget.category);
            const percentage = Math.round((spent / budget.limit) * 100);
            const tone = percentage >= 100 ? "red" : percentage >= 80 ? "amber" : "green";
            return (
              <div key={budget.id}>
                <div className="mb-2.5 flex items-center gap-2.5">
                  <span className="grid size-8 place-items-center rounded-xl border border-[#e6eadf] bg-[#f6f8f3] text-base">
                    {budget.icon}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[#334138]">{budget.category}</p>
                    <p className="mt-0.5 text-[10px] text-[#647268]">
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