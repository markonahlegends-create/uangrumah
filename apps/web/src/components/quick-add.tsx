"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, ChevronDown, WalletCards, X } from "lucide-react";
import { categories, type TransactionType } from "@/lib/finance";
import { useFinance } from "./finance-provider";
import { cn } from "./ui";

const todayValue = () => new Date().toISOString().slice(0, 10);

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
  const [walletId, setWalletId] = useState("");
  const [toWalletId, setToWalletId] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(todayValue);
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

  const walletNames = state.wallets.map((item) => item.name);
  const wallet = walletNames.includes(walletId) ? walletId : (walletNames[0] ?? "");
  const toWallet =
    walletNames.includes(toWalletId) && toWalletId !== wallet
      ? toWalletId
      : (walletNames.find((item) => item !== wallet) ?? "");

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
        className="absolute inset-0 bg-[#031b13]/55 backdrop-blur-[3px]"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-add-title"
        className="relative max-h-[94dvh] w-full overflow-y-auto rounded-t-[28px] border border-white/60 bg-[#fbfcf9] shadow-[0_30px_90px_-20px_rgba(3,27,19,0.6)] sm:max-w-[520px] sm:rounded-[26px]"
      >
        <div className="sticky top-0 z-10 border-b border-[#e4e9e0] bg-[#fbfcf9]/95 px-5 py-4 backdrop-blur-xl sm:px-6">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#d7dcd4] sm:hidden" />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[9px] font-extrabold uppercase tracking-[0.17em] text-[#9c7222]">Pencatatan cepat</p>
              <h2 id="quick-add-title" className="mt-1 text-lg font-extrabold tracking-[-0.03em] text-[#153528]">
                Catat transaksi
              </h2>
              <p className="mt-0.5 text-[11px] text-[#7a877e]">Nominal, kategori, simpan. Kurang dari 10 detik.</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="grid size-9 place-items-center rounded-full border border-[#e0e5dd] bg-white text-[#637068] transition hover:border-[#c39a3b] hover:text-[#8f6a1c]"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <form onSubmit={submit} className="p-5 sm:p-6">
          <div className="grid grid-cols-3 gap-1 rounded-2xl border border-[#e3e8df] bg-[#eef2eb] p-1">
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
                    ? "bg-[#0d4c36] text-[#f2dda0] shadow-md"
                    : "text-[#708076] hover:text-[#234638]",
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="py-7 text-center">
            <label htmlFor="amount" className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-[#9c7222]">
              Nominal transaksi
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
                        ? "border-[#b78b31] bg-amber-50 text-[#6f5117] ring-1 ring-[#c39a3b] shadow-sm"
                        : "border-[#e2e7de] bg-white text-[#657169] hover:border-emerald-300 hover:bg-emerald-50/40",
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
                onChange={(event) => setWalletId(event.target.value)}
                className="field h-12 px-3 text-sm font-semibold"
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
                  onChange={(event) => setToWalletId(event.target.value)}
                  className="field h-12 px-3 text-sm font-semibold"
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
            className="mt-4 flex w-full items-center justify-center gap-1.5 py-2 text-xs font-bold text-[#8f6a1c]"
          >
            {showDetails ? "Sembunyikan detail" : "Tambah catatan & tanggal"}
            <ChevronDown size={14} className={cn("transition", showDetails && "rotate-180")} />
          </button>

          {showDetails ? (
            <div className="mt-2 grid gap-3 rounded-2xl border border-[#e3e8df] bg-[#f3f6f1] p-4">
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold text-[#5c6960]">Catatan</span>
                <input
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="Contoh: belanja di pasar"
                  className="field h-11 px-3 text-sm"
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
                  className="field h-11 px-3 text-sm"
                />
              </label>
            </div>
          ) : null}

          <button
            type="submit"
            disabled={invalid}
            className="btn-gold mt-5 h-[52px] w-full text-sm"
          >
            Simpan transaksi
          </button>
          <p className="mt-3 text-center text-[11px] leading-5 text-[#89928c]">
            Tersimpan lokal lebih dulu, lalu disinkronkan otomatis ke cloud.
          </p>
        </form>
      </div>
    </div>
  );
}