# Panduan Deployment End-to-End Savers Web Service (UCP 2 — CPMK 5)

Dokumen ini menjelaskan langkah verifikasi deployment end-to-end sesuai rubrik CPMK 5:
**Client (Browser / Postman) → Vercel Middleware Gateway (`frontend/`) → Jaringan Privat Tailscale / Nginx Reverse Proxy → VPS Express API (`backend/` + PM2) → PostgreSQL Cloud (Neon / VPS Postgres)**.

---

## 1. Persiapan Database PostgreSQL (Neon / VPS)

1. Buat database PostgreSQL baru (rekomendasi: [Neon](https://neon.tech) gratis, atau PostgreSQL 16 di VPS).
2. Salin connection string ke `backend/.env`:
   ```env
   DATABASE_URL="postgresql://USER:PASSWORD@HOST/savers_db?sslmode=require"
   ```
3. Jalankan migrasi dan seed data demo (`standard@savers.app` & `pro@savers.app`):
   ```bash
   cd backend
   npx prisma generate
   npx prisma migrate deploy
   npm run prisma:seed
   ```

---

## 2. Konfigurasi Jaringan Privat dengan Tailscale (VPS & Laptop)

1. Instal Tailscale pada VPS Ubuntu/Debian:
   ```bash
   curl -fsSL https://tailscale.com/install.sh | sh
   sudo tailscale up
   ```
2. Catat IP privat Tailscale VPS (format `100.x.y.z`):
   ```bash
   tailscale ip -4
   ```
3. Instal Tailscale pada laptop pengembang/penguji dan login ke tailnet yang sama.
4. Verifikasi konektivitas privat (dari laptop ke VPS):
   ```bash
   tailscale status
   ping 100.x.y.z
   ```
5. (Opsional HTTPS privat) Aktifkan Tailscale Serve/Funnel jika Vercel Gateway perlu mengakses VPS secara terenkripsi:
   ```bash
   sudo tailscale funnel --bg 80
   ```

---

## 3. Menjalankan Backend Express di VPS dengan PM2

1. Clone repository ke `/var/www/savers-web-service`:
   ```bash
   sudo mkdir -p /var/www/savers-web-service
   git clone <URL_REPO_ANDA> /var/www/savers-web-service
   cd /var/www/savers-web-service/backend
   npm ci --omit=dev
   cp .env.example .env
   nano .env # isi DATABASE_URL, JWT_SECRET, OPENROUTER_API_KEY, dll.
   npx prisma generate
   npx prisma migrate deploy
   npm run prisma:seed
   ```
2. Instal dan jalankan PM2 menggunakan `deploy/ecosystem.config.cjs`:
   ```bash
   sudo npm install -g pm2
   sudo mkdir -p /var/log/pm2
   pm2 start ../deploy/ecosystem.config.cjs
   pm2 save
   pm2 startup
   ```
3. Verifikasi layanan PM2:
   ```bash
   pm2 status
   pm2 logs savers-api --lines 30
   curl http://127.0.0.1:4000/api/health
   ```

---

## 4. Konfigurasi Reverse Proxy Nginx di VPS

1. Salin konfigurasi Nginx:
   ```bash
   sudo cp /var/www/savers-web-service/deploy/nginx-savers.conf /etc/nginx/sites-available/savers-api
   sudo ln -sf /etc/nginx/sites-available/savers-api /etc/nginx/sites-enabled/savers-api
   sudo nginx -t
   sudo systemctl reload nginx
   ```
2. Verifikasi melalui IP Tailscale VPS:
   ```bash
   curl http://100.x.y.z/api/health
   ```

---

## 5. Deploy Vercel Middleware Gateway & Web UI (`frontend/`)

1. Import repository ke **Vercel** dan set **Root Directory** ke `frontend`.
2. Tambahkan Environment Variables di Vercel Project Settings:
   - `BACKEND_API_URL` = URL Nginx VPS Anda (misal `https://<vps-tailscale-funnel-domain>` atau `https://api.domain-anda.com`)
   - `GATEWAY_SECRET` = sama dengan `GATEWAY_SECRET` di `backend/.env`
   - `GATEWAY_RATE_LIMIT_MAX` = `60`
   - `GATEWAY_RATE_LIMIT_WINDOW_SEC` = `60`
3. Deploy!

---

## 6. Verifikasi End-to-End (Saat Demo Pertemuan 16)

1. **Cek Health melalui Gateway:**
   `GET https://<app-vercel>.vercel.app/api/gateway/health` → harus mengembalikan `200 OK` + header `X-Gateway: savers-vercel-middleware`.
2. **Cek Gateway Auth Guard:**
   `GET https://<app-vercel>.vercel.app/api/gateway/dashboard` tanpa token → `401 GATEWAY_AUTH_REQUIRED`.
3. **Cek Login, RBAC, & Refresh Rotation:**
   - Login sebagai `standard@savers.app` (`Savers123!`) → akses `GET /api/gateway/budgets` ditolak `403 FORBIDDEN_ROLE`.
   - Login sebagai `pro@savers.app` (`Savers123!`) → akses `GET /api/gateway/budgets` berhasil `200 OK`.
4. **Cek Bonus Chatbot OpenRouter.ai:**
   Buka tab **Chatbot Savers AI** di Web UI, kirim pertanyaan *"Bagaimana progres target tabungan saya?"* → chatbot menjawab berdasarkan data tabungan asli dari PostgreSQL.
