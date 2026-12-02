# Deploy Publik Tanpa Vercel (Arsip)

> **Catatan:** pengguna memilih **Vercel** sebagai target production terbaru. Dokumen ini disimpan sebagai alternatif self-hosted dan bukan jalur deployment aktif. Backend aktif kini memakai PostgreSQL, sehingga konfigurasi SQLite/volume di bawah tidak lagi berlaku tanpa penyesuaian.

Tujuan: UangRumah dapat dibuka dari mana saja melalui HTTPS, tetap memakai software open source, dan tidak memiliki batas transaksi/anggota/perangkat buatan aplikasi. Kapasitas mengikuti server.

## Pilihan tools

| Kebutuhan | Tools |
|---|---|
| PaaS self-hosted | **Coolify** (open source) |
| Alternatif manual | **Docker Compose** |
| Reverse proxy & HTTPS | **Caddy** (Let's Encrypt otomatis) |
| Image | **GitHub Container Registry** dari GitHub Actions |
| Database | **SQLite** pada persistent volume |

Tidak ada dependensi pada Vercel, Supabase Cloud, Cloudflare Tunnel, atau layanan proprietary lain. Coolify dan Caddy dapat diganti dengan Docker/Podman biasa.

> Catatan kejujuran: software dan image dapat dibuat gratis serta open source, tetapi **hosting publik tetap membutuhkan mesin yang menyala**. Pilihan tanpa biaya lisensi adalah VM Always Free dari penyedia cloud, server sendiri, atau mesin yang sudah Anda miliki. Ketersediaan VM gratis bergantung pada penyedia dan kapasitas wilayah.

## Opsi A — Coolify

1. Siapkan VM Ubuntu 24.04 dengan IP publik. VM Always Free (misalnya Oracle Cloud) atau VPS apa pun dapat digunakan.
2. Buka port 80/443 untuk aplikasi dan batasi port dashboard Coolify hanya untuk IP Anda.
3. Pasang Coolify dengan installer resmi:
   ```bash
   curl -fsSL https://cdn.coollabs.io/coolify/install.sh | bash
   ```
4. Di Coolify, buat project dari repository `markonahlegends-create/uangrumah`.
5. Pilih build pack **Dockerfile** dengan base directory `apps/web`.
6. Set environment:
   - `DATABASE_PATH=/app/data/uangrumah.sqlite`
   - `COOKIE_SECURE=true`
   - `PORT=3947`
7. Tambahkan persistent storage untuk `/app/data`.
8. Set domain `https://uangrumah.domain-anda.com`, lalu deploy. Coolify/Caddy mengurus sertifikat HTTPS.

Jika belum mempunyai domain, gunakan DNS gratis seperti sslip.io. Untuk IP publik `1.2.3.4`, domain `1-2-3-4.sslip.io` mengarah ke IP tersebut dan dapat dipakai Caddy untuk HTTPS.

## Opsi B — Docker Compose + Caddy

Pada server Ubuntu dengan Docker:

```bash
git clone https://github.com/markonahlegends-create/uangrumah.git
cd uangrumah/apps/web
cp .env.deploy.example .env
# Edit .env: UANGRUMAH_SITE=domain-anda.com dan COOKIE_SECURE=true
docker compose up -d --build
```

- HTTP lokal/LAN: `http://IP-SERVER` melalui Caddy port 80.
- HTTPS publik: set `UANGRUMAH_SITE` ke domain yang DNS-nya sudah mengarah ke server.
- Akses langsung aplikasi tanpa Caddy: `http://IP-SERVER:3947`.

Image multi-arsitektur juga dibangun otomatis oleh GitHub Actions dan dipublikasikan ke:

```text
ghcr.io/markonahlegends-create/uangrumah:latest
```

Untuk menjalankannya tanpa build lokal, hapus/abaikan `build: .` pada compose atau gunakan:

```bash
docker run -d \
  --name uangrumah \
  --restart unless-stopped \
  -p 3947:3947 \
  -e DATABASE_PATH=/app/data/uangrumah.sqlite \
  -e COOKIE_SECURE=false \
  -v uangrumah-data:/app/data \
  ghcr.io/markonahlegends-create/uangrumah:latest
```

## Backup

Database berada di volume `uangrumah-data`. Salin volume secara berkala:

```bash
docker run --rm \
  -v uangrumah-data:/data:ro \
  -v "$PWD":/backup \
  alpine tar czf /backup/uangrumah-data.tar.gz -C /data .
```

Simpan arsip di lokasi berbeda dan uji pemulihan secara berkala. Ekspor CSV/JSON dari aplikasi tetap tersedia sebagai format portabel tambahan.

## Keamanan produksi

- Gunakan HTTPS dan `COOKIE_SECURE=true` untuk akses publik.
- Jangan expose port 3947 langsung ke internet jika Caddy/Coolify sudah menjadi pintu masuk.
- Batasi akses SSH dan dashboard PaaS.
- Aktifkan backup otomatis di luar container.
- Registrasi setelah pemilik pertama memerlukan kode undangan.