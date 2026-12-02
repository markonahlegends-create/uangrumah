"use client";

import { useState } from "react";
import { House, ShieldCheck, WifiOff } from "lucide-react";
import { useFinance } from "./finance-provider";

export function AuthScreen() {
  const {
    authStatus,
    serverReachable,
    login,
    register,
    setupHousehold,
  } = useFinance();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [householdName, setHouseholdName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (authStatus === "loading") {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f5f7f4] px-5">
        <div className="text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-[20px] bg-[#176b4b] text-white shadow-lg shadow-emerald-900/20">
            <House size={28} strokeWidth={2.3} />
          </span>
          <p className="mt-5 text-lg font-extrabold tracking-[-0.03em] text-[#183428]">
            UangRumah
          </p>
          <p className="mt-1 text-xs text-[#7b887f]">
            Menghubungkan ke server rumah…
          </p>
        </div>
      </main>
    );
  }

  const isSetup = authStatus === "setup";
  const isRegister = !isSetup && mode === "register";

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      let result: string | null;
      if (isSetup) {
        result = await setupHousehold({
          householdName,
          name,
          email,
          password,
        });
      } else if (isRegister) {
        result = await register({
          name,
          email,
          password,
          inviteCode: inviteCode.trim() || undefined,
        });
      } else {
        result = await login(email, password);
      }
      if (result) setError(result);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#f5f7f4] px-4 py-8 sm:px-6 lg:grid lg:grid-cols-[1.05fr_1fr] lg:p-0">
      <section className="relative hidden overflow-hidden bg-[#155b40] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-emerald-400/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-1/4 size-96 rounded-full bg-lime-300/10 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-[15px] bg-white/15">
            <House size={23} strokeWidth={2.3} />
          </span>
          <span>
            <span className="block text-xl font-extrabold tracking-[-0.04em]">
              UangRumah
            </span>
            <span className="block text-[11px] font-semibold text-emerald-100/70">
              Keuangan keluarga, satu tempat
            </span>
          </span>
        </div>
        <div className="relative max-w-lg">
          <h1 className="text-4xl font-extrabold leading-[1.12] tracking-[-0.045em]">
            Satu catatan keuangan untuk seluruh keluarga.
          </h1>
          <p className="mt-5 text-sm leading-7 text-emerald-50/75">
            Satu catatan untuk HP, laptop, dan tablet. Data rumah tangga
            tersimpan permanen di cloud dan tetap bisa dicatat saat offline—tanpa
            batas transaksi atau anggota buatan aplikasi.
          </p>
          <div className="mt-8 grid gap-3 text-xs font-semibold text-emerald-50/85">
            {["Database PostgreSQL terkelola", "Tetap bisa mencatat saat offline", "Sinkron di semua perangkat"].map(
              (item) => (
                <div key={item} className="flex items-center gap-2.5">
                  <span className="grid size-6 place-items-center rounded-full bg-emerald-300/20 text-emerald-200">
                    ✓
                  </span>
                  {item}
                </div>
              ),
            )}
          </div>
        </div>
        <p className="relative text-[11px] text-emerald-100/55">
          Data dienkripsi saat dikirim dan dilindungi sesi HTTP-only.
        </p>
      </section>

      <section className="flex items-center justify-center lg:px-12">
        <div className="w-full max-w-[440px]">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <span className="grid size-11 place-items-center rounded-[15px] bg-[#176b4b] text-white shadow-md shadow-emerald-900/20">
              <House size={23} strokeWidth={2.3} />
            </span>
            <span>
              <span className="block text-xl font-extrabold tracking-[-0.04em] text-[#183428]">
                UangRumah
              </span>
              <span className="block text-[11px] font-semibold text-[#7b887f]">
                Keuangan keluarga, satu tempat
              </span>
            </span>
          </div>

          <div className="rounded-[28px] border border-[#e4eae5] bg-white p-6 shadow-xl shadow-emerald-950/5 sm:p-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-700">
              {isSetup ? "Penyiapan awal" : isRegister ? "Bergabung" : "Selamat datang"}
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-[-0.035em] text-[#1c2d23]">
              {isSetup
                ? "Siapkan server rumah"
                : isRegister
                  ? "Buat akun keluarga"
                  : "Masuk ke UangRumah"}
            </h2>
            <p className="mt-2 text-xs leading-5 text-[#78857c]">
              {isSetup
                ? "Buat rumah tangga dan akun pemilik pertama pada komputer server ini."
                : isRegister
                  ? "Gunakan kode undangan dari pemilik atau admin keluarga."
                  : "Gunakan akun yang terdaftar pada server rumah Anda."}
            </p>

            {!serverReachable ? (
              <div className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
                <WifiOff size={18} className="mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-bold">Server tidak terjangkau</p>
                  <p className="mt-1 text-[11px] leading-5 text-amber-800/80">
                    Periksa koneksi internet Anda. Pencatatan offline tetap
                    tersedia dan akan disinkronkan saat server kembali terjangkau.
                  </p>
                  <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="mt-2 text-[11px] font-bold underline"
                  >
                    Coba hubungkan lagi
                  </button>
                </div>
              </div>
            ) : null}

            <form onSubmit={submit} className="mt-6 space-y-4">
              {isSetup ? (
                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold text-[#56635b]">
                    Nama rumah tangga
                  </span>
                  <input
                    required
                    minLength={2}
                    value={householdName}
                    onChange={(event) => setHouseholdName(event.target.value)}
                    placeholder="Contoh: Keluarga Cemara"
                    className="h-12 w-full rounded-xl border border-[#dfe6e1] bg-white px-3.5 text-sm outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                  />
                </label>
              ) : null}

              {isSetup || isRegister ? (
                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold text-[#56635b]">
                    Nama lengkap
                  </span>
                  <input
                    required
                    minLength={2}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Nama Anda"
                    className="h-12 w-full rounded-xl border border-[#dfe6e1] bg-white px-3.5 text-sm outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                  />
                </label>
              ) : null}

              <label className="block">
                <span className="mb-1.5 block text-xs font-bold text-[#56635b]">
                  Email
                </span>
                <input
                  required
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="nama@contoh.local"
                  className="h-12 w-full rounded-xl border border-[#dfe6e1] bg-white px-3.5 text-sm outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-bold text-[#56635b]">
                  Password
                </span>
                <input
                  required
                  type="password"
                  minLength={8}
                  autoComplete={isSetup || isRegister ? "new-password" : "current-password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Minimal 8 karakter"
                  className="h-12 w-full rounded-xl border border-[#dfe6e1] bg-white px-3.5 text-sm outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                />
              </label>

              {isRegister ? (
                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold text-[#56635b]">
                    Kode undangan
                  </span>
                  <input
                    required
                    value={inviteCode}
                    onChange={(event) =>
                      setInviteCode(event.target.value.toUpperCase())
                    }
                    placeholder="Kode dari pemilik keluarga"
                    className="h-12 w-full rounded-xl border border-[#dfe6e1] bg-white px-3.5 text-sm font-semibold uppercase tracking-[0.12em] outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                  />
                </label>
              ) : null}

              {error ? (
                <p
                  role="alert"
                  className="rounded-xl border border-rose-100 bg-rose-50 px-3.5 py-3 text-xs font-medium leading-5 text-rose-700"
                >
                  {error}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={submitting}
                className="h-[52px] w-full rounded-2xl bg-[#176b4b] text-sm font-bold text-white shadow-lg shadow-emerald-900/15 transition hover:bg-[#11573c] disabled:cursor-not-allowed disabled:bg-[#bdc7c0] disabled:shadow-none"
              >
                {submitting
                  ? "Memproses…"
                  : isSetup
                    ? "Buat rumah tangga"
                    : isRegister
                      ? "Gabung ke keluarga"
                      : "Masuk"}
              </button>
            </form>

            {!isSetup ? (
              <p className="mt-5 text-center text-xs text-[#7b867f]">
                {isRegister ? "Sudah punya akun?" : "Punya kode undangan?"}{" "}
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setMode(isRegister ? "login" : "register");
                  }}
                  className="font-bold text-emerald-700 hover:underline"
                >
                  {isRegister ? "Masuk" : "Daftar sebagai anggota"}
                </button>
              </p>
            ) : null}
          </div>

          <p className="mt-5 flex items-center justify-center gap-2 text-center text-[11px] leading-5 text-[#849087]">
            <ShieldCheck size={14} className="shrink-0 text-emerald-700" />
            Akun dan data disimpan pada server rumah, bukan di cloud.
          </p>
        </div>
      </section>
    </main>
  );
}