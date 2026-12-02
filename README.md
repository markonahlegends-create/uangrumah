# UangRumah

Aplikasi keuangan rumah tangga yang sederhana, lengkap, dan dapat di-self-host. Proyek ini menggunakan software free/open source tanpa kuota vendor untuk fitur inti.

## Status

**Backend LAN aktif** — satu komputer server rumah menjalankan Next.js + SQLite. Perangkat pada Wi-Fi/LAN yang sama dapat login dengan akun masing-masing dan menyinkronkan data. Pencatatan tetap berjalan offline dan perubahan dikirim ulang saat server kembali terjangkau.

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
npm run dev -- --hostname 0.0.0.0
```

Buka `http://localhost:3947`. Untuk production:

```bash
npm run build
npm run start
```

Perangkat lain pada jaringan yang sama membuka `http://IP-LAN-SERVER:3947`.

Port default **3947** dipilih agar tidak bentrok dengan port 3000 yang umum dipakai proyek lain.

Pemeriksaan kualitas:

```bash
npm run lint
npx tsc --noEmit
npm run audit:licenses
npm run build
```

## Struktur

```text
apps/web/                 Aplikasi Next.js/PWA + API LAN
apps/web/src/server/      SQLite, autentikasi, dan mesin sinkronisasi
apps/web/data/            Database SQLite lokal (tidak masuk Git)
docs/                     Riset produk dan keputusan arsitektur
docs/arsitektur-lan.md    Topologi, API, protokol sync, dan batasan
docs/open-source-license-audit.md
                          Daftar lisensi dependency terpasang
```

## Prinsip teknologi

- Next.js, React, TypeScript, Tailwind CSS, dan SQLite.
- Tidak ada dependensi wajib pada Vercel, Supabase Cloud, Google Calendar, Google Fonts, atau layanan cloud proprietary.
- Satu server rumah atau VM publik; tanpa tunnel atau exposur internet wajib.
- Deploy publik memakai Coolify/Docker/Caddy, bukan Vercel. Image multi-arsitektur dibangun melalui GitHub Actions.
- Data pengguna dapat diekspor dalam format terbuka dan database SQLite dapat dicadangkan langsung.
- Tidak ada batas aplikasi buatan untuk jumlah transaksi, anggota, atau perangkat; kapasitas mengikuti hardware.

**Catatan:** open source dan tanpa biaya lisensi tidak berarti biaya operasional nol. Hardware, listrik, internet, backup, dan maintenance tetap diperlukan. Komputer server harus menyala agar perangkat lain dapat sinkronisasi.

## Dokumen

- [Riset produk dan product requirements](docs/riset-produk-uangrumah.md)
- [Arsitektur LAN dan protokol sinkronisasi](docs/arsitektur-lan.md)
- [Deploy publik tanpa Vercel](docs/deploy-public.md)
- [Audit lisensi open source](docs/open-source-license-audit.md)