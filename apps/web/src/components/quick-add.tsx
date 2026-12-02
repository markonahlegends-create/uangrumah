"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, ChevronDown, WalletCards, X } from "lucide-react";
import { categories, type TransactionType } from "@/lib/finance";
import { useFinance } from "./finance-provider";
import { cn } from "./ui";

const DEFAULT_DATE = "2026-12-02";

export function QuickAdd({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { state, addTransaction } = useFinance();
  const amountRef = useRef<HTMLInputElement>(null);
  const [type, setType] = useState<TransactionType>("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Belanja");
  const [wallet, setWallet] = useState("BCA");
  const [toWallet, setToWallet] = useState("GoPay");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(DEFAULT_DATE);
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => amountRef.current?.focus(), 100);
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = "";
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [open, onClose]);

  const visibleCategories = useMemo(() => {
    if (type === "income") {
      return categories.filter((item) =>
        ["Gaji", "Freelance", "Lainnya"].includes(item.name),
      );
    }
    return categories.filter((item) => !["Gaji", "Freelance"].includes(item.name));
  }, [type]);

  if (!open) return null;

  const numericAmount = Number(amount.replaceAll(".", "")) || 0;
  const invalid =
    numericAmount <= 0 ||
    (type === "transfer" && (!toWallet || toWallet === wallet)) ||
    (type !== "transfer" && !category);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (invalid) return;

    addTransaction({
      type,
      amount: numericAmount,
      category: type === "transfer" ? "Transfer" : category,
      wallet,
      toWallet: type === "transfer" ? toWallet : undefined,
      note: note.trim() || (type === "transfer" ? "Transfer antar-dompet" : category),
      date,
    });
    setAmount("");
    setNote("");
    setShowDetails(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-5">
      <button
        type="button"
        aria-label="Tutup form transaksi"
        className="absolute inset-0 bg-[#10251a]/45 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-add-title"
        className="relative max-h-[94vh] w-full overflow-y-auto rounded-t-[28px] bg-white shadow-2xl sm:max-w-[520px] sm:rounded-[28px]"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#edf0ed] bg-white/95 px-5 py-4 backdrop-blur sm:px-6">
          <div>
            <h2 id="quick-add-title" className="text-lg font-bold tracking-[-0.02em] text-[#18251d]">
              Catat transaksi
            </h2>
            <p className="mt-0.5 text-xs text-[#78837d]">Cepat, simpel, dan tersinkron ke server rumah.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="grid size-9 place-items-center rounded-full bg-[#f2f5f2] text-[#637068] transition hover:bg-[#e8ede9]"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={submit} className="p-5 sm:p-6">
          <div className="grid grid-cols-3 gap-1 rounded-2xl bg-[#f1f4f1] p-1">
            {([
              ["expense", "Pengeluaran"],
              ["income", "Pemasukan"],
              ["transfer", "Transfer"],
            ] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => {
                  setType(value);
                  if (value === "income") setCategory("Gaji");
                  if (value === "expense") setCategory("Belanja");
                }}
                className={cn(
                  "rounded-xl px-2 py-2.5 text-xs font-bold transition",
                  type === value
                    ? "bg-white text-emerald-800 shadow-sm"
                    : "text-[#758078] hover:text-[#35433a]",
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="py-7 text-center">
            <label htmlFor="amount" className="text-xs font-semibold text-[#7b867f]">
              Nominal
            </label>
            <div className="mt-2 flex items-center justify-center gap-2">
              <span className="text-2xl font-bold text-[#7e8a82]">Rp</span>
              <input
                ref={amountRef}
                id="amount"
                inputMode="numeric"
                autoComplete="off"
                placeholder="0"
                value={amount ? new Intl.NumberFormat("id-ID").format(numericAmount) : ""}
                onChange={(event) => {
                  const digits = event.target.value.replace(/\D/g, "").slice(0, 15);
                  setAmount(digits);
                }}
                className="w-full max-w-[300px] bg-transparent text-center text-[42px] font-bold tracking-[-0.05em] text-[#17251c] outline-none placeholder:text-[#d5dcd7]"
              />
            </div>
          </div>

          {type !== "transfer" ? (
            <fieldset>
              <legend className="mb-3 text-xs font-bold text-[#56635b]">Kategori</legend>
              <div className="grid grid-cols-4 gap-2">
                {visibleCategories.map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => setCategory(item.name)}
                    className={cn(
                      "flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-2xl border px-1.5 text-center transition",
                      category === item.name
                        ? "border-emerald-600 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-600"
                        : "border-[#e6ebe7] bg-white text-[#657169] hover:border-emerald-200 hover:bg-emerald-50/40",
                    )}
                  >
                    <span className="text-xl" aria-hidden="true">{item.icon}</span>
                    <span className="text-[10px] font-bold leading-tight">{item.name}</span>
                  </button>
                ))}
              </div>
            </fieldset>
          ) : null}

          <div className={cn("grid gap-3", type === "transfer" ? "grid-cols-2" : "grid-cols-1")}>
            <label className="block">
              <span className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#56635b]">
                <WalletCards size={14} />
                {type === "transfer" ? "Dari dompet" : type === "income" ? "Masuk ke" : "Sumber dana"}
              </span>
              <select
                value={wallet}
                onChange={(event) => setWallet(event.target.value)}
                className="h-12 w-full rounded-xl border border-[#dfe6e1] bg-white px-3 text-sm font-semibold text-[#2c3930] outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              >
                {state.wallets.map((item) => (
                  <option key={item.id} value={item.name}>{item.name}</option>
                ))}
              </select>
            </label>

            {type === "transfer" ? (
              <label className="block">
                <span className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#56635b]">
                  <WalletCards size={14} /> Ke dompet
                </span>
                <select
                  value={toWallet}
                  onChange={(event) => setToWallet(event.target.value)}
                  className="h-12 w-full rounded-xl border border-[#dfe6e1] bg-white px-3 text-sm font-semibold text-[#2c3930] outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                >
                  {state.wallets.map((item) => (
                    <option key={item.id} value={item.name}>{item.name}</option>
                  ))}
                </select>
              </label>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => setShowDetails((value) => !value)}
            className="mt-4 flex w-full items-center justify-center gap-1.5 py-2 text-xs font-bold text-[#67746b]"
          >
            {showDetails ? "Sembunyikan detail" : "Tambah catatan & tanggal"}
            <ChevronDown size={14} className={cn("transition", showDetails && "rotate-180")} />
          </button>

          {showDetails ? (
            <div className="mt-2 grid gap-3 rounded-2xl bg-[#f7f9f7] p-4">
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold text-[#5c6960]">Catatan</span>
                <input
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="Contoh: belanja di pasar"
                  className="h-11 w-full rounded-xl border border-[#dfe6e1] bg-white px-3 text-sm outline-none focus:border-emerald-600"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#5c6960]">
                  <CalendarDays size={14} /> Tanggal transaksi
                </span>
                <input
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  className="h-11 w-full rounded-xl border border-[#dfe6e1] bg-white px-3 text-sm outline-none focus:border-emerald-600"
                />
              </label>
            </div>
          ) : null}

          <button
            type="submit"
            disabled={invalid}
            className="mt-5 h-[52px] w-full rounded-2xl bg-[#176b4b] text-sm font-bold text-white shadow-lg shadow-emerald-900/15 transition hover:bg-[#11573c] disabled:cursor-not-allowed disabled:bg-[#bdc7c0] disabled:shadow-none"
          >
            Simpan transaksi
          </button>
          <p className="mt-3 text-center text-[11px] leading-5 text-[#89928c]">
            Tersimpan lokal lebih dulu, lalu disinkronkan otomatis ke server rumah.
          </p>
        </form>
      </div>
    </div>
  );
}