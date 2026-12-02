"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeftRight,
  Pencil,
  Plus,
  Trash2,
  CalendarDays,
  Check,
  ChevronRight,
  CircleHelp,
  Database,
  Download,
  FileJson2,
  HandCoins,
  ReceiptText,
  RotateCcw,
  Settings,
  ShieldCheck,
  Target,
  UserPlus,
  Users,
  WalletCards,
  ChartPie,
} from "lucide-react";
import { compactRupiah, formatDate, rupiah } from "@/lib/finance";
import type { FeatureSlug } from "@/lib/features";
import { useFinance } from "./finance-provider";
import { DebtsView } from "./debts-view";
import {
  Badge,
  Card,
  Dialog,
  EmptyState,
  PageHeader,
  ProgressBar,
  SectionTitle,
} from "./ui";

const featureInfo: Record<FeatureSlug, { title: string; description: string; eyebrow: string }> = {
  lainnya: {
    title: "Menu lainnya",
    description: "Semua tools rumah tangga dalam satu tempat.",
    eyebrow: "UangRumah",
  },
  dompet: {
    title: "Dompet & rekening",
    description: "Pantau seluruh sumber dana tanpa mencampur transfer dengan pengeluaran.",
    eyebrow: "Sumber dana",
  },
  tagihan: {
    title: "Tagihan & jadwal",
    description: "Siapkan kebutuhan rutin sebelum jatuh tempo.",
    eyebrow: "Kewajiban rumah tangga",
  },
  target: {
    title: "Target tabungan",
    description: "Wujudkan rencana keluarga sedikit demi sedikit.",
    eyebrow: "Rencana masa depan",
  },
  utang: {
    title: "Utang & piutang",
    description: "Catat kewajiban dan hak Anda beserta progres pembayarannya.",
    eyebrow: "Pinjaman",
  },
  anggota: {
    title: "Anggota keluarga",
    description: "Kelola keuangan bersama tanpa berbagi password.",
    eyebrow: "Kolaborasi",
  },
  pengaturan: {
    title: "Pengaturan",
    description: "Kelola data, ekspor, dan preferensi aplikasi.",
    eyebrow: "Preferensi",
  },
};

const walletTones = {
  green: "from-emerald-600 to-emerald-900",
  blue: "from-teal-600 to-emerald-800",
  purple: "from-emerald-700 to-[#8f6a1c]",
  orange: "from-[#b78527] to-[#805a18]",
  slate: "from-slate-600 to-emerald-950",
};

export function FeatureView({ feature }: { feature: FeatureSlug }) {
  const info = featureInfo[feature];

  return (
    <div>
      <PageHeader eyebrow={info.eyebrow} title={info.title} description={info.description} />
      {feature === "lainnya" ? <MoreMenu /> : null}
      {feature === "dompet" ? <Wallets /> : null}
      {feature === "tagihan" ? <Bills /> : null}
      {feature === "target" ? <Goals /> : null}
      {feature === "utang" ? <DebtsView /> : null}
      {feature === "anggota" ? <Members /> : null}
      {feature === "pengaturan" ? <SettingsView /> : null}
    </div>
  );
}

