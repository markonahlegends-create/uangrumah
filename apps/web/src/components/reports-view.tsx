"use client";

import { useMemo } from "react";
import { ArrowDownLeft, ArrowUpRight, Download, FileJson2, PiggyBank } from "lucide-react";
import { budgetSpent, compactRupiah, rupiah, transactionTotals } from "@/lib/finance";
import { useFinance } from "./finance-provider";
import { Card, PageHeader, SectionTitle } from "./ui";

const colors = ["#0e573d", "#c39a3b", "#3c83a5", "#8b6bb1", "#d68461", "#71847a"];
const monthlyTrend = [
  { month: "Jul", amount: 4100000 },
  { month: "Agu", amount: 4600000 },
  { month: "Sep", amount: 4350000 },
  { month: "Okt", amount: 5100000 },
  { month: "Nov", amount: 4820000 },
  { month: "Des", amount: 5355000 },
];

export function ReportsView() {
  const { state, exportData } = useFinance();
  const totals = transactionTotals(state.transactions);
  const savingRate = totals.income > 0 ? Math.round((totals.cashflow / totals.income) * 100) : 0;

  const categoryRows = useMemo(() => {
    const rows = state.budgets
      .map((budget) => ({
        category: budget.category,
        icon: budget.icon,
        amount: budgetSpent(state.transactions, budget.category),
      }))
      .filter((row) => row.amount > 0)
      .sort((a, b) => b.amount - a.amount);
    const total = rows.reduce((sum, row) => sum + row.amount, 0);
    const stops = rows.map((row, index) => {
      const previousTotal = rows
        .slice(0, index)
        .reduce((sum, item) => sum + item.amount, 0);
      const start = (previousTotal / total) * 100;
      const end = ((previousTotal + row.amount) / total) * 100;
      return `${colors[index % colors.length]} ${start}% ${end}%`;
    });
    return { rows, total, gradient: `conic-gradient(${stops.join(", ")})` };
  }, [state.budgets, state.transactions]);

  const maxTrend = Math.max(...monthlyTrend.map((item) => item.amount));

  return (
    <div>
      <PageHeader
        eyebrow="Laporan & analisis"
        title="Pahami pola keuangan"
        description="Lihat arus kas, kategori terbesar, dan perkembangan pengeluaran dari waktu ke waktu."
        action={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => exportData("csv")}
              className="btn-primary h-10 px-4 text-xs"
            >
              <Download size={15} /> CSV
            </button>
            <button
              type="button"
              onClick={() => exportData("json")}
              className="btn-secondary h-10 px-4 text-xs"
            >
              <FileJson2 size={15} /> JSON
            </button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="relative overflow-hidden p-5">
          <span className="absolute inset-x-0 top-0 h-[3px] bg-emerald-700" />
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#7a867e]">Total pemasukan</p>
            <span className="grid size-8 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
              <ArrowDownLeft size={16} />
            </span>
          </div>
          <p className="mt-3 text-[25px] font-extrabold tracking-[-0.04em] text-emerald-700">
            {compactRupiah(totals.income)}
          </p>
          <p className="mt-1 text-[11px] text-[#8b968f]">Periode 25 Nov–24 Des</p>
        </Card>
        <Card className="relative overflow-hidden p-5">
          <span className="absolute inset-x-0 top-0 h-[3px] bg-[#c39a3b]" />
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#7a867e]">Total pengeluaran</p>
            <span className="grid size-8 place-items-center rounded-xl bg-rose-50 text-rose-600">
              <ArrowUpRight size={16} />
            </span>
          </div>
          <p className="mt-3 text-[25px] font-extrabold tracking-[-0.04em] text-[#25352b]">
            {compactRupiah(totals.expense)}
          </p>
          <p className="mt-1 text-[11px] text-[#8b968f]"><span>Transfer bukan belanja · cicilan {compactRupiah(totals.debtPayment)}</span></p>
        </Card>
        <Card className="relative overflow-hidden p-5">
          <span className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-emerald-700 to-[#d7b75e]" />
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#7a867e]">Rasio arus kas</p>
            <span className="grid size-8 place-items-center rounded-xl bg-sky-50 text-sky-700">
              <PiggyBank size={16} />
            </span>
          </div>
          <p className="mt-3 text-[25px] font-extrabold tracking-[-0.04em] text-sky-700">{savingRate}%</p>
          <p className="mt-1 text-[11px] text-[#8b968f]">{compactRupiah(totals.cashflow)} tersisa dari pemasukan</p>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.25fr_1fr]">
        <Card className="p-5 sm:p-6">
          <SectionTitle
            title="Tren pengeluaran"
            description="Enam periode terakhir · dalam juta Rupiah"
          />
          <div className="mt-7 flex h-[220px] items-end gap-3 sm:gap-5">
            {monthlyTrend.map((item, index) => {
              const height = Math.max(12, Math.round((item.amount / maxTrend) * 100));
              const current = index === monthlyTrend.length - 1;
              return (
                <div key={item.month} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                  <span className={`text-[10px] font-bold ${current ? "text-emerald-700" : "text-[#8a958e]"}`}>
                    {(item.amount / 1_000_000).toFixed(1)}
                  </span>
                  <div className="flex h-[170px] w-full items-end justify-center">
                    <div
                      className={`w-full max-w-[44px] rounded-t-xl transition-all ${
                        current
                          ? "bg-gradient-to-t from-[#0a4932] to-emerald-600 shadow-[0_8px_20px_-10px_rgba(14,87,61,0.7)]"
                          : "bg-[#dfe8dc] hover:bg-[#cbdcbf]"
                      }`}
                      style={{ height: `${height}%` }}
                      title={`${item.month}: ${rupiah(item.amount)}`}
                    />
                  </div>
                  <span className={`text-[11px] font-bold ${current ? "text-[#24372b]" : "text-[#8a958e]"}`}>
                    {item.month}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <SectionTitle title="Pengeluaran per kategori" description="Kategori terbesar periode ini" />
          <div className="flex flex-col items-center gap-6 sm:flex-row xl:flex-col 2xl:flex-row">
            <div
              className="relative grid size-[172px] shrink-0 place-items-center rounded-full"
              style={{ background: categoryRows.gradient }}
              role="img"
              aria-label="Diagram pengeluaran per kategori"
            >
              <div className="grid size-[106px] place-items-center rounded-full border border-[#edf0e8] bg-[#fffef9] text-center shadow-inner">
                <div>
                  <p className="text-[10px] font-semibold text-[#87928b]">Total</p>
                  <p className="mt-1 text-base font-extrabold tracking-[-0.03em] text-[#23342a]">
                    {compactRupiah(categoryRows.total)}
                  </p>
                </div>
              </div>
            </div>
            <div className="w-full flex-1 space-y-3">
              {categoryRows.rows.map((row, index) => (
                <div key={row.category} className="flex items-center gap-2.5">
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: colors[index % colors.length] }}
                  />
                  <span className="min-w-0 flex-1 truncate text-[11px] font-semibold text-[#5e6c63]">
                    {row.icon} {row.category}
                  </span>
                  <span className="text-[11px] font-extrabold text-[#2c3930]">{compactRupiah(row.amount)}</span>
                  <span className="w-8 text-right text-[10px] text-[#929c95]">
                    {Math.round((row.amount / categoryRows.total) * 100)}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      <p className="mt-4 text-center text-[11px] leading-5 text-[#8a958e]">
        Grafik tren enam bulan menggunakan data ilustratif. Ringkasan dan diagram kategori memakai transaksi rumah tangga Anda.
      </p>
    </div>
  );
}