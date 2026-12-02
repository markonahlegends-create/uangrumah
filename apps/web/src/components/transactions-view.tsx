"use client";

import { useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Download, Search } from "lucide-react";
import {
  categoryIcon,
  compactRupiah,
  formatDate,
  transactionTotals,
  type TransactionType,
} from "@/lib/finance";
import { useFinance } from "./finance-provider";
import { Badge, Card, PageHeader } from "./ui";

type Filter = "all" | TransactionType;

export function TransactionsView() {
  const { state, exportData } = useFinance();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return [...state.transactions]
      .filter((transaction) => filter === "all" || transaction.type === filter)
      .filter((transaction) =>
        !normalized ||
        [transaction.note, transaction.category, transaction.wallet, transaction.member]
          .join(" ")
          .toLowerCase()
          .includes(normalized),
      )
      .sort((a, b) => +new Date(b.date) - +new Date(a.date));
  }, [state.transactions, filter, query]);

  const totals = transactionTotals(filtered);

  return (
    <div>
      <PageHeader
        eyebrow="Buku transaksi"
        title="Semua catatan keuangan"
        description="Cari, saring, dan ekspor seluruh pemasukan, pengeluaran, serta transfer keluarga."
        action={
          <button
            type="button"
            onClick={() => exportData("csv")}
            className="flex h-10 items-center justify-center gap-2 rounded-xl border border-[#dfe6e1] bg-white px-4 text-xs font-bold text-emerald-800 transition hover:bg-emerald-50"
          >
            <Download size={15} /> Ekspor CSV
          </button>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-[11px] font-semibold text-[#7b877f]">Pemasukan</p>
          <p className="mt-1.5 text-lg font-extrabold tracking-[-0.03em] text-emerald-700">
            {compactRupiah(totals.income)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-semibold text-[#7b877f]">Pengeluaran</p>
          <p className="mt-1.5 text-lg font-extrabold tracking-[-0.03em] text-[#26372d]">
            {compactRupiah(totals.expense)}
          </p>
        </Card>
        <Card className="col-span-2 p-4 sm:col-span-1">
          <p className="text-[11px] font-semibold text-[#7b877f]">Arus kas bersih</p>
          <p className="mt-1.5 text-lg font-extrabold tracking-[-0.03em] text-sky-700">
            {compactRupiah(totals.cashflow)}
          </p>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-[#edf0ed] p-4 sm:flex-row sm:items-center sm:p-5">
          <label className="relative flex-1">
            <span className="sr-only">Cari transaksi</span>
            <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#89948d]" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari catatan, kategori, dompet, atau anggota…"
              className="h-11 w-full rounded-xl border border-[#e0e6e1] bg-[#fafcfb] pl-10 pr-4 text-sm outline-none transition placeholder:text-[#9ba49e] focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-100"
            />
          </label>
          <div className="flex gap-1 overflow-x-auto rounded-xl bg-[#f1f4f1] p-1">
            {([
              ["all", "Semua"],
              ["expense", "Keluar"],
              ["income", "Masuk"],
              ["transfer", "Transfer"],
            ] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                className={`h-8 shrink-0 rounded-lg px-3 text-[11px] font-bold transition ${
                  filter === value
                    ? "bg-white text-emerald-800 shadow-sm"
                    : "text-[#758179] hover:text-[#334239]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length ? (
          <div className="divide-y divide-[#eef1ee]">
            {filtered.map((transaction) => (
              <div
                key={transaction.id}
                className="flex items-center gap-3 px-4 py-4 transition hover:bg-[#fafcfb] sm:gap-4 sm:px-6"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#f2f6f2] text-xl sm:size-12">
                  {transaction.type === "transfer" ? "🔁" : categoryIcon(transaction.category)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-bold text-[#27362c]">{transaction.note}</p>
                    {transaction.type === "transfer" ? <Badge tone="blue">Transfer</Badge> : null}
                  </div>
                  <p className="mt-1 truncate text-[11px] leading-5 text-[#7d8981]">
                    {transaction.category} · {transaction.wallet}
                    {transaction.toWallet ? ` → ${transaction.toWallet}` : ""}
                    <span className="hidden sm:inline"> · {transaction.member}</span>
                  </p>
                  <p className="text-[10px] text-[#98a19b] sm:hidden">{formatDate(transaction.date)}</p>
                </div>
                <div className="hidden w-40 text-right sm:block">
                  <p className="text-xs font-semibold text-[#5d6a61]">{formatDate(transaction.date)}</p>
                  <p className="mt-1 text-[10px] text-[#98a19b]">{transaction.member}</p>
                </div>
                <div className="flex w-[104px] items-center justify-end gap-1.5 text-right sm:w-36">
                  {transaction.type === "income" ? (
                    <ArrowDownLeft size={14} className="hidden text-emerald-600 sm:block" />
                  ) : transaction.type === "expense" ? (
                    <ArrowUpRight size={14} className="hidden text-rose-500 sm:block" />
                  ) : null}
                  <p
                    className={`text-sm font-extrabold tracking-[-0.025em] ${
                      transaction.type === "income"
                        ? "text-emerald-700"
                        : transaction.type === "transfer"
                          ? "text-sky-700"
                          : "text-[#29382f]"
                    }`}
                  >
                    {transaction.type === "income" ? "+" : transaction.type === "expense" ? "−" : ""}
                    {compactRupiah(transaction.amount)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="px-6 py-16 text-center">
            <span className="text-4xl">🔎</span>
            <p className="mt-3 text-sm font-bold text-[#334239]">Transaksi tidak ditemukan</p>
            <p className="mt-1 text-xs text-[#849087]">Coba kata kunci atau filter yang berbeda.</p>
          </div>
        )}

        <div className="border-t border-[#edf0ed] bg-[#fafcfb] px-5 py-3 text-center text-[11px] text-[#849087]">
          Menampilkan {filtered.length} dari {state.transactions.length} transaksi · data demo lokal
        </div>
      </Card>
    </div>
  );
}