function MoreMenu() {
  const items = [
    { href: "/dompet", label: "Dompet", description: "Bank, tunai, e-wallet", icon: WalletCards, color: "bg-sky-50 text-sky-700" },
    { href: "/tagihan", label: "Tagihan", description: "Jadwal & pembayaran", icon: ReceiptText, color: "bg-amber-50 text-amber-700" },
    { href: "/target", label: "Target", description: "Tabungan & rencana", icon: Target, color: "bg-violet-50 text-violet-700" },
    { href: "/utang", label: "Utang & piutang", description: "Cicilan & sisa pembayaran", icon: HandCoins, color: "bg-rose-50 text-rose-700" },
    { href: "/laporan", label: "Laporan", description: "Analisis & ekspor data", icon: ChartPie, color: "bg-emerald-50 text-emerald-700" },
    { href: "/anggota", label: "Anggota", description: "Pasangan & keluarga", icon: Users, color: "bg-cyan-50 text-cyan-700" },
    { href: "/pengaturan", label: "Pengaturan", description: "Data & preferensi", icon: Settings, color: "bg-slate-100 text-slate-700" },
    { href: "/transaksi", label: "Semua transaksi", description: "Cari & filter catatan", icon: ArrowLeftRight, color: "bg-orange-50 text-orange-700" },
  ];

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href}>
              <Card className="group h-full p-4 transition duration-200 hover:-translate-y-1 hover:border-[#c39a3b]/55 hover:shadow-[0_18px_35px_-24px_rgba(7,55,41,0.5)] sm:p-5">
                <span className={`grid size-11 place-items-center rounded-2xl ${item.color}`}>
                  <Icon size={21} />
                </span>
                <p className="mt-4 text-sm font-bold text-[#29382f]">{item.label}</p>
                <p className="mt-1 text-[11px] leading-5 text-[#819087]">{item.description}</p>
                <ChevronRight size={15} className="mt-3 text-[#b3aaa0] transition group-hover:translate-x-0.5 group-hover:text-[#9c7222]" />
              </Card>
            </Link>
          );
        })}
      </div>
      <Card className="mt-5 flex items-start gap-3 border-[#c39a3b]/25 bg-gradient-to-r from-emerald-50/80 to-amber-50/60 p-5">
        <ShieldCheck size={21} className="mt-0.5 shrink-0 text-emerald-700" />
        <div>
          <p className="text-sm font-bold text-emerald-900">Privat, terbuka, dan tanpa batas buatan aplikasi</p>
          <p className="mt-1 text-xs leading-5 text-emerald-800/70">
            Data tersimpan di PostgreSQL terkelola dengan akses akun keluarga. Tanpa batas transaksi atau anggota buatan aplikasi, dan siap dipakai dari perangkat mana pun.
          </p>
        </div>
      </Card>
    </div>
  );
}

