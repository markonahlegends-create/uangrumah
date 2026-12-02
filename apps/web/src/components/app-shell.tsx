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

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="UangRumah, ke beranda">
      <span className="grid size-10 place-items-center rounded-[14px] bg-[#176b4b] text-white shadow-sm shadow-emerald-900/20">
        <House size={21} strokeWidth={2.3} />
      </span>
      {!compact ? (
        <span>
          <span className="block text-[19px] font-extrabold tracking-[-0.04em] text-[#183428]">UangRumah</span>
          <span className="block text-[10px] font-semibold tracking-wide text-[#7b887f]">Keuangan keluarga, satu tempat</span>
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
        : "Tersinkron di server rumah";

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <div className="min-h-screen bg-[#f5f7f4]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[254px] flex-col border-r border-[#e5eae6] bg-white px-4 py-5 lg:flex">
        <div className="px-2">
          <Brand />
        </div>

        <button
          type="button"
          className="mx-2 mt-6 flex items-center gap-3 rounded-2xl border border-[#e3e9e4] bg-[#f8faf8] p-3 text-left"
          onClick={() => {
            syncNow();
            notify("Menyinkronkan data dengan server rumah…");
          }}
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-100 text-lg">🏡</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-bold text-[#26372d]">
              {user?.householdName ?? "Rumah Tangga"}
            </span>
            <span className="mt-0.5 block text-[10px] text-[#7a867e]">
              {user?.role === "owner" ? "Pemilik" : user?.role === "admin" ? "Admin" : user?.role === "viewer" ? "Viewer" : "Anggota"} · Server rumah
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => setQuickAddOpen(true)}
          className="mx-2 mt-4 flex h-11 items-center justify-center gap-2 rounded-xl bg-[#176b4b] text-sm font-bold text-white shadow-md shadow-emerald-900/15 transition hover:bg-[#11573c]"
        >
          <Plus size={18} strokeWidth={2.5} /> Catat transaksi
        </button>

        <nav className="mt-6 flex-1 space-y-1" aria-label="Navigasi utama">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex h-10 items-center gap-3 rounded-xl px-3 text-[13px] font-semibold transition",
                  active
                    ? "bg-emerald-50 text-emerald-800"
                    : "text-[#657269] hover:bg-[#f4f7f4] hover:text-[#25372c]",
                )}
              >
                <Icon size={18} strokeWidth={active ? 2.4 : 2} />
                {item.label}
                {active ? <span className="ml-auto size-1.5 rounded-full bg-emerald-600" /> : null}
              </Link>
            );
          })}
        </nav>

        <div className="mx-2 mb-3 rounded-2xl border border-emerald-100 bg-emerald-50/70 p-3">
          <div className="flex items-center gap-2 text-[11px] font-bold text-emerald-800">
            <ShieldCheck size={15} /> Tersinkron · Aman
          </div>
          <p className="mt-1.5 text-[10px] leading-4 text-emerald-800/70">
            Data tersimpan di PostgreSQL terkelola dan disinkronkan ke seluruh perangkat keluarga.
          </p>
        </div>
        <Link
          href="/pengaturan"
          className="mx-2 flex h-10 items-center gap-3 rounded-xl px-3 text-[13px] font-semibold text-[#657269] hover:bg-[#f4f7f4]"
        >
          <Settings size={18} /> Pengaturan
        </Link>
      </aside>

      <div className="lg:pl-[254px]">
        <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between border-b border-[#e6ebe7] bg-white/90 px-4 backdrop-blur-lg sm:px-6 lg:px-8">
          <div className="lg:hidden">
            <Brand compact />
          </div>
          <div className="hidden lg:block">
            <p className="text-xs font-semibold text-[#76827a]">Selasa, 2 Desember 2026</p>
            <p className="mt-0.5 text-sm font-bold text-[#27372d]">Selamat datang kembali 👋</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => syncNow()}
              className={cn(
                "hidden items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold transition sm:flex",
                !serverReachable
                  ? "border-amber-200 bg-amber-50 text-amber-800"
                  : pendingCount > 0
                    ? "border-sky-100 bg-sky-50 text-sky-700"
                    : "border-emerald-100 bg-emerald-50 text-emerald-700",
              )}
              title="Sinkronkan sekarang"
            >
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  !serverReachable
                    ? "bg-amber-500"
                    : syncStatus === "syncing"
                      ? "animate-pulse bg-sky-500"
                      : pendingCount > 0
                        ? "bg-sky-500"
                        : "bg-emerald-500",
                )}
              />
              {syncLabel}
            </button>
            <button
              type="button"
              aria-label="Notifikasi"
              onClick={() => notify("Cek tagihan yang akan jatuh tempo dalam 7 hari")}

              className="relative grid size-9 place-items-center rounded-full border border-[#e3e8e4] bg-white text-[#5e6c63] transition hover:bg-[#f5f8f5]"
            >
              <Bell size={17} />
              <span className="absolute right-2 top-2 size-1.5 rounded-full bg-rose-500 ring-2 ring-white" />
            </button>
            <button
              type="button"
              onClick={() =>
                notify(
                  `${user?.name ?? "Pengguna"} · ${
                    user?.role === "owner"
                      ? "Pemilik"
                      : user?.role === "admin"
                        ? "Admin"
                        : user?.role === "viewer"
                          ? "Viewer"
                          : "Anggota"
                  }`,
                )
              }
              className="grid size-9 place-items-center rounded-full bg-[#e5efe7] text-xs font-extrabold text-emerald-800"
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
        className="fixed inset-x-0 bottom-0 z-40 grid h-[76px] grid-cols-5 border-t border-[#e2e8e3] bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg lg:hidden"
        aria-label="Navigasi mobile"
      >
        {mobileNavigation.slice(0, 2).map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 text-[10px] font-bold",
                isActive(item.href) ? "text-emerald-700" : "text-[#849087]",
              )}
            >
              <Icon size={20} /> {item.label}
            </Link>
          );
        })}
        <div className="relative flex justify-center">
          <button
            type="button"
            onClick={() => setQuickAddOpen(true)}
            className="absolute -top-5 grid size-[58px] place-items-center rounded-full border-[5px] border-[#f5f7f4] bg-[#176b4b] text-white shadow-lg shadow-emerald-900/25 transition active:scale-95"
            aria-label="Catat transaksi"
          >
            <Plus size={25} strokeWidth={2.5} />
          </button>
          <span className="mt-[42px] text-[10px] font-bold text-[#849087]">Catat</span>
        </div>
        {mobileNavigation.slice(2).map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 text-[10px] font-bold",
                isActive(item.href) ? "text-emerald-700" : "text-[#849087]",
              )}
            >
              <Icon size={20} /> {item.label}
            </Link>
          );
        })}
      </nav>

      <QuickAdd open={quickAddOpen} onClose={() => setQuickAddOpen(false)} />
    </div>
  );
}
