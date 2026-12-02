"use client";

import { useEffect } from "react";
import { Check, CircleAlert, Info, X } from "lucide-react";

export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function Card({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  // Tailwind tidak menggabungkan utility yang bertabrakan: yang menang adalah
  // urutan di stylesheet, bukan urutan className. Karena itu latar dan warna
  // border bawaan hanya dipasang bila pemanggil tidak menentukan sendiri.
  // Tanpa ini, kartu gelap (bg-[#0a4230]) bisa kembali putih sehingga teks
  // putih di dalamnya tidak terbaca.
  const extra = className ?? "";
  const tokens = extra.split(/\s+/).filter(Boolean);
  const borderColorPattern =
    /^border-(\[|#|transparent|current|white|black|emerald|amber|rose|slate|sky|stone|zinc|neutral|gray|green|teal|red|yellow|orange)/;
  const hasOwnBackground = tokens.some((token) => token.startsWith("bg-"));
  const hasOwnBorderColor = tokens.some((token) => borderColorPattern.test(token));
  const hidesBorder = tokens.some((token) => /^border-(0|none)$/.test(token));

  return (
    <div
      className={cn(
        "min-w-0 max-w-full rounded-[20px]",
        hidesBorder ? "" : "border",
        hasOwnBorderColor ? "" : "border-[#e3e7df]",
        hasOwnBackground ? "" : "bg-white/95 backdrop-blur-sm",
        "shadow-[0_1px_2px_rgba(8,51,38,0.025),0_10px_30px_-22px_rgba(8,51,38,0.18)]",
        extra,
      )}
    >
      {children}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 border-b border-[#e3e7df]/80 pb-6 sm:mb-7 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5">
          <span className="h-px w-6 bg-[#c39a3b]" />
          <p className="text-[10px] font-extrabold uppercase tracking-[0.19em] text-[#8a6a1f]">
            {eyebrow}
          </p>
        </div>
        <h1 className="mt-2.5 text-[28px] font-extrabold leading-[1.12] tracking-[-0.045em] text-[#102d22] sm:text-[34px]">
          {title}
        </h1>
        <p className="mt-2 max-w-2xl text-[13px] leading-6 text-[#647268]">{description}</p>
      </div>
      {action ? <div className="flex shrink-0 flex-wrap gap-2">{action}</div> : null}
    </div>
  );
}

export function SectionTitle({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <h2 className="text-[15px] font-extrabold tracking-[-0.02em] text-[#183429]">{title}</h2>
        {description ? <p className="mt-1 text-[11px] leading-5 text-[#647268]">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

const badgeTones = {
  green: "border border-emerald-200/70 bg-emerald-50 text-emerald-800",
  gold: "border border-amber-200/80 bg-amber-50 text-amber-800",
  amber: "border border-amber-200/80 bg-amber-50 text-amber-800",
  red: "border border-rose-200/80 bg-rose-50 text-rose-700",
  rose: "border border-rose-200/80 bg-rose-50 text-rose-700",
  blue: "border border-sky-200/80 bg-sky-50 text-sky-700",
  neutral: "border border-[#e2e6df] bg-[#f4f6f2] text-[#5f6d64]",
};

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: keyof typeof badgeTones;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-[0.08em]",
        badgeTones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function ProgressBar({
  value,
  max = 100,
  tone = "green",
  className,
}: {
  value: number;
  max?: number;
  tone?: "green" | "amber" | "red" | "blue";
  className?: string;
}) {
  const percentage = max > 0 ? (value / max) * 100 : 0;
  const tones = {
    green: "from-emerald-700 via-emerald-600 to-[#c39a3b]",
    amber: "from-[#b68128] to-[#d7b75e]",
    red: "from-rose-700 to-rose-500",
    blue: "from-sky-700 to-[#c39a3b]",
  };

  return (
    <div className={cn("h-2 overflow-hidden rounded-full bg-[#e9ede7]", className)}>
      <div
        className={cn("h-full rounded-full bg-gradient-to-r transition-all duration-500", tones[tone])}
        style={{ width: `${Math.min(100, Math.max(0, percentage))}%` }}
      />
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <span className="grid size-14 place-items-center rounded-2xl border border-amber-200/70 bg-amber-50 text-[#8a6a1f]">
        {icon}
      </span>
      <p className="mt-4 text-sm font-extrabold text-[#263b30]">{title}</p>
      <p className="mt-1.5 max-w-sm text-xs leading-5 text-[#647268]">{description}</p>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-[shimmer_1.8s_linear_infinite] rounded-xl bg-[linear-gradient(110deg,#edf0eb_30%,#f7f8f5_45%,#edf0eb_60%)] bg-[length:200%_100%]",
        className,
      )}
    />
  );
}

export function Toast({
  message,
  onClose,
}: {
  message: string;
  onClose: () => void;
}) {
  useEffect(() => {
    const timer = window.setTimeout(onClose, 3600);
    return () => window.clearTimeout(timer);
  }, [onClose]);

  return (
    <div
      role="status"
      className="fixed bottom-24 left-1/2 z-[80] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center gap-3 rounded-2xl border border-emerald-700/60 bg-[#0b3b2b] px-4 py-3.5 text-sm text-white shadow-[0_20px_50px_-12px_rgba(5,35,25,0.45)] sm:bottom-6 lg:left-auto lg:right-6 lg:translate-x-0"
    >
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#c39a3b] text-[#17241e]">
        <Check size={15} strokeWidth={3} />
      </span>
      <span className="flex-1 font-semibold">{message}</span>
      <button type="button" onClick={onClose} aria-label="Tutup notifikasi">
        <X size={17} />
      </button>
    </div>
  );
}

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-[#04150f]/55 p-0 backdrop-blur-[3px] sm:items-center sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-[92dvh] w-full overflow-y-auto rounded-t-[28px] border border-white/70 bg-[#fbfcf9] shadow-[0_30px_80px_-20px_rgba(4,21,15,0.5)] sm:max-w-xl sm:rounded-[24px]"
      >
        <div className="sticky top-0 z-10 border-b border-[#e6eae3] bg-[#fbfcf9]/95 px-5 py-4 backdrop-blur-md sm:px-6">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#d8ddd5] sm:hidden" />
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-extrabold tracking-[-0.03em] text-[#143326]">{title}</h2>
              {description ? <p className="mt-1 text-xs leading-5 text-[#647268]">{description}</p> : null}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="grid size-9 shrink-0 place-items-center rounded-full border border-[#e0e5dd] bg-white text-[#647268] transition hover:border-[#c39a3b] hover:text-[#7d591d]"
              aria-label="Tutup dialog"
            >
              <X size={17} />
            </button>
          </div>
        </div>
        <div className="p-5 sm:p-6">{children}</div>
      </div>
    </div>
  );
}

export function SyncPill({ status, pending }: { status: string; pending: number }) {
  if (pending > 0) {
    return <Badge tone="gold">{pending} perubahan lokal</Badge>;
  }

  if (status === "syncing") {
    return <Badge tone="blue">Menyinkronkan</Badge>;
  }

  if (status === "error") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200/80 bg-rose-50 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-[0.08em] text-rose-700">
        <CircleAlert size={11} /> Perlu perhatian
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/70 bg-emerald-50 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-[0.08em] text-emerald-800">
      <Info size={11} /> Tersinkron
    </span>
  );
}