function Wallets() {
  const { state, saveWallet, deleteWallet } = useFinance();
  const total = state.wallets.reduce((sum, wallet) => sum + wallet.balance, 0);
  const [editorOpen, setEditorOpen] = useState(false);
  const [walletId, setWalletId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [kind, setKind] = useState("Rekening bank");
  const [openingBalance, setOpeningBalance] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const deleting = state.wallets.find((wallet) => wallet.id === deleteId);

  const openEditor = (id?: string) => {
    const wallet = id ? state.wallets.find((item) => item.id === id) : null;
    setWalletId(wallet?.id ?? null);
    setName(wallet?.name ?? "");
    setKind(wallet?.kind ?? "Rekening bank");
    setOpeningBalance(String(wallet?.openingBalance ?? 0));
    setEditorOpen(true);
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    saveWallet({
      id: walletId ?? undefined,
      name,
      kind,
      openingBalance: Number(openingBalance.replace(/\D/g, "")) || 0,
    });
    setEditorOpen(false);
  };

  return (
    <div>
      <Card className="relative mb-5 flex flex-col gap-4 overflow-hidden border-[#c39a3b]/25 bg-[#0a4230] p-6 text-white sm:flex-row sm:items-center sm:justify-between">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_90%_0%,rgba(215,183,94,0.2),transparent_22rem)]" />
        <div className="relative">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-[#e2c777]">Total seluruh dompet</p>
          <p className="mt-2 text-3xl font-extrabold tracking-[-0.04em]">{rupiah(total)}</p>
          <p className="mt-1 text-[11px] text-emerald-50/50">Saldo keluarga setelah transaksi dan transfer</p>
        </div>
        <div className="relative flex flex-wrap items-center gap-2">
          <Badge tone="gold" className="relative border-[#d7b75e]/30 bg-[#d7b75e]/15 text-[#f0d891]">{state.wallets.length} dompet aktif</Badge>
          <button
            type="button"
            onClick={() => openEditor()}
            className="btn-gold h-10 px-4 text-xs"
          >
            <Plus size={15} /> Tambah dompet
          </button>
        </div>
      </Card>
      {state.wallets.length === 0 ? (
        <Card>
          <EmptyState
            icon={<WalletCards size={23} />}
            title="Belum ada dompet"
            description="Tambahkan dompet tunai, bank, atau e-wallet untuk mulai mencatat sumber dana keluarga."
          />
          <div className="-mt-5 pb-8 text-center">
            <button type="button" onClick={() => openEditor()} className="btn-gold h-11 px-5 text-xs">
              <Plus size={16} /> Tambah dompet pertama
            </button>
          </div>
        </Card>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {state.wallets.map((wallet) => (
          <Card key={wallet.id} className="overflow-hidden">
            <div className={`h-2 bg-gradient-to-r ${walletTones[wallet.tone]}`} />
            <div className="p-5">
              <div className="flex items-start gap-3">
                <span className={`grid size-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-white ${walletTones[wallet.tone]}`}>
                  <WalletCards size={20} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-[#29382f]">{wallet.name}</p>
                  <p className="mt-0.5 text-[11px] text-[#87938b]">{wallet.kind}</p>
                </div>
                <button
                  type="button"
                  onClick={() => openEditor(wallet.id)}
                  aria-label={`Atur saldo awal ${wallet.name}`}
                  className="grid size-8 place-items-center rounded-full text-[#7b877f] transition hover:bg-amber-50 hover:text-[#8f6a1c]"
                >
                  <Pencil size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteId(wallet.id)}
                  aria-label={`Hapus dompet ${wallet.name}`}
                  className="grid size-8 place-items-center rounded-full text-[#9a827b] transition hover:bg-rose-50 hover:text-rose-700"
                >
                  <Trash2 size={14} />
                </button>
              </div>
              <p className="mt-5 text-2xl font-extrabold tracking-[-0.04em] text-[#203228]">{rupiah(wallet.balance)}</p>
              <p className="mt-1 text-[10px] text-[#93a097]">
                Saldo saat ini · saldo awal {rupiah(wallet.openingBalance ?? 0)}
              </p>
            </div>
          </Card>
        ))}
      </div>

      <Dialog
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={walletId ? "Atur dompet" : "Tambah dompet"}
        description="Saldo awal dipakai untuk mencatat dana yang sudah ada, termasuk pencairan pinjaman, tanpa menghitungnya sebagai pemasukan."
      >
        <form onSubmit={submit} className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-[#56635b]">Nama dompet</span>
            <input
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Contoh: BCA, Tunai, GoPay"
              className="field h-12 px-3.5 text-sm"
            />
            {walletId ? (
              <span className="mt-1 block text-[10px] text-[#8b968f]">Nama dompet tidak diubah agar riwayat transaksi tetap cocok.</span>
            ) : null}
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-[#56635b]">Jenis</span>
            <select
              value={kind}
              onChange={(event) => setKind(event.target.value)}
              className="field h-12 px-3 text-sm font-semibold"
            >
              {["Tunai", "Rekening bank", "E-wallet", "Dana cadangan", "Kartu kredit/paylater"].map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-[#56635b]">Saldo awal</span>
            <div className="flex items-center rounded-xl border border-[#dce3da] bg-white px-3 focus-within:border-[#4b9370]">
              <span className="text-xs font-bold text-[#7b877f]">Rp</span>
              <input
                inputMode="numeric"
                value={Number(openingBalance.replace(/\D/g, "")) ? new Intl.NumberFormat("id-ID").format(Number(openingBalance.replace(/\D/g, ""))) : ""}
                onChange={(event) => setOpeningBalance(event.target.value.replace(/\D/g, ""))}
                placeholder="0"
                className="h-12 min-w-0 flex-1 bg-transparent px-2 text-sm font-bold outline-none"
              />
            </div>
            <span className="mt-1 block text-[10px] leading-4 text-[#8b968f]">
              Saldo awal dan pencairan pinjaman bukan pemasukan, jadi tidak menggelembungkan laporan.
            </span>
          </label>
          <button type="submit" className="btn-primary h-12 w-full text-sm">
            <Check size={17} /> Simpan dompet
          </button>
        </form>
      </Dialog>

      <Dialog
        open={Boolean(deleting)}
        onClose={() => setDeleteId(null)}
        title="Hapus dompet?"
        description="Dompet hanya bisa dihapus bila tidak dipakai transaksi."
      >
        <p className="text-sm leading-6 text-[#5f6d64]">
          <strong>{deleting?.name}</strong> akan dihapus dari daftar dompet bersama
          saldonya. Transaksi yang memakai dompet ini harus dipindahkan lebih dulu.
        </p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button type="button" onClick={() => setDeleteId(null)} className="btn-secondary h-11 text-xs">
            Batal
          </button>
          <button
            type="button"
            onClick={() => {
              if (deleteId) deleteWallet(deleteId);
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

function Bills() {
  const { state, payBill } = useFinance();
  const unpaid = state.bills.filter((bill) => !bill.paid);
  const total = unpaid.reduce((sum, bill) => sum + bill.amount, 0);

  return (
    <div>
      <div className="mb-5 grid gap-4 sm:grid-cols-2">
        <Card className="p-5">
          <p className="text-xs font-semibold text-[#7b877f]">Belum dibayar</p>
          <p className="mt-2 text-2xl font-extrabold tracking-[-0.04em] text-[#223329]">{rupiah(total)}</p>
          <p className="mt-1 text-[11px] text-[#8a958e]">{unpaid.length} tagihan aktif</p>
        </Card>
        <Card className="flex items-center gap-3 border-amber-100 bg-amber-50/50 p-5">
          <CalendarDays size={24} className="text-amber-700" />
          <div>
            <p className="text-sm font-bold text-amber-900">Periode jatuh tempo</p>
            <p className="mt-1 text-xs text-amber-800/70">5–12 Desember 2026</p>
          </div>
        </Card>
      </div>
      <Card className="divide-y divide-[#edf0ed]">
        {state.bills.length === 0 ? (
          <EmptyState
            icon={<ReceiptText size={23} />}
            title="Belum ada tagihan"
            description="Tagihan dan jadwal pembayaran rutin keluarga akan tampil di sini."
          />
        ) : null}
        {state.bills.map((bill) => (
          <div key={bill.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
            <span className={`grid size-11 shrink-0 place-items-center rounded-2xl ${bill.paid ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
              {bill.paid ? <Check size={20} /> : <ReceiptText size={20} />}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-bold text-[#2a392f]">{bill.name}</p>
                {bill.paid ? <Badge tone="green">Lunas</Badge> : <Badge tone="amber">Belum dibayar</Badge>}
              </div>
              <p className="mt-1 text-[11px] text-[#849087]">
                Jatuh tempo {formatDate(bill.dueDate)} · {bill.category}
              </p>
            </div>
            <p className="text-lg font-extrabold tracking-[-0.03em] text-[#26372d]">{rupiah(bill.amount)}</p>
            {!bill.paid ? (
              <button
                type="button"
                onClick={() => payBill(bill.id)}
                className="btn-primary h-10 px-4 text-xs"
              >
                Tandai lunas
              </button>
            ) : null}
          </div>
        ))}
      </Card>
      <p className="mt-3 text-center text-[11px] text-[#8a958e]">
        Pembayaran otomatis membentuk transaksi pengeluaran dari dompet utama.
      </p>
    </div>
  );
}

function Goals() {
  const { state } = useFinance();
  const totalSaved = state.goals.reduce((sum, goal) => sum + goal.saved, 0);

  return (
    <div>
      <Card className="relative mb-5 overflow-hidden border-[#c39a3b]/25 bg-[#0a4230] p-6 text-white">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_90%_0%,rgba(215,183,94,0.2),transparent_22rem)]" />
        <div className="relative">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-[#e2c777]">Total dana yang sudah dialokasikan</p>
          <p className="mt-2 text-3xl font-extrabold tracking-[-0.04em]">{rupiah(totalSaved)}</p>
          <p className="mt-1 text-xs text-emerald-100/55">dari {state.goals.length} target keluarga</p>
        </div>
      </Card>
      {state.goals.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Target size={23} />}
            title="Belum ada target"
            description="Buat target tabungan untuk dana darurat, pendidikan, liburan, atau rencana keluarga lainnya."
          />
        </Card>
      ) : null}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {state.goals.map((goal) => {
          const percentage = Math.round((goal.saved / goal.target) * 100);
          return (
            <Card key={goal.id} className="p-5">
              <div className="flex items-start justify-between">
                <span className="grid size-12 place-items-center rounded-2xl border border-[#e3e8dc] bg-[#f4f7f1] text-2xl">{goal.icon}</span>
                <Badge tone="green">{percentage}%</Badge>
              </div>
              <h2 className="mt-4 text-base font-bold text-[#27372d]">{goal.name}</h2>
              <p className="mt-1 text-[11px] text-[#89948d]">Target {formatDate(goal.dueDate)}</p>
              <div className="mt-5">
                <ProgressBar value={goal.saved} max={goal.target} className="h-2.5" />
                <div className="mt-2.5 flex items-end justify-between">
                  <div>
                    <p className="text-[10px] text-[#8c9790]">Terkumpul</p>
                    <p className="mt-0.5 text-sm font-extrabold text-emerald-700">{compactRupiah(goal.saved)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-[#8c9790]">Target</p>
                    <p className="mt-0.5 text-sm font-bold text-[#34443a]">{compactRupiah(goal.target)}</p>
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function Members() {
  const { notify, user } = useFinance();
  const [members, setMembers] = useState<
    Array<{ id: string; name: string; email: string; role: string; joinedAt: string }>
  >([]);
  const [invite, setInvite] = useState<{ code: string; expiresAt: string } | null>(null);
  const [loadingInvite, setLoadingInvite] = useState(false);
  const canManage = user?.role === "owner" || user?.role === "admin";

  useEffect(() => {
    let active = true;
    fetch("/api/household/members")
      .then((response) => (response.ok ? response.json() : { members: [] }))
      .then((data) => {
        if (active) setMembers(data.members ?? []);
      })
      .catch(() => {
        // The list is refreshed on the next visit when the server is reachable.
      });
    return () => {
      active = false;
    };
  }, []);

  const createInvite = async () => {
    setLoadingInvite(true);
    try {
      const response = await fetch("/api/household/invite", { method: "POST" });
      const data = await response.json();
      if (!response.ok) {
        notify(data.error ?? "Undangan tidak dapat dibuat");
        return;
      }
      setInvite({ code: data.code, expiresAt: data.expiresAt });
    } catch {
      notify("Server tidak terjangkau");
    } finally {
      setLoadingInvite(false);
    }
  };

  const roleLabel = (role: string) =>
    role === "owner"
      ? "Owner"
      : role === "admin"
        ? "Admin"
        : role === "viewer"
          ? "Viewer"
          : "Member";

  return (
    <div>
      <Card className="divide-y divide-[#edf0ed]">
        {members.map((member) => {
          const initials = member.name
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase() ?? "")
            .join("");
          return (
            <div key={member.id} className="flex items-center gap-3 p-5">
              <span className="grid size-11 place-items-center rounded-full border border-[#c39a3b]/35 bg-gradient-to-br from-emerald-700 to-emerald-900 text-xs font-extrabold text-[#f0d891]">
                {initials}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-[#29382f]">
                  {member.name}
                  {member.id === user?.id ? " (Anda)" : ""}
                </p>
                <p className="mt-1 truncate text-[11px] text-[#87938b]">{member.email}</p>
              </div>
              <Badge tone={member.role === "owner" ? "green" : "neutral"}>
                {roleLabel(member.role)}
              </Badge>
            </div>
          );
        })}
        {members.length === 0 ? (
          <p className="p-5 text-xs text-[#87938b]">Memuat anggota keluarga…</p>
        ) : null}
      </Card>

      {canManage ? (
        <button
          type="button"
          disabled={loadingInvite}
          onClick={createInvite}
          className="btn-primary mt-4 h-12 w-full text-sm sm:w-auto sm:px-6"
        >
          <UserPlus size={17} /> {loadingInvite ? "Membuat undangan…" : "Undang anggota"}
        </button>
      ) : null}

      {invite ? (
        <Card className="mt-4 border-[#c39a3b]/40 bg-gradient-to-br from-amber-50 to-[#fffdf6] p-5">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#8f6a1c]">Kode undangan anggota</p>
          <p className="mt-2 text-3xl font-extrabold tracking-[0.18em] text-[#674910]">
            {invite.code}
          </p>
          <p className="mt-2 text-[11px] leading-5 text-[#745d2d]">
            Berlaku sampai {formatDate(invite.expiresAt)}. Minta anggota membuka
            UangRumah di perangkatnya, pilih “Daftar sebagai anggota”, lalu
            masukkan kode ini.
          </p>
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard?.writeText(invite.code);
              notify("Kode undangan disalin");
            }}
            className="btn-secondary mt-3 h-9 px-4 text-xs"
          >
            Salin kode
          </button>
        </Card>
      ) : null}

      <Card className="mt-5 flex items-start gap-3 p-5">
        <ShieldCheck size={20} className="mt-0.5 shrink-0 text-emerald-700" />
        <p className="text-xs leading-5 text-[#6f7d74]">
          Setiap anggota memiliki akun dan password sendiri. Seluruh perubahan
          disimpan di PostgreSQL terkelola dan dibatasi berdasarkan keanggotaan
          serta peran Owner, Admin, Member, atau Viewer.
        </p>
      </Card>
    </div>
  );
}

function SettingsView() {
  const {
    exportData,
    resetDemo,
    user,
    logout,
    syncStatus,
    pendingCount,
    lastSyncAt,
    syncNow,
  } = useFinance();

  return (
    <div className="grid gap-5 xl:grid-cols-[1.2fr_1fr]">
      <div className="space-y-5">
        <Card className="p-5 sm:p-6">
          <SectionTitle title="Data & portabilitas" description="Data Anda tetap menjadi milik Anda." />
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => exportData("csv")}
              className="flex items-center gap-3 rounded-2xl border border-[#e0e6e1] bg-white p-4 text-left transition hover:border-[#c39a3b]/60 hover:bg-[#fdfbf4]"
            >
              <span className="grid size-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><Download size={18} /></span>
              <span>
                <span className="block text-xs font-bold text-[#2c3a31]">Ekspor transaksi CSV</span>
                <span className="mt-1 block text-[10px] text-[#87938b]">Terbuka di spreadsheet</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => exportData("json")}
              className="flex items-center gap-3 rounded-2xl border border-[#e0e6e1] bg-white p-4 text-left transition hover:border-[#c39a3b]/60 hover:bg-[#fdfbf4]"
            >
              <span className="grid size-10 place-items-center rounded-xl bg-sky-50 text-sky-700"><FileJson2 size={18} /></span>
              <span>
                <span className="block text-xs font-bold text-[#2c3a31]">Cadangkan JSON</span>
                <span className="mt-1 block text-[10px] text-[#87938b]">Seluruh data rumah tangga</span>
              </span>
            </button>
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <SectionTitle title="Preferensi rumah tangga" />
          <div className="divide-y divide-[#edf0ed]">
            {[
              ["Nama rumah tangga", "Keluarga Cemara"],
              ["Mata uang", "IDR — Rupiah Indonesia"],
              ["Awal periode anggaran", "Tanggal 25"],
              ["Zona waktu", "WIB — Asia/Jakarta"],
              ["Bahasa", "Bahasa Indonesia"],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-4 py-3.5">
                <span className="text-xs text-[#77857b]">{label}</span>
                <span className="text-right text-xs font-bold text-[#2e3d33]">{value}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <SectionTitle
            title="Akun & sinkronisasi"
            description="Perubahan offline dikirim ulang saat koneksi internet kembali."
          />
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3 border-b border-[#eef1ee] pb-3">
              <span className="text-[11px] text-[#849087]">Pengguna</span>
              <span className="text-right text-[11px] font-bold text-[#36463b]">
                {user?.name} · {user?.email}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 border-b border-[#eef1ee] pb-3">
              <span className="text-[11px] text-[#849087]">Status</span>
              <span className="text-right text-[11px] font-bold text-[#36463b]">
                {syncStatus === "syncing"
                  ? "Menyinkronkan…"
                  : pendingCount > 0
                    ? `${pendingCount} perubahan menunggu`
                    : "Tersinkron"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] text-[#849087]">Sinkron terakhir</span>
              <span className="text-right text-[11px] font-bold text-[#36463b]">
                {lastSyncAt ? formatDate(lastSyncAt, true) : "Belum ada"}
              </span>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={syncNow}
              className="btn-primary h-10 px-4 text-xs"
            >
              <RotateCcw size={15} /> Sinkronkan sekarang
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="btn-secondary h-10 px-4 text-xs"
            >
              Keluar
            </button>
          </div>
        </Card>

        <Card className="border-rose-100 p-5 sm:p-6">
          <SectionTitle
            title="Muat ulang data"
            description="Kosongkan cache perangkat ini dan tarik ulang seluruh data dari server."
          />
          <button
            type="button"
            onClick={resetDemo}
            className="flex h-10 items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
          >
            <RotateCcw size={15} /> Muat ulang dari server
          </button>
        </Card>
      </div>

      <div className="space-y-5">
        <Card className="p-5 sm:p-6">
          <span className="grid size-11 place-items-center rounded-2xl bg-emerald-50 text-emerald-700"><Database size={21} /></span>
          <h2 className="mt-4 text-base font-bold text-[#25362b]">Arsitektur terbuka</h2>
          <p className="mt-2 text-xs leading-5 text-[#748178]">
            Frontend dan backend berjalan di Vercel, sedangkan data disimpan
            pada PostgreSQL terkelola. Perangkat cukup membuka alamat aplikasi
            yang sama untuk memakai data rumah tangga yang sama.
          </p>
          <div className="mt-5 space-y-3">
            {[
              ["Frontend", "Next.js + TypeScript"],
              ["Database", "PostgreSQL terkelola"],
              ["Backend", "Next.js Route Handlers"],
              ["Autentikasi", "scrypt + sesi HTTP-only"],
              ["Sinkronisasi", "Outbox + mutation idempoten"],
              ["Offline", "localStorage + service worker"],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-3 border-b border-[#eef1ee] pb-3 last:border-0 last:pb-0">
                <span className="text-[11px] text-[#849087]">{label}</span>
                <span className="text-right text-[11px] font-bold text-[#36463b]">{value}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card className="flex items-start gap-3 border-emerald-100 bg-emerald-50/60 p-5">
          <CircleHelp size={19} className="mt-0.5 shrink-0 text-emerald-700" />
          <p className="text-[11px] leading-5 text-emerald-900/70">
            Perangkat perlu internet untuk bertukar perubahan. Saat koneksi
            terputus, pencatatan tetap berjalan offline dan perubahan dikirim
            ulang otomatis saat koneksi pulih.
          </p>
        </Card>
      </div>
    </div>
  );
}

export default FeatureView;
