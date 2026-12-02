# UangRumah

Aplikasi keuangan rumah tangga yang sederhana, lengkap, dan tersinkronisasi di HP, laptop, serta perangkat lain. Production memakai **Vercel + PostgreSQL terkelola** agar dapat diakses dari mana saja tanpa menyalakan server rumah.

## Status

**Backend PostgreSQL aktif** — Next.js berjalan di Vercel dan menyimpan data pada schema PostgreSQL khusus. Perangkat login dengan akun masing-masing dan menyinkronkan data melalui API. Pencatatan tetap berjalan offline dan perubahan dikirim ulang saat koneksi pulih.

Fitur yang tersedia:

- setup rumah tangga dan akun Owner pertama;
- login, logout, sesi HTTP-only, dan undangan anggota;
- peran Owner/Admin/Member/Viewer;
- dashboard saldo, arus kas, anggaran, dan tagihan;
- quick add pemasukan, pengeluaran, dan transfer;
- pencarian/filter transaksi;
- ubah limit anggaran;
- pembayaran tagihan yang otomatis membentuk transaksi;
- target tabungan, utang/piutang, dan dompet;
- sinkronisasi dua arah dengan outbox offline, mutation idempoten, versi entitas, dan tombstone;
- ekspor CSV/JSON;
- tampilan responsif untuk HP dan desktop;
- PWA app-shell dan service worker yang tidak meng-cache respons API;
- audit lisensi dependency.

## Menjalankan secara lokal

Prasyarat: Node.js 22+ dan npm.

```bash
cd apps/web
npm ci

# Terminal 1: PostgreSQL lokal pengujian
node scripts/local-postgres.mjs

# Terminal 2: aplikasi
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:55432/uangrumah \
  npx next dev --hostname 0.0.0.0 --port 3948
```

Buka `http://localhost:3948`. Script default `npm run dev` memakai port **3947**. Port 3000 tidak digunakan karena sudah dipakai proyek lain.

Pemeriksaan kualitas:

```bash
npm run lint
npx tsc --noEmit
npm run audit:licenses
npm run build
node scripts/test-api.mjs http://127.0.0.1:3948
```

## Struktur

```text
apps/web/                 Aplikasi Next.js/PWA + API
apps/web/src/server/      PostgreSQL, autentikasi, dan mesin sinkronisasi
apps/web/scripts/         PostgreSQL lokal, pengujian API, dan utilitas build
docs/                     Riset produk dan keputusan arsitektur
docs/open-source-license-audit.md
                          Daftar lisensi dependency terpasang
```

## Prinsip teknologi

- Next.js, React, TypeScript, Tailwind CSS, dan PostgreSQL.
- Deployment production di Vercel; database memakai koneksi PostgreSQL terkelola melalui environment variable.
- Tidak ada batas aplikasi buatan untuk jumlah transaksi, anggota, atau perangkat.
- Data pengguna dapat diekspor dalam format terbuka.
- Dependency memakai lisensi yang diizinkan proyek; lihat audit lisensi.

**Catatan:** Vercel dan PostgreSQL terkelola memiliki batas layanan masing-masing. Lampiran/file besar sebaiknya memakai object storage, bukan filesystem function Vercel.

## Dokumen

- [Riset produk dan product requirements](docs/riset-produk-uangrumah.md)
- [Arsitektur dan protokol sinkronisasi](docs/arsitektur-lan.md) — dokumen protokol masih berlaku; topologi LAN adalah arsip
- [Panduan deploy](apps/web/README.md)
- [Audit lisensi open source](docs/open-source-license-audit.md)