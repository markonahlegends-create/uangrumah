# UangRumah Web

Aplikasi keuangan rumah tangga **LAN-only**: Next.js + SQLite berjalan pada satu komputer server rumah. HP, laptop, dan tablet pada Wi-Fi/LAN yang sama memakai data yang sama tanpa akun cloud, langganan, atau batas transaksi buatan vendor.

## Stack

- Next.js 16 / React 19 / TypeScript
- Tailwind CSS 4 dan Lucide icons
- SQLite melalui `better-sqlite3` (WAL, foreign keys, transaksi)
- Autentikasi email/password dengan scrypt dan sesi HTTP-only
- Sinkronisasi local-first: localStorage, outbox offline, mutation idempoten, versi entitas, dan cursor perubahan
- PWA app-shell untuk membuka antarmuka saat offline

Tidak menggunakan `next/font/google`, analytics, CDN wajib, atau layanan pihak ketiga saat runtime.

## Menjalankan server rumah

Prasyarat: Node.js 22+ dan npm.

```bash
cd apps/web
npm ci
npm run dev
```

Untuk pemakaian sehari-hari gunakan production build:

```bash
npm ci
npm run build
npm run start
```

Keduanya memakai port default **3947** dan listen pada `0.0.0.0`.

- Dari komputer server: `http://localhost:3947`
- Dari perangkat lain: `http://IP-LAN-SERVER:3947` (contoh `http://192.168.1.10:3947`)
- Jangan expose development server ke internet publik. Untuk akses di luar rumah gunakan VPN yang Anda kelola sendiri.

Saat pertama dibuka, buat **rumah tangga dan akun pemilik**. Setelah itu pemilik/admin dapat membuat kode undangan dari menu **Anggota**. Anggota mendaftar dengan kode tersebut dan memiliki password sendiri.

## Skrip

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build dan type check |
| `npm run start` | Menjalankan hasil build |
| `npm run lint` | ESLint |
| `npm run audit:licenses` | Audit lisensi ke `docs/open-source-license-audit.md` |

## Data dan backup

- Database default: `apps/web/data/uangrumah.sqlite` (mode WAL).
- Lokasi dapat diubah dengan `DATABASE_PATH` (lihat `.env.example`).
- Hentikan server atau gunakan SQLite backup API sebelum menyalin berkas database. Simpan salinan `uangrumah.sqlite` beserta `-wal`/`-shm` bila server masih berjalan.
- Ekspor CSV/JSON tersedia di aplikasi untuk portabilitas data.
- Direktori `data/` dan `backups/` tidak masuk Git.

## Perilaku sinkronisasi

- Setiap perangkat menyimpan cache lokal dan **outbox** perubahan.
- Pencatatan tetap berhasil saat server mati/tidak terjangkau; status menjadi offline dan perubahan dikirim ulang saat koneksi pulih, aplikasi dibuka/dilanjutkan, atau tombol sinkronisasi ditekan.
- Klien mengirim UUID mutation. Server menyimpan hasil mutation sehingga pengiriman ulang tidak menggandakan transaksi.
- Setiap entitas memiliki `version`. Perubahan dengan `baseVersion` usang menghasilkan konflik; server mengembalikan entitas terbaru dan klien mengganti cache lokal dengan versi server.
- Penghapusan memakai tombstone agar perangkat lain ikut menghapus data.
- Cursor `seq` monotonik dipakai untuk menarik perubahan inkremental per rumah tangga.
- Saldo dompet dihitung dari saldo awal dan seluruh transaksi, sehingga transfer/top-up tidak dihitung sebagai pemasukan atau pengeluaran.

## Deploy publik tanpa Vercel

Gunakan **Coolify** (PaaS self-hosted open source) atau **Docker Compose + Caddy**. Repository ini menyediakan `Dockerfile`, `docker-compose.yml`, `Caddyfile`, dan workflow GitHub Actions untuk membangun image `ghcr.io/markonahlegends-create/uangrumah:latest` untuk amd64/arm64.

Langkah lengkap, termasuk HTTPS otomatis dan persistent volume SQLite, ada di `docs/deploy-public.md`.

## Keamanan

- Password di-hash dengan scrypt; token sesi disimpan sebagai hash SHA-256 di database dan dikirim melalui cookie HTTP-only.
- Seluruh query sinkronisasi dibatasi oleh `household_id` pengguna.
- Peran: Owner/Admin dapat membuat undangan; Viewer tidak dapat mengubah data.
- Tidak ada rate limiting atau HTTPS bawaan. Gunakan hanya di jaringan tepercaya; aktifkan `COOKIE_SECURE=true` bila di belakang reverse proxy HTTPS.

## Catatan pengujian

Pemeriksaan yang dijalankan pada revisi ini:

- `npm run lint` lulus.
- `npx tsc --noEmit` lulus.
- `npm run build` lulus.
- Seluruh route halaman, manifest, service worker, dan API health mengembalikan HTTP 200 pada production server.
- Pengujian API dua pengguna: setup pemilik, login, undangan, registrasi anggota, pull awal, push transaksi, idempotensi mutation, konflik versi, update, tombstone delete, dan penolakan akses tanpa sesi.
- Pengujian klien dengan React test renderer: login, pull data server, pencatatan online, antrean offline, sinkronisasi setelah koneksi pulih, logout, dan visibilitas data lintas akun pada perangkat berbeda.

Grafik tren enam bulan masih ilustratif. Impor CSV/XLSX, OCR struk, notifikasi, dan integrasi kalender terbuka belum diaktifkan.