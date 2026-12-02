"use client";

import { useMemo, useState } from "react";
import {
  CalendarDays,
  Check,
  CreditCard,
  HandCoins,
  Pencil,
  Plus,
  Trash2,
  WalletCards,
} from "lucide-react";
import {
  debtMonthlyAmount,
  debtRemaining,
  formatDate,
  rupiah,
  type Debt,
  type DebtLoanType,
} from "@/lib/finance";
import { useFinance } from "./finance-provider";
import { Badge, Card, Dialog, EmptyState, ProgressBar, SectionTitle } from "./ui";

type DebtFormState = {
  id?: string;
  name: string;
  party: string;
  kind: "debt" | "receivable";
  scheme: "installment" | "flexible";
  installmentAmount: string;
  tenorMonths: string;
  total: string;
  paid: string;
  dueDate: string;
  note: string;
  loanType: DebtLoanType;
};

const loanTypeLabels: Record<DebtLoanType, string> = {
  cash: "Pinjaman dana tunai",
  goods: "Kredit barang",
  ewallet: "Pinjaman e-wallet/paylater",
  personal: "Utang pribadi",
  other: "Kewajiban lainnya",
};

const today = () => new Date().toISOString().slice(0, 10);
const digits = (value: string) => value.replace(/\D/g, "");
const numeric = (value: string) => Number(digits(value)) || 0;

const emptyForm = (): DebtFormState => ({
  name: "",
  party: "",
  kind: "debt",
  scheme: "installment",
  installmentAmount: "",
  tenorMonths: "12",
  total: "",
  paid: "0",
  dueDate: today(),
  note: "",
  loanType: "cash",
});

function formFromDebt(debt: Debt): DebtFormState {
  const fixed = Boolean(debt.installmentAmount);
  return {
    id: debt.id,
    name: debt.name,
    party: debt.party,
    kind: debt.kind,
    scheme: fixed ? "installment" : "flexible",
    installmentAmount: debt.installmentAmount ? String(debt.installmentAmount) : "",
    tenorMonths: debt.tenorMonths ? String(debt.tenorMonths) : "12",
    total: String(debt.total),
    paid: String(debt.paid),
    dueDate: debt.dueDate.slice(0, 10),
    note: debt.note ?? "",
    loanType: debt.loanType ?? "other",
  };
}

