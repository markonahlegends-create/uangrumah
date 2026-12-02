"use client";

import { useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Download, Search, Trash2 } from "lucide-react";
import {
  categoryIcon,
  compactRupiah,
  formatDate,
  rupiah,
  transactionTotals,
  type TransactionType,
} from "@/lib/finance";
import { useFinance } from "./finance-provider";
import { Badge, Card, Dialog, EmptyState, PageHeader } from "./ui";

type Filter = "all" | TransactionType;

export function TransactionsView() {
  const { state, exportData, deleteTransaction } = useFinance();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const deleting = state.transactions.find((item) => item.id === deleteId);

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
            className="btn-secondary h-10 px-4 text-xs"
          >
            <Download size={15} /> Ekspor CSV
          </button>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Card className="relative overflow-hidden p-4">
          <span className="absolute inset-x-0 top-0 h-[2px] bg-emerald-600" />
          <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#647268]">Pemasukan</p>
          <p className="mt-1.5 text-lg font-extrabold tracking-[-0.03em] text-emerald-700">
            {compactRupiah(totals.income)}
          </p>
        </Card>
        <Card className="relative overflow-hidden p-4">
          <span className="absolute inset-x-0 top-0 h-[2px] bg-[#c39a3b]" />
          <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#647268]">Pengeluaran</p>
          <p className="mt-1.5 text-lg font-extrabold tracking-[-0.03em] text-[#26372d]">
            {compactRupiah(totals.expense)}
          </p>
          {totals.debtPayment > 0 ? (
            <p className="mt-1 text-[10px] text-[#647268]">
              + cicilan {compactRupiah(totals.debtPayment)}
            </p>
          ) : null}
        </Card>
        <Card className="relative col-span-2 overflow-hidden p-4 sm:col-span-1">
          <span className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-emerald-700 to-[#d7b75e]" />
          <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#647268]">Arus kas bersih</p>
          <p className="mt-1.5 text-lg font-extrabold tracking-[-0.03em] text-sky-700">
            {compactRupiah(totals.cashflow)}
          </p>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-[#edf0ed] p-4 sm:flex-row sm:items-center sm:p-5">
          <label className="relative flex-1">
            <span className="sr-only">Cari transaksi</span>
            <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#647268]" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari catatan, kategori, dompet, atau anggota…"
              className="field h-11 bg-[#fafcf9] pl-10 pr-4 text-sm"
            />
          </label>
          <div className="flex gap-1 overflow-x-auto rounded-xl border border-[#e4e8e0] bg-[#eff3ec] p-1">
            {([
              ["all", "Semua"],
              ["expense", "Keluar"],
              ["income", "Masuk"],
              ["transfer", "Transfer"],
              ["debt_payment", "Cicilan"],
            ] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                className={`h-8 shrink-0 rounded-lg px-3 text-[11px] font-bold transition ${
                  filter === value
                    ? "bg-[#0d4c36] text-[#f2dda0] shadow-sm"
                    : "text-[#647268] hover:text-[#334239]"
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
                className="flex items-center gap-3 px-4 py-4 transition hover:bg-[#f8faf5] sm:gap-4 sm:px-6"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl border border-[#e4e9de] bg-[#f4f7f1] text-xl sm:size-12">
                  {transaction.type === "transfer" ? "🔁" : categoryIcon(transaction.category)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-bold text-[#27362c]">{transaction.note}</p>
                    {transaction.type === "transfer" ? <Badge tone="blue">Transfer</Badge> : null}
                    {transaction.type === "debt_payment" ? <Badge tone="gold">Cicilan</Badge> : null}
                  </div>
                  <p className="mt-1 truncate text-[11px] leading-5 text-[#647268]">
                    {transaction.category} · {transaction.wallet}
                    {transaction.toWallet ? ` → ${transaction.toWallet}` : ""}
                    <span className="hidden sm:inline"> · {transaction.member}</span>
                  </p>
                  <p className="text-[10px] text-[#647268] sm:hidden">{formatDate(transaction.date)}</p>
                </div>
                <div className="hidden w-40 text-right sm:block">
                  <p className="text-xs font-semibold text-[#5d6a61]">{formatDate(transaction.date)}</p>
                  <p className="mt-1 text-[10px] text-[#647268]">{transaction.member}</p>
                </div>
                <div className="flex w-[104px] items-center justify-end gap-1.5 text-right sm:w-36">
                  {transaction.type === "income" ? (
                    <ArrowDownLeft size={14} className="hidden text-emerald-600 sm:block" />
                  ) : transaction.type === "expense" || transaction.type === "debt_payment" ? (
                    <ArrowUpRight size={14} className="hidden text-rose-500 sm:block" />
                  ) : null}
                  <p
                    className={`text-sm font-extrabold tracking-[-0.025em] ${
                      transaction.type === "income"
                        ? "text-emerald-700"
                        : transaction.type === "transfer"
                          ? "text-sky-700"
                          : transaction.type === "debt_payment"
                            ? "text-[#8f6a1c]"
                            : "text-[#29382f]"
                    }`}
                  >
                    {transaction.type === "income"
                      ? "+"
                      : transaction.type === "expense" || transaction.type === "debt_payment"
                        ? "−"
                        : ""}
                    {compactRupiah(transaction.amount)}
                  </p>
                  <button
                    type="button"
                    onClick={() => setDeleteId(transaction.id)}
                    aria-label={`Hapus transaksi ${transaction.note}`}
                    className="grid size-8 shrink-0 place-items-center rounded-full text-[#6f5a52] transition hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Search size={23} />}
            title={state.transactions.length ? "Transaksi tidak ditemukan" : "Belum ada transaksi"}
            description={
              state.transactions.length
                ? "Coba kata kunci atau filter yang berbeda."
                : "Catat pemasukan, pengeluaran, atau transfer pertama keluarga Anda melalui tombol Catat."
            }
          />
        )}

        <div className="border-t border-[#edf0ed] bg-[#fafcfb] px-5 py-3 text-center text-[11px] text-[#647268]">
          Menampilkan {filtered.length} dari {state.transactions.length} transaksi · tersinkron untuk keluarga
        </div>
      </Card>

      <Dialog
        open={Boolean(deleting)}
        onClose={() => setDeleteId(null)}
        title="Hapus transaksi?"
        description="Saldo dompet, anggaran, dan laporan akan dihitung ulang otomatis."
      >
        {deleting ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#e6e4d8] bg-[#faf9f3] p-4">
              <p className="text-sm font-bold text-[#2c3a31]">{deleting.note}</p>
              <p className="mt-1 text-[11px] text-[#647268]">
                {formatDate(deleting.date)} · {deleting.category} · {deleting.wallet}
              </p>
              <p className="mt-2 text-lg font-extrabold text-[#25352b]">{rupiah(deleting.amount)}</p>
            </div>
            {deleting.type === "debt_payment" ? (
              <p className="rounded-xl border border-[#c39a3b]/30 bg-amber-50/70 px-3 py-2.5 text-[11px] leading-5 text-[#5c4519]">
                Transaksi ini pembayaran cicilan. Sisa kewajiban dan progres
                angsuran akan dikembalikan ke kondisi sebelum pembayaran.
              </p>
            ) : null}
            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setDeleteId(null)} className="btn-secondary h-11 text-xs">
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  if (deleteId) deleteTransaction(deleteId);
                  setDeleteId(null);
                }}
                className="flex h-11 items-center justify-center gap-2 rounded-xl bg-rose-700 text-xs font-bold text-white transition hover:bg-rose-800"
              >
                <Trash2 size={15} /> Hapus
              </button>
            </div>
          </div>
        ) : null}
      </Dialog>
    </div>
  );
}
