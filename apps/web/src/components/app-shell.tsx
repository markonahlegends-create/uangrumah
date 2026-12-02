"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  ArrowLeftRight,
  Bell,
  ChartPie,
  HandCoins,
  House,
  LayoutDashboard,
  MoreHorizontal,
  Plus,
  ReceiptText,
  Settings,
  ShieldCheck,
  Target,
  Users,
  WalletCards,
} from "lucide-react";
import { useFinance } from "./finance-provider";
import { QuickAdd } from "./quick-add";
import { cn } from "./ui";

const navigation = [
  { href: "/", label: "Beranda", icon: LayoutDashboard },
  { href: "/transaksi", label: "Transaksi", icon: ArrowLeftRight },
  { href: "/anggaran", label: "Anggaran", icon: ChartPie },
  { href: "/laporan", label: "Laporan", icon: ChartPie },
  { href: "/dompet", label: "Dompet", icon: WalletCards },
  { href: "/tagihan", label: "Tagihan", icon: ReceiptText },
  { href: "/target", label: "Target", icon: Target },
  { href: "/utang", label: "Utang & piutang", icon: HandCoins },
  { href: "/anggota", label: "Anggota", icon: Users },
];

const mobileNavigation = [
  { href: "/", label: "Beranda", icon: LayoutDashboard },
  { href: "/transaksi", label: "Transaksi", icon: ArrowLeftRight },
  { href: "/anggaran", label: "Anggaran", icon: ChartPie },
  { href: "/lainnya", label: "Lainnya", icon: MoreHorizontal },
];

