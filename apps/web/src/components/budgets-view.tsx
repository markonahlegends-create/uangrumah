"use client";

import { useMemo, useState } from "react";
import { CalendarDays, Check, Pencil, PiggyBank, X } from "lucide-react";
import { budgetSpent, compactRupiah, rupiah } from "@/lib/finance";
import { useFinance } from "./finance-provider";
import { Badge, Card, PageHeader, ProgressBar } from "./ui";

export function BudgetsView() {
  const { state, updateBudgetLimit } = useFinance();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [limit, setLimit] = useState("");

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
  const editingBudget = budgetRows.find((budget) => budget.id === editingId);

  const openEditor = (id: string, currentLimit: number) => {
    setEditingId(id);
    setLimit(String(currentLimit));
  };

  return (
    <div>
      <PageHeader
        eyebrow="Rencana pengeluaran"
        title="Anggaran keluarga"
        description="Tetapkan batas untuk setiap kategori. Realisasi bergerak otomatis dari transaksi yang tercatat."
        action={
          <span className="flex h-10 items-center gap-2 rounded-xl border border-[#dfe6e1] bg-white px-3.5 text-xs font-bold text-[#44534a]">
            <CalendarDays size={16} className="text-emerald-700" /> 25 Nov–24 Des
          </span>
        }
      />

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
          <p className="mt-1 text-[11px] text-[#8b968f]">{Math.round((totalSpent / totalLimit) * 100)}% dari anggaran</p>
        </Card>
        <Card className="border-[#c39a3b]/30 bg-gradient-to-br from-amber-50 to-[#fbf8ee] p-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#8f6a1c]">Sisa anggaran</p>
          <p className="mt-2 text-2xl font-extrabold tracking-[-0.04em] text-[#725315]">
            {rupiah(Math.max(0, totalLimit - totalSpent))}
          </p>
          <p className="mt-1 text-[11px] text-[#8f6a1c]/70">Belum termasuk pos di luar anggaran</p>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {budgetRows.map((budget) => {
          const percentage = Math.round((budget.spent / budget.limit) * 100);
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
                  onClick={() => openEditor(budget.id, budget.limit)}
                  className="grid size-8 place-items-center rounded-full border border-transparent text-[#7b877f] transition hover:border-[#c39a3b]/40 hover:bg-amber-50 hover:text-[#8f6a1c]"
                  aria-label={`Ubah anggaran ${budget.category}`}
                >
                  <Pencil size={14} />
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
                  {remaining >= 0 ? `Sisa ${compactRupiah(remaining)}` : `Lewat ${compactRupiah(Math.abs(remaining))}`}
                </span>
                <span className="text-[#98a19b]">22 hari lagi</span>
              </div>
            </Card>
          );
        })}
      </div>

      <Card className="mt-5 flex flex-col gap-4 border-[#c39a3b]/25 bg-gradient-to-r from-[#f2f7f1] to-[#fbf7e9] p-5 sm:flex-row sm:items-center sm:p-6">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl border border-[#c39a3b]/30 bg-white text-[#9c7222] shadow-sm">
          <PiggyBank size={23} />
        </span>
        <div className="flex-1">
          <p className="text-sm font-bold text-[#24372b]">Sisihkan untuk pos tidak bulanan</p>
          <p className="mt-1 text-xs leading-5 text-[#68776d]">
            Asuransi, PBB, mudik, dan biaya sekolah tahunan bisa disiapkan sedikit demi sedikit melalui target tabungan.
          </p>
        </div>
      </Card>

      {editingBudget ? (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Tutup editor anggaran"
            className="absolute inset-0 bg-[#10251a]/45 backdrop-blur-[2px]"
            onClick={() => setEditingId(null)}
          />
          <div role="dialog" aria-modal="true" aria-labelledby="budget-dialog-title" className="relative w-full max-w-sm rounded-[26px] border border-white/70 bg-[#fbfcf9] p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Ubah anggaran</p>
                <h2 id="budget-dialog-title" className="mt-1 text-xl font-extrabold tracking-[-0.03em] text-[#1e2e24]">
                  {editingBudget.icon} {editingBudget.category}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="grid size-8 place-items-center rounded-full bg-[#f1f4f1] text-[#6e7a72]"
                aria-label="Tutup"
              >
                <X size={16} />
              </button>
            </div>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                const value = Number(limit.replace(/\D/g, ""));
                if (value > 0) {
                  updateBudgetLimit(editingBudget.id, value);
                  setEditingId(null);
                }
              }}
            >
              <label htmlFor="budget-limit" className="mt-6 block text-xs font-bold text-[#5c6960]">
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
                  className="h-14 min-w-0 flex-1 bg-transparent px-2 text-xl font-extrabold outline-none"
                />
              </div>
              <p className="mt-2 text-[11px] text-[#89948d]">
                Realisasi saat ini {rupiah(editingBudget.spent)}.
              </p>
              <button
                type="submit"
                className="btn-primary mt-5 h-12 w-full text-sm"
              >
                <Check size={17} /> Simpan anggaran
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
