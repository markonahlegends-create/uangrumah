# Arsitektur LAN UangRumah

**Tanggal:** 2 Desember 2026  
**Status:** arsip topologi LAN; production sekarang berjalan di Vercel + PostgreSQL terkelola. Protokol sinkronisasi di bawah tetap berlaku.

## 1. Topologi

```
HP / laptop / tablet (PWA)
          │  Wi-Fi / LAN
          ▼
Komputer server rumah
  Next.js (antarmuka + Route Handlers)
  SQLite (data/uangrumah.sqlite)
```

- Satu komputer server menjadi sumber kebenaran.
- Tidak ada Supabase Cloud, Vercel, tunnel, Google API, atau layanan vendor wajib.
- Komputer server harus menyala agar perangkat lain dapat login dan sinkronisasi.
- Semua dependensi runtime bersifat open source dan dapat dipasang dari registry publik saat build.

## 2. Model data server

| Tabel | Fungsi |
|---|---|
| `users` | Akun individual, email unik, hash scrypt |
| `households` | Rumah tangga |
| `household_members` | Keanggotaan dan peran Owner/Admin/Member/Viewer |
| `sessions` | Hash token sesi, kedaluwarsa 30 hari |
| `invites` | Kode undangan sekali pakai, kedaluwarsa 7 hari |
| `entities` | Dokumen JSON per koleksi dengan `version` dan tombstone |
| `changes` | Log perubahan dengan `seq` monotonik untuk sinkronisasi inkremental |
| `mutations` | Hasil mutation untuk idempotensi |

Koleksi yang disinkronkan: `transactions`, `wallets`, `budgets`, `bills`, `goals`, dan `debts`.

## 3. API

| Endpoint | Akses | Fungsi |
|---|---|---|
| `GET /api/setup/status` | Publik di LAN | Mengetahui apakah pemilik pertama sudah dibuat |
| `POST /api/setup` | Hanya saat belum ada user | Membuat rumah tangga dan Owner pertama |
| `POST /api/auth/register` | Publik di LAN | User pertama atau pendaftaran dengan kode undangan |
| `POST /api/auth/login` | Publik di LAN | Membuat sesi |
| `POST /api/auth/logout` | Publik | Menghapus sesi |
| `GET /api/auth/me` | Login | Profil pengguna aktif |
| `GET /api/household/members` | Login | Daftar anggota rumah tangga |
| `POST /api/household/invite` | Owner/Admin | Membuat kode undangan |
| `GET /api/sync/pull?cursor=&limit=` | Login | Menarik perubahan setelah cursor |
| `POST /api/sync/push` | Member ke atas | Mengirim maksimal 100 mutation |
| `GET /api/health` | Publik di LAN | Pemeriksaan kesehatan dan database |

## 4. Protokol sinkronisasi

### Mutation

```json
{
  "id": "uuid-mutation",
  "collection": "transactions",
  "entityId": "uuid-entitas",
  "operation": "put",
  "baseVersion": 0,
  "data": { "id": "uuid-entitas", "type": "expense", "amount": 45000 }
}
```

Hasil per mutation: `applied`, `conflict`, atau `error`.

- **Idempoten:** `mutations.id` disimpan bersama hasilnya. Retry dengan ID sama mengembalikan hasil yang sama.
- **Versi:** entitas baru mulai dari versi 1. Update menaikkan versi. `baseVersion` yang tidak cocok menghasilkan konflik dan entitas server terbaru.
- **Tombstone:** delete menyimpan `deleted_at`; pull mengembalikan `data: null`.
- **Cursor:** klien menyimpan `seq` terakhir. Server mengembalikan `nextCursor` dan `hasMore`.
- **Isolasi:** semua query memakai `household_id` dari sesi, bukan dari input klien.

### Alur klien

1. Perubahan ditulis ke state dan localStorage lebih dahulu.
2. Mutation masuk outbox dengan `baseVersion` lokal.
3. Sinkronisasi berjalan setelah perubahan, setiap 20 detik, saat online kembali, dan saat aplikasi terlihat lagi.
4. Push outbox diproses berurutan; hasil konflik/error mengeluarkan mutation terkait dari antrean.
5. Pull inkremental menggabungkan perubahan perangkat lain. Entitas yang masih memiliki mutation lokal tidak ditimpa sampai outbox selesai.
6. Jika server tidak terjangkau, outbox tetap tersimpan dan status menjadi offline.

## 5. Aturan akuntansi yang dipertahankan

- Transfer dan top-up e-wallet bukan income/expense.
- Saldo dompet dihitung dari `openingBalance` dan transaksi, sehingga tidak bergantung pada urutan update saldo antar-perangkat.
- Saldo awal dan penyesuaian tidak masuk income/expense.
- Anggaran memakai tanggal transaksi.
- Struktur data disiapkan untuk split, refund, recurring, dan rekonsiliasi pada iterasi berikutnya.

## 6. Batasan yang diketahui

- Belum ada HTTPS dan rate limiting bawaan; gunakan hanya pada jaringan tepercaya.
- Konflik diselesaikan dengan versi server untuk item yang sama; belum ada merge per-field atau UI resolusi konflik.
- Pencarian, filter, dan laporan berjalan pada cache lokal perangkat.
- Grafik tren enam bulan masih ilustratif.
- Belum ada impor CSV/XLSX, OCR struk, notifikasi anggota, dan integrasi kalender terbuka.
- Backup otomatis terjadwal belum diaktifkan; gunakan backup SQLite dan ekspor JSON secara berkala.