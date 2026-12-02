# Riset Produk UangRumah

**Tanggal:** 2 Desember 2026  
**Status:** Draft revisi FOSS — prototype frontend lokal tersedia untuk review  
**Batasan baru:** seluruh tools dan dependensi wajib free/open source, dapat di-self-host, serta tidak memiliki kuota langganan untuk fitur inti. Lihat addendum pada Bagian 15.

> **Pembaruan implementasi:** tahap aktif menggunakan **Next.js + SQLite pada satu server rumah (LAN-only)**, bukan Supabase. Topologi, API, dan protokol sinkronisasi terbaru dijelaskan di [docs/arsitektur-lan.md](arsitektur-lan.md). Bagian yang menyebut PostgreSQL/Supabase self-hosted dipertahankan sebagai eksplorasi arsitektur awal.
**Tujuan:** Merancang aplikasi keuangan rumah tangga yang lengkap, mudah, praktis, dan tersinkronisasi di HP, laptop, tablet, serta browser.

---

## 1. Ringkasan eksekutif

Rekomendasi utama:

> **UangRumah sebaiknya menjadi aplikasi pencatatan dan perencanaan keuangan rumah tangga dengan tampilan sederhana, tetapi mesin data dan laporan yang lengkap.**

Pendekatan yang disarankan adalah menggabungkan:

- **kecepatan input ala Monefy**;
- **multi-dompet dan shared wallet ala Spendee**;
- **kelengkapan utang, tabungan, dan transaksi berulang ala Money Lover**;
- **perencanaan tujuan dan kolaborasi ala YNAB**;
- **metode amplop opsional ala Goodbudget**, tanpa memaksa semua pengguna memakainya;
- **batas data pribadi/bersama ala Wallet dan Honeydue**.

Nilai pembeda yang paling relevan untuk pengguna Indonesia:

1. Input transaksi umum selesai dalam target **kurang dari 10 detik**.
2. Mendukung uang tunai, banyak rekening bank, e-wallet, kartu kredit/paylater, dan transfer antar-dompet dengan benar.
3. Bisa dipakai pasangan/keluarga dengan akun masing-masing, bukan berbagi password.
4. Bisa mencatat saat offline dan menyinkronkan tanpa duplikasi saat kembali online.
5. Mendukung periode anggaran tanggal gajian, bukan hanya tanggal 1 setiap bulan.
6. Laporan sederhana di permukaan, tetapi rincian, lampiran, histori, dan ekspor tersedia saat dibutuhkan.

**Rekomendasi teknologi (revisi FOSS):** mulai sebagai **Progressive Web App (PWA)** dengan Next.js/TypeScript yang dijalankan pada Node.js/Docker server sendiri. Gunakan PostgreSQL serta Supabase **self-hosted** untuk Auth–Database–Realtime–Storage, dengan Caddy sebagai reverse proxy/HTTPS. Satu codebase dapat dipakai di Android, iPhone, tablet, Windows, macOS, dan browser. Tidak ada dependensi wajib pada Vercel, Supabase Cloud, Google Calendar, maupun layanan cloud proprietary lainnya. Kapasitas dan kecepatannya ditentukan oleh hardware sendiri, bukan kuota vendor.

**Yang tidak disarankan untuk rilis awal:** integrasi otomatis dengan kredensial bank, pembayaran/tagihan langsung, SMS scraping, atau AI sebagai fondasi. Semuanya menambah risiko dan kompleksitas sebelum kebiasaan mencatat pengguna terbukti.

---

## 2. Metode dan batas riset

Riset ini merupakan **desk research** terhadap:

- halaman resmi fitur Money Lover, Spendee, Monefy, Goodbudget, YNAB, Wallet, dan Honeydue;
- dokumentasi teknis PWA, Web Push, Supabase Auth/Realtime, dan penyimpanan offline;
- diskusi pengguna mengenai kelelahan input manual, kekhawatiran memberikan akses bank, dan kebutuhan aplikasi rumah tangga.

Belum dilakukan:

- pengujian langsung setiap aplikasi berbayar;
- wawancara pengguna Indonesia;
- verifikasi harga dan cakupan bank lokal;
- pengujian usability terhadap desain UangRumah.

Karena itu, kesimpulan produk di bawah adalah rekomendasi berbasis pola pasar dan risiko teknis, bukan klaim bahwa semua pengguna Indonesia memiliki kebutuhan yang sama. Validasi dengan 5–7 rumah tangga tetap disarankan sebelum development penuh.

---

## 3. Hasil benchmarking