export function DebtsView() {
  const { state, saveDebt, deleteDebt, payDebt, notify } = useFinance();
  const [form, setForm] = useState<DebtFormState>(emptyForm);
  const [editorOpen, setEditorOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentWallet, setPaymentWallet] = useState("");
  const [paymentDate, setPaymentDate] = useState(today());
  const [paymentNote, setPaymentNote] = useState("");

  const activeDebts = state.debts.filter(
    (debt) => debt.kind === "debt" && debtRemaining(debt) > 0,
  );
  const totalRemaining = activeDebts.reduce(
    (sum, debt) => sum + debtRemaining(debt),
    0,
  );
  const monthlyObligation = activeDebts.reduce(
    (sum, debt) =>
      debt.installmentAmount ? sum + debtMonthlyAmount(debt) : sum,
    0,
  );
  const totalPaid = state.debts
    .filter((debt) => debt.kind === "debt")
    .reduce((sum, debt) => sum + debt.paid, 0);
  const payingDebt = state.debts.find((debt) => debt.id === payingId);
  const deletingDebt = state.debts.find((debt) => debt.id === deleteId);

  const groups = useMemo(
    () => [
      { kind: "debt" as const, title: "Utang & cicilan kita", items: state.debts.filter((debt) => debt.kind === "debt") },
      { kind: "receivable" as const, title: "Piutang kita", items: state.debts.filter((debt) => debt.kind === "receivable") },
    ],
    [state.debts],
  );

  const openEditor = (debt?: Debt) => {
    setForm(debt ? formFromDebt(debt) : emptyForm());
    setEditorOpen(true);
  };

  const updateInstallment = (value: string) => {
    const amount = digits(value);
    const tenor = numeric(form.tenorMonths);
    setForm((current) => ({
      ...current,
      installmentAmount: amount,
      total:
        current.scheme === "installment" && tenor > 0
          ? String(numeric(amount) * tenor)
          : current.total,
    }));
  };

  const updateTenor = (value: string) => {
    const tenor = digits(value);
    setForm((current) => ({
      ...current,
      tenorMonths: tenor,
      total:
        current.scheme === "installment" && numeric(current.installmentAmount) > 0
          ? String(numeric(current.installmentAmount) * numeric(tenor))
          : current.total,
    }));
  };

  const submitDebt = (event: React.FormEvent) => {
    event.preventDefault();
    const total = numeric(form.total);
    const paid = numeric(form.paid);
    if (!form.name.trim() || !form.party.trim()) {
      notify("Nama cicilan dan pihak pemberi pinjaman wajib diisi");
      return;
    }
    if (total <= 0) {
      notify("Total kewajiban harus lebih dari nol");
      return;
    }
    if (paid < 0 || paid > total) {
      notify("Jumlah sudah dibayar harus antara nol dan total kewajiban");
      return;
    }
    if (form.scheme === "installment") {
      if (numeric(form.installmentAmount) <= 0 || numeric(form.tenorMonths) <= 0) {
        notify("Isi nominal cicilan dan tenor dengan benar");
        return;
      }
    }

    saveDebt({
      id: form.id,
      name: form.name,
      party: form.party,
      kind: form.kind,
      total,
      paid,
      dueDate: form.dueDate,
      installmentAmount:
        form.scheme === "installment" ? numeric(form.installmentAmount) : undefined,
      tenorMonths:
        form.scheme === "installment" ? numeric(form.tenorMonths) : undefined,
      note: form.note,
      loanType: form.loanType,
    });
    setEditorOpen(false);
  };

  const openPayment = (debt: Debt) => {
    setPayingId(debt.id);
    setPaymentAmount(String(debtMonthlyAmount(debt)));
    setPaymentWallet(state.wallets[0]?.name ?? "");
    setPaymentDate(today());
    setPaymentNote("");
  };

  const submitPayment = (event: React.FormEvent) => {
    event.preventDefault();
    if (!payingDebt) return;
    payDebt(payingDebt.id, {
      amount: numeric(paymentAmount),
      wallet: paymentWallet,
      date: paymentDate,
      note: paymentNote,
    });
    setPayingId(null);
  };

  return (
    <div>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-2xl text-xs leading-5 text-[#647268]">
          Pencatatan cicilan memisahkan <strong>kewajiban</strong> dari <strong>arus kas</strong>.
          Saat membayar, saldo dompet berkurang dan sisa utang berkurang—tanpa membuat utang baru.
        </p>
        <button
          type="button"
          onClick={() => openEditor()}
          className="btn-primary h-11 shrink-0 px-5 text-xs"
        >
          <Plus size={16} /> Catat utang/cicilan
        </button>
      </div>

      <div className="mb-5 grid gap-4 md:grid-cols-3">
        <Card className="relative overflow-hidden border-[#c39a3b]/25 bg-[#0a4230] p-5 text-white">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_95%_0%,rgba(215,183,94,0.2),transparent_18rem)]" />
          <div className="relative">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#e2c777]">
              Sisa kewajiban
            </p>
            <p className="mt-2 text-[27px] font-extrabold tracking-[-0.04em]">
              {rupiah(totalRemaining)}
            </p>
            <p className="mt-1 text-[11px] text-emerald-50/75">
              {activeDebts.length} utang/cicilan aktif
            </p>
          </div>
        </Card>
        <Card className="relative overflow-hidden p-5">
          <span className="absolute inset-x-0 top-0 h-[3px] bg-[#c39a3b]" />
          <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#647268]">
            Kewajiban bulan berjalan
          </p>
          <p className="mt-2 text-2xl font-extrabold tracking-[-0.04em] text-[#213329]">
            {rupiah(monthlyObligation)}
          </p>
          <p className="mt-1 text-[11px] text-[#647268]">
            Jumlah cicilan tetap yang belum lunas
          </p>
        </Card>
        <Card className="relative overflow-hidden p-5">
          <span className="absolute inset-x-0 top-0 h-[3px] bg-emerald-700" />
          <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#647268]">
            Sudah dibayar
          </p>
          <p className="mt-2 text-2xl font-extrabold tracking-[-0.04em] text-emerald-800">
            {rupiah(totalPaid)}
          </p>
          <p className="mt-1 text-[11px] text-[#647268]">
            Akumulasi pembayaran tercatat
          </p>
        </Card>
      </div>

      {state.debts.length === 0 ? (
        <Card>
          <EmptyState
            icon={<CreditCard size={24} />}
            title="Belum ada utang atau cicilan"
            description="Catat pinjaman, cicilan barang, paylater, atau utang keluarga. Pisahkan cicilan tetap dan utang fleksibel."
          />
          <div className="-mt-5 pb-8 text-center">
            <button type="button" onClick={() => openEditor()} className="btn-gold h-11 px-5 text-xs">
              <Plus size={16} /> Tambah data pertama
            </button>
          </div>
        </Card>
      ) : (
        <div className="space-y-7">
          {groups.map((group) =>
            group.items.length > 0 ? (
              <section key={group.kind}>
                <SectionTitle
                  title={group.title}
                  description={
                    group.kind === "debt"
                      ? "Kewajiban keluarga kepada pihak lain"
                      : "Dana yang akan diterima kembali"
                  }
                />
                <div className="mt-3 grid gap-4 lg:grid-cols-2">
                  {group.items.map((debt) => {
                    const remaining = debtRemaining(debt);
                    const percentage =
                      debt.total > 0 ? Math.round((debt.paid / debt.total) * 100) : 0;
                    const paidInstallments =
                      debt.paidInstallments ??
                      (debt.installmentAmount
                        ? Math.floor(debt.paid / debt.installmentAmount)
                        : 0);
                    const settled = remaining <= 0;
                    return (
                      <Card key={debt.id} className="p-5">
                        <div className="flex items-start gap-3">
                          <span className="grid size-11 shrink-0 place-items-center rounded-2xl border border-[#e3dfcf] bg-[#faf6e9] text-[#94701f]">
                            {debt.kind === "debt" ? <CreditCard size={20} /> : <HandCoins size={20} />}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-extrabold text-[#29382f]">{debt.name}</p>
                              {settled ? (
                                <Badge tone="green">Lunas</Badge>
                              ) : debt.installmentAmount ? (
                                <Badge tone="gold">Cicilan tetap</Badge>
                              ) : (
                                <Badge tone="neutral">Fleksibel</Badge>
                              )}
                            </div>
                            <p className="mt-1 text-[11px] text-[#647268]">
                              {debt.party} · jatuh tempo {formatDate(debt.dueDate)}
                            </p>
                            {debt.loanType ? (
                              <p className="mt-1 text-[10px] font-semibold text-[#94701f]">
                                {loanTypeLabels[debt.loanType]}
                              </p>
                            ) : null}
                          </div>
                          <button
                            type="button"
                            onClick={() => openEditor(debt)}
                            className="grid size-8 place-items-center rounded-full text-[#647268] transition hover:bg-amber-50 hover:text-[#8f6a1c]"
                            aria-label={`Ubah ${debt.name}`}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteId(debt.id)}
                            className="grid size-8 place-items-center rounded-full text-[#6f5a52] transition hover:bg-rose-50 hover:text-rose-700"
                            aria-label={`Hapus ${debt.name}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>

                        <div className="mt-5 flex items-end justify-between gap-3">
                          <div>
                            <p className="text-[10px] font-semibold text-[#647268]">
                              {debt.kind === "debt" ? "Sisa kewajiban" : "Sisa piutang"}
                            </p>
                            <p className="mt-1 text-xl font-extrabold tracking-[-0.035em] text-[#213128]">
                              {rupiah(remaining)}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-[10px] text-[#647268]">Total</p>
                            <p className="mt-1 text-xs font-bold text-[#536259]">{rupiah(debt.total)}</p>
                          </div>
                        </div>
                        <ProgressBar
                          value={debt.paid}
                          max={debt.total}
                          tone={settled ? "green" : "amber"}
                          className="mt-3 h-2.5"
                        />
                        <div className="mt-2.5 flex items-center justify-between text-[10px] text-[#647268]">
                          <span>{percentage}% terbayar</span>
                          <span>
                            {debt.installmentAmount
                              ? `${paidInstallments}/${debt.tenorMonths ?? "–"} cicilan`
                              : `Dibayar ${rupiah(debt.paid)}`}
                          </span>
                        </div>

                        {debt.installmentAmount ? (
                          <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#e6e4d8] bg-[#faf9f3] px-3 py-2.5 text-[11px] text-[#6f664d]">
                            <CalendarDays size={14} className="shrink-0 text-[#8a6a1f]" />
                            <span>
                              Cicilan <strong>{rupiah(debt.installmentAmount)}</strong>/bulan
                              {debt.tenorMonths ? ` selama ${debt.tenorMonths} bulan` : ""}
                            </span>
                          </div>
                        ) : null}

                        {debt.kind === "debt" && !settled ? (
                          <button
                            type="button"
                            onClick={() => openPayment(debt)}
                            className="btn-primary mt-4 h-10 w-full text-xs"
                          >
                            <WalletCards size={15} />
                            {debt.installmentAmount
                              ? `Bayar cicilan ${rupiah(debtMonthlyAmount(debt))}`
                              : "Catat pembayaran"}
                          </button>
                        ) : null}
                      </Card>
                    );
                  })}
                </div>
              </section>
            ) : null,
          )}
        </div>
      )}

      <Dialog
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={form.id ? "Ubah utang/cicilan" : "Catat utang/cicilan"}
        description="Pisahkan cicilan tetap bulanan dari utang keluarga yang fleksibel."
      >
        <form onSubmit={submitDebt} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-xs font-bold text-[#56635b]">Nama pinjaman/cicilan</span>
              <input
                required
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="Contoh: Cicilan TV Erablue"
                className="field h-12 px-3.5 text-sm"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold text-[#56635b]">Pemberi pinjaman/toko</span>
              <input
                required
                value={form.party}
                onChange={(event) => setForm({ ...form, party: event.target.value })}
                placeholder="Contoh: Indodana"
                className="field h-12 px-3.5 text-sm"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold text-[#56635b]">Jenis catatan</span>
              <select
                value={form.kind}
                onChange={(event) =>
                  setForm({ ...form, kind: event.target.value as "debt" | "receivable" })
                }
                className="field h-12 px-3 text-sm font-semibold"
              >
                <option value="debt">Utang/cicilan saya</option>
                <option value="receivable">Piutang saya</option>
              </select>
            </label>
          </div>

          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-[#56635b]">Jenis pinjaman/kewajiban</span>
            <select
              value={form.loanType}
              onChange={(event) =>
                setForm({ ...form, loanType: event.target.value as DebtLoanType })
              }
              className="field h-12 px-3 text-sm font-semibold"
            >
              {(Object.keys(loanTypeLabels) as DebtLoanType[]).map((value) => (
                <option key={value} value={value}>
                  {loanTypeLabels[value]}
                </option>
              ))}
            </select>
            <span className="mt-1 block text-[10px] leading-4 text-[#647268]">
              Dana tunai/e-wallet adalah pencairan; kredit barang adalah pembiayaan pembelian; utang pribadi bisa tanpa tenor.
            </span>
          </label>

          <div>
            <span className="mb-1.5 block text-xs font-bold text-[#56635b]">Skema pembayaran</span>
            <div className="grid grid-cols-2 gap-1 rounded-2xl border border-[#e3e8df] bg-[#eef2eb] p-1">
              {([
                ["installment", "Cicilan tetap"],
                ["flexible", "Sekali/fleksibel"],
              ] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    const fixed = value === "installment";
                    setForm((current) => ({
                      ...current,
                      scheme: value,
                      loanType:
                        !fixed && current.loanType === "cash"
                          ? "personal"
                          : current.loanType,
                      total:
                        fixed && numeric(current.installmentAmount) > 0
                          ? String(
                              numeric(current.installmentAmount) *
                                Math.max(1, numeric(current.tenorMonths)),
                            )
                          : current.total,
                    }));
                  }}
                  className={`rounded-xl px-3 py-2.5 text-xs font-bold transition ${
                    form.scheme === value
                      ? "bg-[#0d4c36] text-[#f2dda0] shadow-sm"
                      : "text-[#647268]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {form.scheme === "installment" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold text-[#56635b]">Cicilan per bulan</span>
                <div className="flex items-center rounded-xl border border-[#dce3da] bg-white px-3 focus-within:border-[#4b9370]">
                  <span className="text-xs font-bold text-[#647268]">Rp</span>
                  <input
                    inputMode="numeric"
                    value={form.installmentAmount ? new Intl.NumberFormat("id-ID").format(numeric(form.installmentAmount)) : ""}
                    onChange={(event) => updateInstallment(event.target.value)}
                    placeholder="260.000"
                    className="h-12 min-w-0 flex-1 bg-transparent px-2 text-sm font-bold outline-none"
                  />
                </div>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold text-[#56635b]">Tenor (bulan)</span>
                <input
                  inputMode="numeric"
                  value={form.tenorMonths}
                  onChange={(event) => updateTenor(event.target.value)}
                  placeholder="12"
                  className="field h-12 px-3.5 text-sm font-semibold"
                />
              </label>
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold text-[#56635b]">
                Total kewajiban
              </span>
              <div className="flex items-center rounded-xl border border-[#dce3da] bg-white px-3 focus-within:border-[#4b9370]">
                <span className="text-xs font-bold text-[#647268]">Rp</span>
                <input
                  inputMode="numeric"
                  value={form.total ? new Intl.NumberFormat("id-ID").format(numeric(form.total)) : ""}
                  onChange={(event) =>
                    setForm({ ...form, total: digits(event.target.value) })
                  }
                  placeholder="0"
                  className="h-12 min-w-0 flex-1 bg-transparent px-2 text-sm font-bold outline-none"
                />
              </div>
              <span className="mt-1 block text-[10px] leading-4 text-[#647268]">
                {form.scheme === "installment"
                  ? "Otomatis: cicilan × tenor. Untuk pinjaman dana, ini total kewajiban—bukan pemasukan."
                  : "Total yang harus dibayar/dikembalikan, tanpa mencatat pencairan sebagai pemasukan."}
              </span>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold text-[#56635b]">
                Sudah dibayar sebelum memakai aplikasi
              </span>
              <div className="flex items-center rounded-xl border border-[#dce3da] bg-white px-3 focus-within:border-[#4b9370]">
                <span className="text-xs font-bold text-[#647268]">Rp</span>
                <input
                  inputMode="numeric"
                  value={form.paid ? new Intl.NumberFormat("id-ID").format(numeric(form.paid)) : ""}
                  onChange={(event) => setForm({ ...form, paid: digits(event.target.value) })}
                  placeholder="0"
                  className="h-12 min-w-0 flex-1 bg-transparent px-2 text-sm font-bold outline-none"
                />
              </div>
              <span className="mt-1 block text-[10px] leading-4 text-[#647268]">
                Hanya untuk saldo awal cicilan berjalan; tidak membuat transaksi atau mengubah saldo dompet.
              </span>
            </label>
          </div>

          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-[#56635b]">
              {form.scheme === "installment" ? "Jatuh tempo cicilan berikutnya" : "Target tanggal pembayaran"}
            </span>
            <input
              type="date"
              required
              value={form.dueDate}
              onChange={(event) => setForm({ ...form, dueDate: event.target.value })}
              className="field h-12 px-3.5 text-sm"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-[#56635b]">Catatan (opsional)</span>
            <input
              value={form.note}
              onChange={(event) => setForm({ ...form, note: event.target.value })}
              placeholder="Contoh: sudah berjalan 3 cicilan"
              className="field h-12 px-3.5 text-sm"
            />
          </label>

          <div className="rounded-2xl border border-[#c39a3b]/25 bg-amber-50/60 p-4 text-[11px] leading-5 text-[#735d2d]">
            Mencatat utang <strong>tidak dianggap pemasukan</strong>. Saat tombol
            “Bayar cicilan” dipakai, aplikasi membuat transaksi pembayaran, mengurangi
            saldo dompet, dan mengurangi sisa kewajiban secara bersamaan.
          </div>

          <button type="submit" className="btn-primary h-12 w-full text-sm">
            <Check size={17} /> Simpan data cicilan
          </button>
        </form>
      </Dialog>

      <Dialog
        open={Boolean(payingDebt)}
        onClose={() => setPayingId(null)}
        title="Bayar cicilan"
        description="Pembayaran mengurangi saldo dompet dan sisa kewajiban, tanpa membuat utang baru."
      >
        {payingDebt ? (
          <form onSubmit={submitPayment} className="space-y-4">
            <div className="rounded-2xl border border-[#c39a3b]/25 bg-[#fbf8ec] p-4">
              <p className="text-xs font-bold text-[#5c4a23]">{payingDebt.name}</p>
              <div className="mt-2 flex items-end justify-between gap-3">
                <div>
                  <p className="text-[10px] text-[#6f5c31]">Sisa kewajiban</p>
                  <p className="mt-0.5 text-lg font-extrabold text-[#304c3b]">
                    {rupiah(debtRemaining(payingDebt))}
                  </p>
                </div>
                {payingDebt.installmentAmount ? (
                  <Badge tone="gold">{rupiah(payingDebt.installmentAmount)}/bulan</Badge>
                ) : null}
              </div>
            </div>

            <label className="block">
              <span className="mb-1.5 block text-xs font-bold text-[#56635b]">Nominal pembayaran</span>
              <div className="flex items-center rounded-xl border border-[#dce3da] bg-white px-3 focus-within:border-[#4b9370]">
                <span className="text-xs font-bold text-[#647268]">Rp</span>
                <input
                  autoFocus
                  inputMode="numeric"
                  value={paymentAmount ? new Intl.NumberFormat("id-ID").format(numeric(paymentAmount)) : ""}
                  onChange={(event) => setPaymentAmount(digits(event.target.value))}
                  className="h-12 min-w-0 flex-1 bg-transparent px-2 text-base font-extrabold outline-none"
                />
              </div>
              <span className="mt-1 block text-[10px] text-[#647268]">
                Bisa diubah untuk pembayaran sebagian atau pelunasan sekaligus.
              </span>
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#56635b]">
                  <WalletCards size={14} /> Sumber dana
                </span>
                <select
                  value={paymentWallet}
                  onChange={(event) => setPaymentWallet(event.target.value)}
                  className="field h-12 px-3 text-sm font-semibold"
                >
                  {state.wallets.map((wallet) => (
                    <option key={wallet.id} value={wallet.name}>
                      {wallet.name} · {rupiah(wallet.balance)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#56635b]">
                  <CalendarDays size={14} /> Tanggal bayar
                </span>
                <input
                  type="date"
                  required
                  value={paymentDate}
                  onChange={(event) => setPaymentDate(event.target.value)}
                  className="field h-12 px-3 text-sm"
                />
              </label>
            </div>

            <label className="block">
              <span className="mb-1.5 block text-xs font-bold text-[#56635b]">Catatan (opsional)</span>
              <input
                value={paymentNote}
                onChange={(event) => setPaymentNote(event.target.value)}
                placeholder={`Pembayaran ${payingDebt.name}`}
                className="field h-12 px-3.5 text-sm"
              />
            </label>

            <button
              type="submit"
              disabled={!paymentWallet || numeric(paymentAmount) <= 0}
              className="btn-gold h-12 w-full text-sm"
            >
              <Check size={17} /> Konfirmasi pembayaran
            </button>
          </form>
        ) : null}
      </Dialog>

      <Dialog
        open={Boolean(deletingDebt)}
        onClose={() => setDeleteId(null)}
        title="Hapus data utang/cicilan?"
        description="Riwayat pembayaran yang sudah menjadi transaksi tidak akan dihapus."
      >
        <p className="text-sm leading-6 text-[#5f6d64]">
          <strong>{deletingDebt?.name}</strong> akan dihapus dari daftar kewajiban.
          Gunakan ini hanya jika data memang salah atau sudah tidak ingin dipantau.
        </p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button type="button" onClick={() => setDeleteId(null)} className="btn-secondary h-11 text-xs">
            Batal
          </button>
          <button
            type="button"
            onClick={() => {
              if (deleteId) deleteDebt(deleteId);
              setDeleteId(null);
            }}
            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-rose-700 text-xs font-bold text-white transition hover:bg-rose-800"
          >
            <Trash2 size={15} /> Hapus
          </button>
        </div>
      </Dialog>
    </div>
  );
}