function Brand({ compact = false, inverse = false }: { compact?: boolean; inverse?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-3" aria-label="UangRumah, ke beranda">
      <span className="relative grid size-10 shrink-0 place-items-center rounded-[14px] bg-gradient-to-br from-emerald-600 to-emerald-800 text-white shadow-lg shadow-emerald-950/20 ring-1 ring-white/15">
        <House size={21} strokeWidth={2.2} />
        <span className="absolute -right-1 -top-1 size-3 rounded-full border-2 border-white bg-[#d7b75e]" />
      </span>
      {!compact ? (
        <span>
          <span className={cn("block text-[20px] font-extrabold tracking-[-0.045em]", inverse ? "text-white" : "text-[#123528]")}>
            UangRumah
          </span>
          <span className={cn("mt-0.5 block text-[9px] font-bold uppercase tracking-[0.12em]", inverse ? "text-emerald-100/60" : "text-[#8a7746]")}>
            Keluarga · Tumbuh · Sejahtera
          </span>
        </span>
      ) : null}
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const {
    notify,
    user,
    syncStatus,
    pendingCount,
    serverReachable,
    syncNow,
  } = useFinance();
  const initials = (user?.name ?? "UR")
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
  const syncLabel = !serverReachable
    ? "Server tidak terjangkau"
    : syncStatus === "syncing"
      ? "Menyinkronkan…"
      : pendingCount > 0
        ? `${pendingCount} perubahan lokal`
        : "Tersinkron di cloud";

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const roleLabel =
    user?.role === "owner"
      ? "Pemilik"
      : user?.role === "admin"
        ? "Admin"
        : user?.role === "viewer"
          ? "Viewer"
          : "Anggota";

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] flex-col overflow-hidden bg-[#073729] px-4 py-5 text-white shadow-[12px_0_40px_-24px_rgba(4,35,25,0.5)] lg:flex">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_10%_0%,rgba(195,154,59,0.16),transparent_26rem),linear-gradient(160deg,rgba(255,255,255,0.035),transparent_50%)]" />
        <div className="relative px-2">
          <Brand inverse />
        </div>

        <button
          type="button"
          className="relative mx-2 mt-6 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.065] p-3 text-left transition hover:border-[#c39a3b]/50 hover:bg-white/[0.09]"
          onClick={() => {
            syncNow();
            notify("Menyinkronkan data dengan server…");
          }}
          title="Sinkronkan data"
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-[#d7b75e]/30 bg-[#c39a3b]/15 text-[#e7ca7d]">
            <House size={17} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-bold text-white">
              {user?.householdName ?? "Rumah Tangga"}
            </span>
            <span className="mt-0.5 block text-[10px] text-emerald-100/55">
              {roleLabel} · Rumah tangga
            </span>
          </span>
          <span className="size-2 rounded-full bg-[#d7b75e] shadow-[0_0_0_4px_rgba(215,183,94,0.12)]" />
        </button>

        <button
          type="button"
          onClick={() => setQuickAddOpen(true)}
          className="relative mx-2 mt-4 flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#d7b75e] to-[#c39a3b] text-sm font-extrabold text-[#183126] shadow-lg shadow-black/15 transition hover:brightness-105 active:scale-[0.99]"
        >
          <Plus size={18} strokeWidth={2.7} /> Catat transaksi
        </button>

        <div className="relative mt-6 flex items-center gap-2 px-3">
          <span className="h-px flex-1 bg-white/10" />
          <span className="text-[8px] font-extrabold uppercase tracking-[0.22em] text-[#d7b75e]/80">Menu utama</span>
          <span className="h-px flex-1 bg-white/10" />
        </div>

        <nav className="relative mt-3 flex-1 space-y-1" aria-label="Navigasi utama">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "group flex h-10 items-center gap-3 rounded-xl px-3 text-[13px] font-semibold transition",
                  active
                    ? "bg-white/[0.12] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.07)]"
                    : "text-emerald-50/60 hover:bg-white/[0.06] hover:text-white",
                )}
              >
                <Icon
                  size={18}
                  strokeWidth={active ? 2.4 : 1.9}
                  className={active ? "text-[#e1c36d]" : "text-emerald-100/45 group-hover:text-emerald-100/80"}
                />
                {item.label}
                {active ? <span className="ml-auto h-4 w-0.5 rounded-full bg-[#d7b75e]" /> : null}
              </Link>
            );
          })}
        </nav>

        <div className="relative mx-2 mb-3 rounded-2xl border border-[#c39a3b]/20 bg-[#c39a3b]/[0.08] p-3.5">
          <div className="flex items-center gap-2 text-[11px] font-bold text-[#e4cb86]">
            <ShieldCheck size={15} /> Data keluarga terlindungi
          </div>
          <p className="mt-1.5 text-[10px] leading-[1.55] text-emerald-50/45">
            Tersimpan aman dan tersinkron ke seluruh perangkat keluarga.
          </p>
        </div>
        <Link
          href="/pengaturan"
          className={cn(
            "relative mx-2 flex h-10 items-center gap-3 rounded-xl px-3 text-[13px] font-semibold transition",
            isActive("/pengaturan")
              ? "bg-white/[0.12] text-white"
              : "text-emerald-50/60 hover:bg-white/[0.06] hover:text-white",
          )}
        >
          <Settings size={18} /> Pengaturan
        </Link>
      </aside>

      <div className="lg:pl-[264px]">
        <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between border-b border-[#e3e7df] bg-[#fbfcf9]/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="lg:hidden">
            <Brand compact />
          </div>
          <div className="hidden lg:block">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9c7222]">Ringkasan rumah tangga</p>
            <p className="mt-1 text-sm font-bold tracking-[-0.01em] text-[#243b30]">Selamat datang kembali di UangRumah</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => syncNow()}
              className={cn(
                "hidden items-center gap-2 rounded-full border px-3.5 py-1.5 text-[10px] font-bold transition sm:flex",
                !serverReachable
                  ? "border-amber-200 bg-amber-50 text-amber-800"
                  : pendingCount > 0
                    ? "border-amber-200 bg-amber-50 text-amber-800"
                    : "border-emerald-200/80 bg-emerald-50/80 text-emerald-800",
              )}
              title="Sinkronkan sekarang"
            >
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  !serverReachable
                    ? "bg-amber-500"
                    : syncStatus === "syncing"
                      ? "animate-pulse bg-[#c39a3b]"
                      : pendingCount > 0
                        ? "bg-[#c39a3b]"
                        : "bg-emerald-600",
                )}
              />
              {syncLabel}
            </button>
            <button
              type="button"
              aria-label="Notifikasi"
              onClick={() => notify("Cek tagihan yang akan jatuh tempo dalam 7 hari")}
              className="relative grid size-9 place-items-center rounded-full border border-[#e0e5dd] bg-white text-[#5f6e64] transition hover:border-[#c39a3b]/60 hover:text-[#8f6a1c]"
            >
              <Bell size={17} />
              <span className="absolute right-2 top-2 size-1.5 rounded-full bg-[#c39a3b] ring-2 ring-white" />
            </button>
            <button
              type="button"
              onClick={() => notify(`${user?.name ?? "Pengguna"} · ${roleLabel}`)}
              className="grid size-9 place-items-center rounded-full border border-[#c39a3b]/40 bg-gradient-to-br from-emerald-700 to-emerald-900 text-[11px] font-extrabold text-[#f2dda0] shadow-sm"
              aria-label="Profil pengguna"
            >
              {initials}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1380px] px-4 pb-28 pt-5 sm:px-6 sm:pt-7 lg:px-8 lg:pb-10">
          {children}
        </main>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-40 grid h-[78px] grid-cols-5 border-t border-[#e0e5dd] bg-[#fbfcf9]/95 px-2 pb-[env(safe-area-inset-bottom)] shadow-[0_-10px_35px_-25px_rgba(7,55,41,0.4)] backdrop-blur-xl lg:hidden"
        aria-label="Navigasi mobile"
      >
        {mobileNavigation.slice(0, 2).map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative flex flex-col items-center justify-center gap-1 text-[9px] font-bold",
                active ? "text-emerald-800" : "text-[#849087]",
              )}
            >
              {active ? <span className="absolute top-0 h-0.5 w-7 rounded-full bg-[#c39a3b]" /> : null}
              <Icon size={20} strokeWidth={active ? 2.4 : 1.9} /> {item.label}
            </Link>
          );
        })}
        <div className="relative flex justify-center">
          <button
            type="button"
            onClick={() => setQuickAddOpen(true)}
            className="absolute -top-5 grid size-[58px] place-items-center rounded-full border-[5px] border-[#f7f8f4] bg-gradient-to-br from-emerald-600 to-emerald-800 text-white shadow-[0_12px_28px_-8px_rgba(7,55,41,0.65)] ring-1 ring-[#c39a3b]/50 transition active:scale-95"
            aria-label="Catat transaksi"
          >
            <Plus size={25} strokeWidth={2.5} />
          </button>
          <span className="mt-[43px] text-[9px] font-bold text-[#849087]">Catat</span>
        </div>
        {mobileNavigation.slice(2).map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative flex flex-col items-center justify-center gap-1 text-[9px] font-bold",
                active ? "text-emerald-800" : "text-[#849087]",
              )}
            >
              {active ? <span className="absolute top-0 h-0.5 w-7 rounded-full bg-[#c39a3b]" /> : null}
              <Icon size={20} strokeWidth={active ? 2.4 : 1.9} /> {item.label}
            </Link>
          );
        })}
      </nav>

      <QuickAdd open={quickAddOpen} onClose={() => setQuickAddOpen(false)} />
    </div>
  );
}