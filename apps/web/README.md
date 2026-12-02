# UangRumah Web

Aplikasi keuangan rumah tangga **local-first** yang tersinkronisasi di HP, laptop, dan perangkat lain. Target production adalah **Vercel + PostgreSQL terkelola** (Supabase/Neon/Vercel Postgres), sehingga tidak ada server rumah atau komputer yang harus selalu menyala.

## Stack

- Next.js 16 / React 19 / TypeScript
- Tailwind CSS 4 dan Lucide icons
- PostgreSQL melalui `pg` (schema khusus `uangrumah`, JSONB, transaksi, advisory lock)
- Autentikasi email/password dengan scrypt dan sesi HTTP-only
- Sinkronisasi local-first: localStorage, outbox offline, mutation idempoten, versi entitas, tombstone, dan cursor perubahan
- PWA app-shell; respons API tidak pernah di-cache service worker

Tidak menggunakan `next/font/google`, analytics, CDN wajib, atau layanan pihak ketiga saat runtime.

## Environment variable

| Variabel | Wajib | Keterangan |
|---|---|---|
| `DATABASE_URL` | Ya | Connection string PostgreSQL. Untuk Supabase gunakan pooler transaction mode (port 6543). |
| `DATABASE_SSL` | Tidak | `require` atau `disable`. Default: SSL aktif untuk host non-localhost. |
| `DATABASE_POOL_MAX` | Tidak | Jumlah koneksi per instance, default 5. |
| `COOKIE_SECURE` | Tidak | Otomatis aktif pada production; dapat dipaksa `true` untuk HTTPS di luar production. |

Skema dan indeks dibuat otomatis saat request pertama jika belum ada. Untuk kontrol produksi, skema yang sama juga dapat diterapkan melalui migrasi SQL sebelum deployment.

## Menjalankan secara lokal

Prasyarat: Node.js 22+ dan npm.

```bash
cd apps/web
npm ci

# Terminal 1: PostgreSQL lokal untuk pengujian (port 55432)
node scripts/local-postgres.mjs

# Terminal 2: aplikasi (port 3948 agar tidak bentrok)
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:55432/uangrumah \
  npx next dev --hostname 0.0.0.0 --port 3948
```

Buka `http://localhost:3948`.

Script npm default memakai port **3947**:

```bash
DATABASE_URL=postgresql://... npm run dev
DATABASE_URL=postgresql://... npm run build
DATABASE_URL=postgresql://... npm run start
```

Jangan gunakan port 3000 karena sudah dipakai proyek lain.

## Deploy ke Vercel

1. Buat project Vercel dengan root directory `apps/web` dan framework Next.js.
2. Tambahkan environment variable `DATABASE_URL` (serta `DATABASE_SSL=require` bila perlu) untuk production, preview, dan development.
3. Deploy. Tidak ada build command khusus; `next build` dipakai otomatis.
4. Buka URL production, buat rumah tangga dan akun Owner pertama.
5. Dari menu **Anggota**, buat kode undangan untuk pasangan/anggota keluarga. Setiap orang memakai akun dan password sendiri.

Connection string dan password database tidak disimpan di repository. Gunakan Supabase pooler atau PostgreSQL terkelola lain yang dapat diakses dari region function Vercel.

## Skrip

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Development server pada port 3947 |
| `npm run build` | Production build dan type check |
| `npm run start` | Menjalankan hasil build |
| `npm run lint` | ESLint |
| `npm run audit:licenses` | Audit lisensi dependency |
| `node scripts/local-postgres.mjs` | PostgreSQL lokal untuk pengujian |
| `node scripts/test-api.mjs <base-url>` | Pengujian API end-to-end |

## Perilaku sinkronisasi

- Setiap perangkat menyimpan cache lokal dan **outbox** perubahan.
- Pencatatan tetap berhasil saat offline; perubahan dikirim ulang saat koneksi pulih, aplikasi dibuka/dilanjutkan, atau tombol sinkronisasi ditekan.
- Klien mengirim UUID mutation. Server menyimpan hasil mutation sehingga pengiriman ulang tidak menggandakan transaksi.
- Setiap entitas memiliki `version`. Perubahan dengan `baseVersion` usang menghasilkan konflik; server mengembalikan entitas terbaru dan klien mengganti cache lokal dengan versi server.
- Penghapusan memakai tombstone agar perangkat lain ikut menghapus data.
- Cursor `seq` monotonik dipakai untuk menarik perubahan inkremental per rumah tangga.
- Saldo dompet dihitung dari saldo awal dan seluruh transaksi, sehingga transfer/top-up tidak dihitung sebagai pemasukan atau pengeluaran.
- Seluruh query data dibatasi oleh `household_id` pengguna yang login.

## Keamanan

- Password di-hash dengan scrypt; token sesi disimpan sebagai hash SHA-256 di database dan dikirim melalui cookie HTTP-only, SameSite=Lax, Secure pada production.
- Peran: Owner/Admin dapat membuat undangan; Viewer tidak dapat mengubah data.
- Isolasi data rumah tangga diterapkan di setiap query sinkronisasi.
- Mutation diproses dalam transaksi PostgreSQL dengan advisory lock per entitas untuk mencegah lost update dan duplikasi.

## Catatan pengujian

Pemeriksaan pada revisi PostgreSQL/Vercel:

- `npm run lint`, `npx tsc --noEmit`, dan `npm run build` lulus.
- Pengujian API dua pengguna terhadap PostgreSQL: setup pemilik, login, undangan, registrasi anggota, pull awal, push transaksi, idempotensi mutation, konflik versi, update, tombstone delete, dan penolakan akses tanpa sesi.
- Pengujian terhadap URL production Vercel setelah deployment.

Grafik tren enam bulan masih ilustratif. Impor CSV/XLSX, OCR struk, notifikasi, dan integrasi kalender terbuka belum diaktifkan.