| Produk | Kekuatan yang terlihat | Pelajaran untuk UangRumah |
|---|---|---|
| **Monefy** | Menonjolkan pencatatan sederhana, kategori visual, pengingat, transaksi berulang, dan kemudahan penggunaan. | Form transaksi harus amount-first dan tidak langsung menampilkan puluhan field. Kesederhanaan adalah fitur, bukan kekurangan. |
| **Money Lover** | Mencakup transaksi cepat, laporan, multi-perangkat, transaksi berulang, multi-mata uang, saving plan, serta debt/loan. | Cakupan fitur ini mendekati kebutuhan “lengkap”, tetapi harus ditata bertahap agar layar utama tidak penuh. |
| **Spendee** | Multi-wallet, shared wallet, web/mobile sync, kategori dan label, scheduled payments, receipt scanning, ekspor, serta pengenalan transfer antar-akun. | Shared wallet dan semantik transfer harus menjadi fondasi. Transfer antar-dompet sendiri tidak boleh dihitung sebagai pemasukan atau pengeluaran. |
| **Goodbudget** | Envelope budgeting, sinkronisasi anggaran rumah tangga, tujuan pengeluaran besar, dan pelacakan pelunasan utang. | Pengguna perlu perencanaan, bukan hanya histori. Namun metode amplop sebaiknya menjadi pilihan, bukan kewajiban. |
| **YNAB** | Zero-based budgeting, akses offline dan sinkronisasi, subscription sharing hingga enam orang, goal tracking, loan calculator, serta laporan net worth. | Kolaborasi, tujuan, dan akses offline meningkatkan nilai aplikasi. Trade-off-nya adalah kurva belajar dan disiplin metode. |
| **Wallet by BudgetBakers** | Budget, planned payments, multi-currency, impor CSV/XLS/OFX, group sharing, akun yang dapat dipilih untuk dibagikan/dibiarkan privat, dan net worth. | Kelengkapan harus disertai batas privasi yang jelas antara anggota rumah tangga. |
| **Honeydue** | Dirancang untuk pasangan; pengguna memilih apa yang dibagikan, dilengkapi tagihan, aktivitas, dan percakapan. | Aspek “membicarakan uang bersama” penting. Aktivitas dan komentar dapat membantu, tetapi chat penuh bukan prioritas awal. |

