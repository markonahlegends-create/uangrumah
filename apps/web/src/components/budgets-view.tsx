"use client";

import { useMemo, useState } from "react";
import { CalendarDays, Check, Pencil, PiggyBank, Plus, Trash2 } from "lucide-react";
import { budgetSpent, categories, compactRupiah, rupiah } from "@/lib/finance";
import { useFinance } from "./finance-provider";
import {
  Badge,
  Card,
  Dialog,
  EmptyState,
  PageHeader,
  ProgressBar,
} from "./ui";

const monthNames = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

function currentPeriodLabel() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const lastDay = new Date(year, month + 1, 0).getDate();
  return `${now.getDate()} ${monthNames[month]} – ${lastDay} ${monthNames[month]} ${year}`;
}

const budgetCategories = categories.filter(
  (category) =>
    !["Gaji", "Freelance", "Pembayaran utang", "Lainnya"].includes(category.name),
);

export function BudgetsView() {
  const { state, saveBudget, deleteBudget, clearBudgets, notify } = useFinance();
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [category, setCategory] = useState(budgetCategories[0]?.name ?? "Belanja");
  const [icon, setIcon] = useState(budgetCategories[0]?.icon ?? "🛒");
  const [limit, setLimit] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const budgetRows = useMemo(
    () =>
      state.budgets.map((budget) => ({
        ...budget,
        spent: budgetSpent(state.transactions, budget.category),
      })),
    [state.budgets, state.transactions],
  );

  const totalLimit = budgetRows.reduce((sum, budget) => sum + budget.limit, 0);
  const totalSpent = budgetRows.reduce((sum, budget) => sum + budget.spent, 0);
  const totalPercentage = totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0;
  const deletingBudget = state.budgets.find((budget) => budget.id === deleteId);

  const openEditor = (id?: string) => {
    const budget = id ? state.budgets.find((item) => item.id === id) : null;
    setEditingId(budget?.id ?? null);
    setCategory(budget?.category ?? budgetCategories[0]?.name ?? "Belanja");
    setIcon(budget?.icon ?? budgetCategories[0]?.icon ?? "🛒");
    setLimit(budget ? String(budget.limit) : "");
    setEditorOpen(true);
  };

  const submitBudget = (event: React.FormEvent) => {
    event.preventDefault();
    const value = Number(limit.replace(/\D/g, ""));
    if (!category || value <= 0) {
      notify("Pilih kategori dan isi limit lebih dari nol");
      return;
    }
    saveBudget({ id: editingId ?? undefined, category, icon, limit: value });
    setEditorOpen(false);
  };

  return (
    <div>
      <PageHeader
        eyebrow="Rencana pengeluaran"
        title="Anggaran keluarga"
        description="Tetapkan batas untuk setiap kategori. Realisasi bergerak otomatis dari transaksi yang tercatat."
        action={
          <div className="flex flex-wrap gap-2">
            <span className="flex h-10 items-center gap-2 rounded-xl border border-[#dfe6e1] bg-white px-3.5 text-xs font-bold text-[#44534a]">
              <CalendarDays size={16} className="text-emerald-700" /> {currentPeriodLabel()}
            </span>
            <button type="button" onClick={() => openEditor()} className="btn-primary h-10 px-4 text-xs">
              <Plus size={16} /> Tambah anggaran
            </button>
          </div>
        }
      />

      <Card className="mb-5 flex items-start gap-3 border-[#c39a3b]/30 bg-gradient-to-r from-amber-50/80 to-[#fffdf6] p-4 sm:p-5">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-[#c39a3b]/30 bg-white text-[#9c7222]">
          <PiggyBank size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-extrabold text-[#5c4519]">
            Total anggaran bukan saldo dan bukan angka wajib
          </p>
          <p className="mt-1 text-xs leading-5 text-[#7b673b]">
            Angka di beranda adalah jumlah seluruh limit kategori. Ubah atau hapus
            setiap anggaran di bawah ini; jika tidak dipakai, hapus semua agar mulai dari nol.
          </p>
        </div>
        {state.budgets.length > 0 ? (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="hidden h-9 shrink-0 items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 text-[11px] font-bold text-rose-700 transition hover:bg-rose-50 sm:flex"
          >
            <Trash2 size={14} /> Hapus semua
          </button>
        ) : null}
      </Card>

      <div className="mb-5 grid gap-4 md:grid-cols-3">
        <Card className="relative overflow-hidden p-5">
          <span className="absolute inset-x-0 top-0 h-[3px] bg-emerald-700" />
          <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#78857c]">Total anggaran</p>
          <p className="mt-2 text-2xl font-extrabold tracking-[-0.04em] text-[#1d2d23]">{rupiah(totalLimit)}</p>
          <p className="mt-1 text-[11px] text-[#8b968f]">{state.budgets.length} kategori aktif</p>
        </Card>
        <Card className="relative overflow-hidden p-5">
          <span className="absolute inset-x-0 top-0 h-[3px] bg-[#c39a3b]" />
          <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#78857c]">Sudah digunakan</p>
          <p className="mt-2 text-2xl font-extrabold tracking-[-0.04em] text-[#1d2d23]">{rupiah(totalSpent)}</p>
          <p className="mt-1 text-[11px] text-[#8b968f]">{totalPercentage}% dari anggaran</p>
        </Card>
        <Card className="border-[#c39a3b]/30 bg-gradient-to-br from-amber-50 to-[#fbf8ee] p-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#8f6a1c]">Sisa anggaran</p>
          <p className="mt-2 text-2xl font-extrabold tracking-[-0.04em] text-[#725315]">
            {rupiah(Math.max(0, totalLimit - totalSpent))}
          </p>
          <p className="mt-1 text-[11px] text-[#8f6a1c]/70">Tidak termasuk pos di luar anggaran</p>
        </Card>
      </div>

      {budgetRows.length === 0 ? (
        <Card>
          <EmptyState
            icon={<PiggyBank size={24} />}
            title="Belum ada anggaran"
            description="Mulai dari nol. Tambahkan kategori yang benar-benar ingin dipantau, tanpa nominal contoh yang membingungkan."
          />
          <div className="-mt-5 pb-8 text-center">
            <button type="button" onClick={() => openEditor()} className="btn-gold h-11 px-5 text-xs">
              <Plus size={16} /> Buat anggaran pertama
            </button>
          </div>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {budgetRows.map((budget) => {
              const percentage = budget.limit > 0 ? Math.round((budget.spent / budget.limit) * 100) : 0;
              const remaining = budget.limit - budget.spent;
              const tone = percentage >= 100 ? "red" : percentage >= 80 ? "amber" : "green";
              return (
                <Card key={budget.id} className="p-5">
                  <div className="flex items-start gap-3">
                    <span className="grid size-11 place-items-center rounded-2xl border border-[#e4e9de] bg-[#f4f7f1] text-xl">
                      {budget.icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-[#29382f]">{budget.category}</p>
                      <p className="mt-1 text-[11px] text-[#849087]">Limit {compactRupiah(budget.limit)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openEditor(budget.id)}
                      className="grid size-8 place-items-center rounded-full border border-transparent text-[#7b877f] transition hover:border-[#c39a3b]/40 hover:bg-amber-50 hover:text-[#8f6a1c]"
                      aria-label={`Ubah anggaran ${budget.category}`}
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteId(budget.id)}
                      className="grid size-8 place-items-center rounded-full border border-transparent text-[#9a827b] transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                      aria-label={`Hapus anggaran ${budget.category}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <div className="mt-5 flex items-end justify-between">
                    <div>
                      <p className="text-[11px] font-semibold text-[#8a958e]">Terpakai</p>
                      <p className="mt-1 text-xl font-extrabold tracking-[-0.035em] text-[#213128]">
                        {compactRupiah(budget.spent)}
                      </p>
                    </div>
                    <Badge tone={tone}>{percentage}%</Badge>
                  </div>
                  <ProgressBar value={budget.spent} max={budget.limit} tone={tone} className="mt-3 h-2.5" />
                  <div className="mt-3 flex items-center justify-between text-[11px]">
                    <span className={remaining >= 0 ? "text-[#7a867e]" : "font-bold text-rose-600"}>
                      {remaining >= 0
                        ? `Sisa ${compactRupiah(remaining)}`
                        : `Lewat ${compactRupiah(Math.abs(remaining))}`}
                    </span>
                    <span className="text-[#98a19b]">Periode berjalan</span>
                  </div>
                </Card>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50/60 text-xs font-bold text-rose-700 transition hover:bg-rose-50 sm:hidden"
          >
            <Trash2 size={15} /> Hapus semua anggaran
          </button>
        </>
      )}

      <Dialog
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editingId ? "Ubah anggaran" : "Tambah anggaran"}
        description="Pilih kategori dan tentukan batas pengeluaran untuk periode berjalan."
      >
        <form onSubmit={submitBudget}>
          <label htmlFor="budget-category" className="text-xs font-bold text-[#56635b]">
            Kategori
          </label>
          <select
            id="budget-category"
            value={category}
            onChange={(event) => {
              const selected = categories.find((item) => item.name === event.target.value);
              setCategory(event.target.value);
              setIcon(selected?.icon ?? "✨");
            }}
            className="field mt-2 h-12 px-3 text-sm font-semibold"
          >
            {budgetCategories.map((item) => (
              <option key={item.name} value={item.name}>
                {item.icon} {item.name}
              </option>
            ))}
            {editingId && !budgetCategories.some((item) => item.name === category) ? (
              <option value={category}>{icon} {category}</option>
            ) : null}
          </select>

          <label htmlFor="budget-limit" className="mt-5 block text-xs font-bold text-[#5c6960]">
            Limit per periode
          </label>
          <div className="mt-2 flex items-center rounded-2xl border border-[#dce3da] bg-white px-4 focus-within:border-[#4b9370] focus-within:ring-[3px] focus-within:ring-emerald-700/10">
            <span className="font-bold text-[#77847b]">Rp</span>
            <input
              id="budget-limit"
              autoFocus
              inputMode="numeric"
              value={limit ? new Intl.NumberFormat("id-ID").format(Number(limit.replace(/\D/g, ""))) : ""}
              onChange={(event) => setLimit(event.target.value.replace(/\D/g, "").slice(0, 12))}
              placeholder="0"
              className="h-14 min-w-0 flex-1 bg-transparent px-2 text-xl font-extrabold outline-none"
            />
          </div>
          <p className="mt-2 text-[11px] leading-5 text-[#89948d]">
            Realisasi dihitung dari transaksi pengeluaran dengan kategori yang sama. Cicilan utang tidak ikut mengurangi anggaran.
          </p>
          <button type="submit" className="btn-primary mt-5 h-12 w-full text-sm">
            <Check size={17} /> Simpan anggaran
          </button>
        </form>
      </Dialog>

      <Dialog
        open={Boolean(deletingBudget)}
        onClose={() => setDeleteId(null)}
        title="Hapus anggaran?"
        description="Transaksi yang sudah tercatat tidak akan dihapus."
      >
        <p className="text-sm leading-6 text-[#5f6d64]">
          Anggaran <strong>{deletingBudget?.category}</strong> akan dihapus dari beranda dan laporan anggaran.
        </p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button type="button" onClick={() => setDeleteId(null)} className="btn-secondary h-11 text-xs">
            Batal
          </button>
          <button
            type="button"
            onClick={() => {
              if (deleteId) deleteBudget(deleteId);
              setDeleteId(null);
            }}
            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-rose-700 text-xs font-bold text-white transition hover:bg-rose-800"
          >
            <Trash2 size={15} /> Hapus
          </button>
        </div>
      </Dialog>

      <Dialog
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        title="Hapus semua anggaran?"
        description="Cocok untuk menghilangkan seluruh nominal contoh dan mulai dari nol."
      >
        <p className="text-sm leading-6 text-[#5f6d64]">
          Seluruh limit kategori akan dihapus, termasuk total <strong>{rupiah(totalLimit)}</strong>.
          Transaksi dan saldo dompet tetap utuh.
        </p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button type="button" onClick={() => setConfirmClear(false)} className="btn-secondary h-11 text-xs">
            Batal
          </button>
          <button
            type="button"
            onClick={() => {
              clearBudgets();
              setConfirmClear(false);
            }}
            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-rose-700 text-xs font-bold text-white transition hover:bg-rose-800"
          >
            <Trash2 size={15} /> Hapus semua
          </button>
        </div>
      </Dialog>
    </div>
  );
}