Sumber resmi: [Money Lover](https://moneylover.me/), [Spendee Features](https://www.spendee.com/features/), [Monefy](https://www.monefy.com/), [Goodbudget](https://goodbudget.com/what-you-get/), [YNAB Features](https://www.ynab.com/features), [Wallet](https://budgetbakers.com/en/products/wallet/), dan [Honeydue](https://www.honeydue.com/).

### 3.1 Masalah pengguna yang perlu dihindari

Dalam diskusi pengguna, dua keluhan yang berulang adalah:

- pencatatan manual terasa melelahkan sehingga aplikasi akhirnya ditinggalkan;
- pengguna menginginkan otomatisasi, tetapi tidak selalu nyaman memberikan kredensial atau akses bank.

Ini adalah sinyal kualitatif, bukan survei representatif. Lihat diskusi di [r/fintech](https://www.reddit.com/r/fintech/comments/1mpq8bx/what_are_the_difficulties_facing_while_using_the/) dan [Hacker News](https://news.ycombinator.com/item?id=34816632).

**Implikasinya:**

1. Jangan mengandalkan kemauan pengguna mengisi form panjang setiap hari.
2. Sediakan transaksi cepat, transaksi berulang, template, duplikasi, dan entri massal.
3. Manual-first harus tetap terasa berguna tanpa koneksi bank.
4. Impor CSV/XLSX dan OCR struk lebih layak dipertimbangkan sebelum agregasi bank.
5. Otomasi harus dapat dikoreksi dan menjelaskan asal kategorinya.

---

## 4. Definisi produk

### 4.1 Visi

**Satu sumber kebenaran untuk uang rumah tangga: cepat dicatat, mudah dipahami, dan adil untuk semua anggota keluarga.**

### 4.2 Target pengguna awal

1. **Pasangan muda** — ingin menyatukan sebagian pengeluaran tanpa kehilangan privasi pribadi.
2. **Keluarga dengan anak** — banyak pos rutin: sekolah, belanja, listrik, kesehatan, cicilan, dan tabungan.
3. **Individu yang mengelola keuangan keluarga** — membutuhkan catatan lengkap dan laporan bulanan.
4. **Rumah tangga dengan penghasilan tidak tetap** — membutuhkan periode anggaran fleksibel dan perencanaan tagihan.

### 4.3 Jobs to be done

- “Saat saya bertransaksi, saya ingin mencatatnya dalam hitungan detik agar tidak lupa.”
- “Saat suami/istri mencatat, saya ingin melihat data yang sama tanpa meminta screenshot.”
- “Sebelum pengeluaran besar, saya ingin tahu saldo dan sisa anggaran yang benar-benar tersedia.”
- “Setiap awal periode gajian, saya ingin menyiapkan pos kebutuhan dan tagihan.”
- “Saat ada utang atau cicilan, saya ingin tahu jatuh tempo, pembayaran, dan sisanya.”
- “Di akhir bulan, saya ingin tahu uang pergi ke mana dan mengekspor datanya.”

### 4.4 Prinsip UX

1. **Simple by default, complete on demand** — field lanjutan disembunyikan sampai dibutuhkan.
2. **Amount first** — nominal dan kategori adalah jalur tercepat; dompet/tanggal memakai default cerdas.
3. **Saldo bukan anggaran** — saldo rekening dan sisa budget ditampilkan sebagai dua hal berbeda.
4. **Shared by design, private when needed** — kolaborasi tidak berarti semua data pribadi wajib terbuka.
5. **No silent data loss** — status sinkronisasi dan konflik harus terlihat.
6. **Correct before colorful** — laporan tidak berguna jika transfer, refund, atau split transaction salah dihitung.
7. **Mobile first, desktop capable** — input cepat di HP; analisis dan pengelolaan massal nyaman di laptop.

---

## 5. Ruang lingkup fitur

### 5.1 Rilis pertama — fondasi yang lengkap

#### A. Akun dan rumah tangga

- Login email/magic link dan Google.
- Satu pengguna dapat memiliki beberapa perangkat.
- Buat rumah tangga dan undang anggota melalui tautan/email.
- Setiap anggota memakai akun sendiri.
- Peran awal: **Owner, Member, Viewer**.
- Nama pencatat dan waktu input tampil pada transaksi.
- Zona waktu rumah tangga; default dapat diatur ke WIB/WITA/WIT.

#### B. Dompet dan rekening

- Tunai, rekening bank, e-wallet, tabungan, kartu kredit, paylater, dan dompet lain.
- Saldo awal.
- Arsipkan dompet tanpa menghapus histori.
- Transfer antar-dompet, termasuk biaya transfer.
- Penyesuaian/rekonsiliasi saldo.
- Tampilan total saldo dan saldo per dompet.

#### C. Transaksi

- Pemasukan, pengeluaran, dan transfer.
- Nominal, kategori, dompet, tanggal, anggota, penerima/merchant, catatan.
- Subkategori dan tag opsional.
- **Split transaction**: satu struk dapat dibagi ke beberapa kategori.
- Lampiran foto struk/nota.
- Transaksi berulang dan template transaksi.
- Salin transaksi.
- Pencarian dan filter berdasarkan tanggal, kategori, dompet, anggota, nominal, dan tag.
- Edit, soft delete, tempat sampah, dan pemulihan.
- Aktivitas perubahan penting.
- Input offline dengan status “menunggu sinkronisasi”.

#### D. Anggaran

- Budget per kategori dan subkategori.
- Periode kalender atau **periode gajian kustom**, misalnya tanggal 25–24.
- Salin budget dari periode sebelumnya.
- Realisasi vs anggaran.
- Peringatan 80% dan 100%, dapat dimatikan.
- Rollover opsional per kategori.
- Pos tahunan/tidak bulanan: asuransi, PBB, sekolah, mudik, servis kendaraan.

#### E. Tagihan, target, utang

- Tagihan berulang dan jatuh tempo.
- Status: akan datang, dibayar, terlambat.
- Pembayaran tagihan dapat langsung membentuk transaksi.
- Target tabungan: nominal tujuan, tanggal target, dan kontribusi.
- Utang dan piutang: pihak, pokok, jatuh tempo, cicilan, pembayaran, dan sisa.
- Riwayat pembayaran yang terhubung ke transaksi.

#### F. Dashboard dan laporan

- Saldo seluruh dompet.
- Pemasukan, pengeluaran, dan arus kas periode berjalan.
- Sisa anggaran dan tagihan terdekat.
- Pengeluaran per kategori, dompet, dan anggota.
- Budget vs actual.
- Tren 6–12 bulan.
- Transaksi terbaru.
- Laporan utang/piutang dan progres target.
- Ekspor CSV/XLSX.
- Angka laporan dapat ditelusuri kembali ke transaksi sumber.

### 5.2 Rilis berikutnya

- Impor CSV/XLSX dengan pemetaan kolom dan deteksi duplikasi.
- Ekspor PDF dan laporan tahunan.
- Dompet privat di dalam rumah tangga bersama.
- Notifikasi aktivitas anggota yang dapat diatur.
- Komentar pada transaksi.
- OCR struk dan saran kategori.
- Input bahasa natural: “Makan siang 45 ribu tunai”.
- Ekspor kalender melalui standar terbuka ICS dan integrasi CalDAV self-hosted untuk jatuh tempo tagihan.
- Aset, liabilitas, investasi manual, dan net worth.
- Multi-currency dengan kurs dan biaya konversi.
- Rekonsiliasi lanjutan dan bulk edit.

### 5.3 Ditunda sampai ada kebutuhan tervalidasi

- Koneksi bank/e-wallet otomatis.
- Penyimpanan kredensial finansial.
- Pembayaran atau pemindahan uang nyata.
- Pembacaan SMS/notifikasi untuk scraping transaksi.
- Saran investasi atau nasihat keuangan otomatis.
- Chat keluarga penuh.
- Aplikasi native dan distribusi app store.

---

## 6. Aturan keuangan yang wajib benar

Bagian ini lebih penting daripada memperbanyak grafik.

1. **Transfer antar-dompet sendiri bukan pengeluaran atau pemasukan.**  
   Contoh: top-up GoPay/OVO/DANA dari rekening adalah transfer; pembelian menggunakan e-wallet tersebut baru menjadi pengeluaran.

2. **Biaya transfer adalah pengeluaran terpisah.**  
   Transfer Rp1.000.000 dengan biaya Rp2.500 memindahkan nilai Rp1.000.000 dan mencatat beban biaya Rp2.500.

3. **Refund bukan pemasukan baru.**  
   Refund idealnya mengurangi pengeluaran pada kategori transaksi asal.

4. **Saldo awal dan penyesuaian saldo bukan pemasukan/pengeluaran.**

5. **Target tabungan adalah alokasi, bukan pengeluaran.**  
   Memindahkan uang ke tabungan tidak otomatis mengurangi kekayaan; yang perlu dibedakan adalah saldo bebas dan saldo yang sudah dialokasikan.

6. **Pembelian kartu kredit/paylater adalah pengeluaran dan menambah liabilitas.**  
   Pembayaran tagihannya adalah pelunasan liabilitas, bukan pengeluaran kedua.

7. **Split transaction harus seimbang.**  
   Belanja Rp300.000 dapat dipecah menjadi groceries Rp250.000 dan kebutuhan rumah Rp50.000; total rincian harus tetap Rp300.000.

8. **Laporan memakai tanggal transaksi, bukan tanggal input.**  
   Transaksi kemarin yang baru dicatat malam ini tetap masuk ke periode kemarin.

9. **Hapus tidak boleh menghilangkan jejak secara diam-diam.**  
   Gunakan soft delete, tempat sampah, dan activity log.

10. **Semua saldo dan laporan harus dapat direkonsiliasi ke buku transaksi.**

---

## 7. Rancangan pengalaman pengguna

### 7.1 Navigasi mobile

Bottom navigation:

1. **Beranda**
2. **Transaksi**
3. **Tombol + besar di tengah**
4. **Anggaran**
5. **Lainnya**

Menu Lainnya: Dompet, Tagihan, Target, Utang/Piutang, Laporan, Anggota, dan Pengaturan.

Di desktop, gunakan sidebar agar Laporan, Dompet, dan pengelolaan data lebih lega.

### 7.2 Quick Add — target kurang dari 10 detik

Alur default pengeluaran:

1. Tekan `+`.
2. Keypad nominal langsung aktif.
3. Pilih kategori dari kategori sering/terakhir.
4. Tekan **Simpan**.

Default:

- tanggal: sekarang;
- dompet: terakhir digunakan;
- anggota: pengguna yang login;
- jenis: pengeluaran.

Field merchant, catatan, tag, lampiran, split, dan berulang berada di “Detail tambahan”.

### 7.3 Dashboard

Urutan informasi:

1. Periode aktif dan sapaan singkat.
2. **Saldo tersedia** dan **sisa anggaran** sebagai dua kartu berbeda.
3. Arus kas periode berjalan.
4. Anggaran yang hampir habis.
5. Tagihan 7–14 hari ke depan.
6. Transaksi terbaru.
7. Tombol tambah transaksi yang selalu mudah dijangkau.

Hindari dashboard penuh grafik yang tidak menghasilkan tindakan.

### 7.4 Onboarding

Target pengguna memperoleh nilai dalam kurang dari tiga menit:

1. Pilih “Pribadi” atau “Bersama pasangan/keluarga”.
2. Pilih periode kalender/gajian.
3. Tambahkan dompet utama dan saldo awal — boleh dilewati.
4. Gunakan template kategori Indonesia.
5. Undang anggota — boleh nanti.
6. Arahkan ke transaksi pertama.

Template kategori awal:

- Rumah: kontrakan/KPR, listrik, air, gas, internet.
- Makan dan belanja dapur.
- Transportasi.
- Anak dan pendidikan.
- Kesehatan.
- Cicilan dan bunga.
- Hiburan dan langganan.
- Sosial, zakat, donasi.
- Pendapatan: gaji, usaha, bonus, lainnya.

### 7.5 State yang harus dirancang

- Loading, empty, error, offline, dan syncing.
- Konflik versi transaksi.
- Lampiran yang belum selesai diunggah.
- Data kosong pada bulan pertama.
- Budget terlampaui.
- Dompet diarsipkan tetapi masih memiliki histori.
- Anggota dicabut aksesnya.

---

## 8. Arsitektur teknis yang disarankan

### 8.1 Stack

| Lapisan | Rekomendasi FOSS/self-hosted |
|---|---|
| Web/PWA | Next.js, React, TypeScript; dijalankan dengan Node.js |
| UI | Tailwind/CSS variables dan komponen accessible; tanpa UI kit berbayar |
| Backend aplikasi | Next.js server routes/actions untuk operasi tervalidasi |
| Database | PostgreSQL dari Supabase self-hosted |
| Auth | Supabase Auth self-hosted; RLS untuk otorisasi per rumah tangga |
| Realtime | Supabase Realtime self-hosted sebagai pemberitahu perubahan, bukan satu-satunya mekanisme sync |
| File | Supabase Storage self-hosted dengan policy dan signed URL |
| Offline lokal | IndexedDB melalui Dexie |
| Runtime | Docker Engine/Podman pada server Linux sendiri |
| Reverse proxy/HTTPS | Caddy |
| Backup | `pg_dump` dan Restic ke media penyimpanan milik sendiri |
| Testing | Vitest dan Playwright untuk aturan ledger, RLS/sync, serta alur utama |

Supabase Auth menerbitkan token pengguna yang dapat dipakai bersama Row Level Security untuk membatasi akses per baris ([dokumentasi Auth](https://supabase.com/docs/guides/auth)). Realtime mendukung perubahan Postgres dengan RLS, tetapi jangan mengandalkannya sebagai jaminan pengiriman setiap event ([dokumentasi Realtime](https://supabase.com/docs/guides/realtime/postgres-changes)).

Supabase dapat di-self-host menggunakan Docker dan tersusun dari komponen open source ([panduan self-hosting](https://supabase.com/docs/guides/self-hosting/docker)). Konsekuensinya, provisioning, hardening, update, monitoring, backup, dan disaster recovery menjadi tanggung jawab kita ([perbedaan managed vs self-hosted](https://supabase.com/docs/guides/self-hosting)). Next.js juga dapat di-self-host pada Node.js atau Docker tanpa Vercel ([dokumentasi deployment](https://nextjs.org/docs/deployment)).

### 8.2 Model data minimum

Entitas utama:

- `profiles`
- `households`
- `household_members`
- `wallets`
- `categories`
- `transactions`
- `transaction_lines` atau `journal_entries`
- `budgets`
- `budget_items`
- `recurring_rules`
- `bills`
- `goals`
- `debts`
- `debt_payments`
- `attachments`
- `activity_logs`
- `sync_mutations`
- `household_sync_state`

Setiap record rumah tangga memiliki `household_id`. Setiap transaksi memiliki UUID dari client, `created_by`, `created_at`, `updated_at`, `version`, dan `deleted_at`.

### 8.3 Mesin transaksi

Gunakan **ledger sederhana bergaya double-entry secara internal**, tetapi sembunyikan istilah debit/kredit dari UI.

- Satu transaksi terdiri dari beberapa baris yang saling menyeimbangkan.
- Dompet dan kategori dipetakan ke akun internal.
- Saldo dihitung dari baris dompet.
- Laporan kategori dihitung dari baris kategori.
- Transfer menghasilkan pasangan baris.
- Split transaction menghasilkan beberapa baris kategori dengan satu pasangan dompet.
- Operasi disimpan atomik melalui transaksi database/RPC.
- Gunakan integer dalam satuan mata uang terkecil, bukan floating point.

Untuk IDR, nilai dapat disimpan sebagai integer Rupiah. Jangan gunakan `float` untuk uang.

### 8.4 Sinkronisasi offline dan multi-perangkat

Alur yang disarankan:

1. Tulis perubahan ke IndexedDB terlebih dahulu agar UI terasa instan.
2. Masukkan mutation ke **outbox** dengan `mutation_id` unik.
3. Saat online, kirim mutation secara idempotent.
4. Server memvalidasi hak akses dan invariant ledger.
5. Client menarik perubahan menggunakan cursor **sequence/server version yang monotonik**, bukan hanya `updated_at`, agar record dengan timestamp sama tidak terlewat.
6. Realtime hanya menjadi sinyal untuk memicu pull.
7. Sinkronisasi juga dijalankan saat aplikasi dibuka, kembali aktif, dan jaringan pulih.
8. Lampiran diunggah melalui antrean terpisah.

Konflik:

- Transaksi berbeda tidak saling memblokir.
- Edit record yang sama memakai pemeriksaan `base_version`.
- Jangan memakai last-write-wins diam-diam untuk data keuangan.
- Jika dua anggota mengubah record yang sama, pertahankan versi dan tampilkan pilihan resolusi.
- Delete vs edit harus menghasilkan konflik yang dapat dipulihkan.

UI status:

- Tersinkron.
- Menyinkronkan.
- Menunggu koneksi.
- Konflik perlu ditinjau.
- Waktu sinkronisasi terakhir.

IndexedDB sesuai untuk data terstruktur dan antrean offline; Cache Storage lebih tepat untuk aset aplikasi ([web.dev: Offline data](https://web.dev/learn/pwa/offline-data/)). Penyimpanan browser tetap dapat dibersihkan pengguna, sehingga salinan di server self-hosted dan ekspor tetap menjadi bagian dari strategi keamanan data ([web.dev: Storage for the web](https://web.dev/articles/storage-for-the-web/)).

### 8.5 Notifikasi dan kalender terbuka

Tahapan:

1. In-app reminder dan pusat notifikasi.
2. Email reminder melalui server SMTP yang dipilih/dikelola sendiri.
3. Web Push setelah pengguna memberikan izin, dengan catatan bahwa pengiriman push browser dapat melalui infrastruktur vendor browser.
4. Feed **ICS** untuk langganan kalender atau integrasi **CalDAV** ke server kalender open source seperti Radicale/Baïkal.

Di iOS/iPadOS, Web Push untuk web app didukung sejak 16.4 dan memerlukan web app yang ditambahkan ke Home Screen ([WebKit](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)). Karena itu, jangan menjadikan push sebagai satu-satunya pengingat. Sinkronisasi offline juga harus berjalan saat aplikasi dibuka/dilanjutkan, bukan hanya bergantung pada background task.

---

## 9. Keamanan dan privasi

Wajib sejak rilis pertama:

- TLS untuk komunikasi.
- Enkripsi disk/volume server (misalnya LUKS) dan backup terenkripsi; self-hosted tidak otomatis memperoleh managed encryption at-rest.
- RLS pada seluruh tabel rumah tangga dan Storage.
- Pengujian otomatis bahwa pengguna di luar rumah tangga tidak dapat membaca/menulis data.
- Service-role key hanya di server.
- Validasi input dan otorisasi di server, bukan hanya menyembunyikan tombol.
- Audit log untuk create/update/delete/restore dan perubahan anggota.
- Soft delete dan tempat sampah.
- Backup serta prosedur restore yang diuji.
- Ekspor dan penghapusan akun/data.
- Tidak mencatat isi transaksi sensitif ke log aplikasi.
- Tidak menyimpan nomor kartu atau kredensial bank.
- Signed URL untuk lampiran privat.
- Opsi 2FA/MFA dapat ditambahkan setelah alur dasar stabil.

Jangan mengklaim end-to-end encryption jika server masih perlu membaca data untuk laporan dan sinkronisasi. Jika E2EE benar-benar diinginkan, perlu desain terpisah karena pencarian, OCR, kolaborasi, ekspor, dan pemulihan akun menjadi lebih kompleks.

---

## 10. Kriteria keberhasilan dan acceptance test

### 10.1 Metrik UX

- Transaksi umum dapat dicatat dalam **≤10 detik** setelah pengguna terbiasa.
- Pengguna baru mencapai transaksi pertama dalam **≤3 menit**.
- Minimal 90% partisipan usability test berhasil tanpa bantuan untuk:
  - menambah pengeluaran;
  - membuat transfer;
  - membaca sisa anggaran;
  - mengundang anggota;
  - menemukan transaksi lama.
- Target sentuh mobile minimal sekitar 44×44 px dan tidak mengandalkan warna saja.

### 10.2 Skenario penerimaan wajib

1. Anggota A mencatat transaksi offline; setelah online, transaksi muncul sekali di A dan B.
2. Retry jaringan tidak menggandakan transaksi.
3. Dua anggota mengedit transaksi yang sama; konflik terlihat dan tidak ada overwrite diam-diam.
4. Transfer BCA → tunai tidak mengubah total pemasukan/pengeluaran.
5. Top-up e-wallet tidak dihitung sebagai belanja.
6. Split transaction selalu seimbang dan laporan kategorinya benar.
7. Refund mengurangi kategori asal.
8. Periode anggaran 25–24 menghitung transaksi berdasarkan tanggal transaksi.
9. Viewer tidak dapat menulis meskipun memanggil API secara langsung.
10. Pengguna di luar rumah tangga tidak dapat membaca data atau lampiran.
11. Hapus dan pulihkan mengembalikan transaksi serta laporan dengan benar.
12. Total ekspor sama dengan laporan untuk filter yang sama.
13. Saldo dompet selalu sama dengan penjumlahan ledger.
14. Lampiran tetap privat dan tidak dapat diakses melalui URL publik permanen.

---

## 11. Risiko dan mitigasi

| Risiko | Mitigasi |
|---|---|
| Terlalu lengkap sehingga sulit dipakai | Progressive disclosure, quick add, template, dan pengujian usability |
| Input manual membuat pengguna berhenti | Transaksi berulang, template, salin transaksi, impor, lalu OCR |
| Data ganda/hilang saat offline | UUID client, outbox idempotent, cursor sync, retry test |
| Konflik antar-anggota | Versioning, activity log, resolusi konflik eksplisit |
| Transfer/refund membuat laporan salah | Ledger seimbang dan automated invariant tests |
| PWA dianggap kurang seperti aplikasi | Install prompt, ikon, standalone mode, offline shell, shortcut tambah transaksi |
| Keterbatasan background/push iOS | Sync saat app resume dan fallback in-app/email/ICS/CalDAV |
| Kebocoran data antar-rumah tangga | RLS, server authorization, Storage policy, dan integration tests |
| Integrasi bank memperlambat produk | Tunda; mulai manual-first dan file import |
| Scope terus bertambah | Kunci acceptance criteria rilis pertama dan masukkan ide baru ke backlog |

---

## 12. Urutan delivery yang disarankan

### Tahap 0 — Validasi desain

- Wireframe mobile dan desktop.
- Prototype Quick Add, dashboard, anggaran, dan undangan anggota.
- Uji lima tugas utama kepada 5–7 calon pengguna.
- Finalisasi istilah: saldo, anggaran, dompet, transfer, target.

### Tahap 1 — Fondasi

- Design system dan PWA shell.
- Auth, household, membership, RLS.
- Schema ledger dan pengujian invariant.
- Wallet, kategori, transaksi dasar.

### Tahap 2 — Sync dan kolaborasi

- IndexedDB/outbox.
- Incremental sync dan realtime hint.
- Konflik, activity log, undangan, dan role.

### Tahap 3 — Kelengkapan rumah tangga

- Split, lampiran, recurring, tagihan.
- Budget kalender/gajian.
- Target tabungan dan utang/piutang.
- Dashboard, laporan, ekspor.

### Tahap 4 — Hardening dan UAT

- Offline/retry/conflict tests.
- RLS/security tests.
- Rekonsiliasi laporan.
- Aksesibilitas dan performa.
- Backup/restore drill.
- UAT dengan skenario rumah tangga nyata.

---

## 13. Keputusan yang perlu direview

Rekomendasi default sudah dipilih agar proyek dapat bergerak cepat:

| Keputusan | Rekomendasi |
|---|---|
| Pengguna awal | Pasangan/keluarga, tetapi tetap nyaman untuk individu |
| Platform | PWA installable terlebih dahulu |
| Input | Manual-first dengan quick add; tanpa kredensial bank |
| Metode budget | Fleksibel per kategori; amplop/zero-based sebagai opsi nanti |
| Bahasa/mata uang awal | Bahasa Indonesia dan IDR |
| Periode | Kalender dan tanggal gajian kustom |
| Kolaborasi | Akun terpisah, role, activity log |
| Privasi | Rumah tangga bersama; desain data siap untuk dompet privat |
| Offline | Wajib untuk melihat dan mencatat transaksi |
| Integrasi awal | Ekspor CSV/XLSX dan ICS; CalDAV opsional setelah fondasi stabil |

Jika rekomendasi ini disetujui, langkah berikutnya adalah membuat **wireframe dan prototype clickable**, lalu mengimplementasikan fondasi secara bertahap berdasarkan acceptance criteria di atas.

---

## 14. Sumber

### Produk pembanding

- [Money Lover — official](https://moneylover.me/)
- [Spendee — official features](https://www.spendee.com/features/)
- [Monefy — official](https://www.monefy.com/)
- [Goodbudget — What You Get](https://goodbudget.com/what-you-get/)
- [YNAB — Features](https://www.ynab.com/features)
- [Wallet by BudgetBakers — Product](https://budgetbakers.com/en/products/wallet/)
- [Wallet by BudgetBakers — Features](https://budgetbakers.com/en/products/wallet/features/)
- [Honeydue — official](https://www.honeydue.com/)

### Teknis

- [Supabase Auth](https://supabase.com/docs/guides/auth)
- [Supabase Postgres Changes/Realtime](https://supabase.com/docs/guides/realtime/postgres-changes)
- [WebKit — Web Push for Home Screen web apps](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)
- [web.dev — Offline data](https://web.dev/learn/pwa/offline-data/)
- [web.dev — Storage for the web](https://web.dev/articles/storage-for-the-web/)

### Sinyal kualitatif pengguna

- [r/fintech — difficulties with current finance/expense tracker applications](https://www.reddit.com/r/fintech/comments/1mpq8bx/what_are_the_difficulties_facing_while_using_the/)
- [Hacker News — discussion on manual expense tracking](https://news.ycombinator.com/item?id=34816632)

---

## 15. Addendum: free, unlimited, dan open source

**Tanggal keputusan:** 2 Desember 2026  
**Status:** Menggantikan rekomendasi Vercel/Supabase Cloud/Google Calendar pada draft sebelumnya.

### 15.1 Arti “free, unlimited, open source”

Agar ekspektasinya jelas, ada tiga konsep yang berbeda:

1. **Free/open-source software** — kode dapat diaudit, dimodifikasi, dan di-self-host tanpa biaya lisensi.
2. **Tanpa kuota vendor** — tidak ada batas paket gratis untuk jumlah transaksi, anggota, perangkat, atau database yang dipasang oleh penyedia cloud.
3. **Biaya operasional nol dan kapasitas unlimited secara harfiah** — tidak dapat dijanjikan. Server, storage, RAM, listrik, internet, backup, dan waktu maintenance tetap terbatas.

Jadi target proyek ini adalah:

> **Tanpa biaya lisensi dan tanpa kuota vendor; kapasitas mengikuti hardware sendiri.**

Jika pengguna sudah memiliki komputer/server dan koneksi internet, biaya tambahannya dapat dibuat mendekati nol. Namun listrik, hardware, dan maintenance tetap ada.

### 15.2 Stack yang disetujui

| Kebutuhan | Tools | Lisensi/model |
|---|---|---|
| Frontend | Next.js, React, TypeScript | MIT / MIT / Apache-2.0 |
| Styling | Tailwind CSS dan CSS variables | MIT |
| Ikon | Lucide atau SVG milik sendiri | ISC/open source |
| Offline database | IndexedDB + Dexie | API browser terbuka + Apache-2.0 |
| Database | PostgreSQL | PostgreSQL License |
| Auth/Realtime/Storage | Supabase self-hosted | Komponen open source; audit image dan lisensi per rilis |
| Runtime aplikasi | Node.js | Open source |
| Container | Docker Engine atau Podman | Apache-2.0 |
| Reverse proxy/HTTPS | Caddy | Apache-2.0 |
| OCR lanjutan | Tesseract | Apache-2.0 |
| Grafik | Apache ECharts atau SVG sendiri | Apache-2.0 |
| Testing | Vitest dan Playwright | MIT / Apache-2.0 |
| Backup | `pg_dump`, Restic, dan media backup milik sendiri | Open source |
| Kalender | ICS dan CalDAV; Radicale/Baïkal bila diperlukan | Standar terbuka/open source |

Daftar lisensi akhir akan dihasilkan dari lockfile saat implementasi. Setiap dependency baru wajib melewati pemeriksaan lisensi; jangan menganggap package di npm otomatis bebas digunakan tanpa memeriksa lisensinya.

### 15.3 Layanan yang tidak menjadi dependensi inti

- Vercel atau platform hosting proprietary lain.
- Supabase Cloud/Firebase dengan free tier dan kuotanya.
- Google Calendar, Google Fonts, Google Analytics, dan reCAPTCHA.
- Sentry SaaS, Cloudinary, hosted OCR, atau hosted AI.
- CDN wajib yang melacak pengguna.
- UI kit, ikon, font, atau template berbayar/proprietary.
- API yang membutuhkan kartu kredit walaupun memiliki free tier.

Font akan memakai system font atau font open source yang di-host sendiri. Aplikasi inti harus tetap dapat digunakan tanpa layanan pihak ketiga.

### 15.4 Pilihan deployment

| Opsi | Biaya langganan | Sinkronisasi dari luar rumah | Konsekuensi |
|---|---:|---|---|
| **Hanya komputer lokal/LAN** | Rp0 jika hardware sudah ada | Tidak | Paling sederhana, tetapi tidak memenuhi kebutuhan semua perangkat dari mana saja |
| **Home server/PC/Raspberry Pi** | Rp0 untuk software | Bisa, tergantung jaringan | Perangkat harus menyala; akses publik memerlukan konfigurasi router/WireGuard dan dapat terhambat CGNAT |
| **Server dengan IP publik milik sendiri** | Tergantung infrastruktur | Bisa | Kontrol penuh, tetapi hardware/listrik/IP tetap merupakan sumber daya nyata |
| **VPS** | Berbayar | Bisa | Paling praktis, tetapi tidak memenuhi syarat biaya nol |
| **Free tier cloud proprietary** | Rp0 dalam kuota | Bisa | Ditolak karena kuota, vendor lock-in, dan bukan self-hosted penuh |

**Rekomendasi:** prototype dan development berjalan lokal. Untuk production, gunakan home server/PC yang selalu menyala jika pengguna memiliki perangkat tersebut. Jika akses dari internet terhambat CGNAT, jangan memakai tunnel proprietary sebagai jalan pintas tanpa persetujuan; jelaskan kebutuhan VPS/IP publik atau batasi penggunaan ke LAN/VPN.

### 15.5 Konsekuensi pada keamanan dan maintenance

Self-hosting memindahkan tanggung jawab dari vendor ke pemilik sistem:

- update OS, container, dan dependency;
- firewall, fail2ban/rate limiting, dan hardening SSH;
- enkripsi disk serta backup;
- rotasi secret dan monitoring kapasitas;
- backup otomatis dan pengujian restore;
- monitoring uptime;
- prosedur pemulihan jika server rusak.

Managed backup, PITR, dan beberapa fitur platform Supabase tidak otomatis tersedia pada self-hosted. Karena itu, backup dan restore adalah bagian dari definisi selesai, bukan pekerjaan opsional.

### 15.6 Kebijakan implementasi

1. Tidak ada secret atau API key proprietary yang di-commit.
2. Semua konfigurasi production disediakan sebagai Infrastructure as Code/Docker Compose.
3. Semua data dapat diekspor dalam format terbuka: CSV/XLSX, JSON, ICS, dan dump PostgreSQL.
4. Backup menggunakan format terbuka dan diuji restore.
5. Dependency baru harus open source, aktif dipelihara, dan kompatibel dengan penggunaan komersial.
6. Lisensi dependency diaudit dan disimpan di repository.
7. Fitur inti tidak boleh berhenti bekerja hanya karena layanan pihak ketiga tidak tersedia.
8. Prototype frontend menggunakan data lokal dan tidak memerlukan akun cloud apa pun.

### 15.7 Prototype yang sudah tersedia

Lokasi kode: `apps/web`.

Yang sudah dapat dicoba:

- dashboard responsif dan tampilan mobile bottom navigation;
- tambah pemasukan, pengeluaran, dan transfer;
- penyimpanan lokal di browser serta sinkronisasi antar-tab browser;
- pencarian dan filter transaksi;
- ubah limit anggaran;
- tandai tagihan lunas yang otomatis membentuk transaksi;
- dompet, target, utang/piutang, anggota, dan pengaturan;
- ekspor CSV/JSON;
- manifest dan service worker production untuk app-shell offline;
- audit lisensi dependency.

Hasil pemeriksaan:

- `npm run lint` lulus;
- `npm run build` lulus;
- seluruh route utama mengembalikan HTTP 200;
- 363 package unik diaudit, tidak ada lisensi di luar allowlist proyek;
- development server berjalan pada port 3947 dan tersedia melalui live preview.

Belum tersedia pada prototype:

- akun pengguna dan undangan nyata;
- database bersama;
- sinkronisasi antar-perangkat melalui server;
- resolusi konflik;
- backup server;
- notifikasi terjadwal;
- pengujian keamanan RLS.

Pilihan berikutnya adalah menentukan lokasi backend self-hosted. Ini tidak menghambat review UI karena prototype masih dapat diuji sepenuhnya secara lokal.