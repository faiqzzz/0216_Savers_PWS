# Savers Web Service — Proyek Akhir Pengembangan Web Service (PWS)

**Pengembang:** Ridho Faiq Ahmad (0216)  
**Tema:** Savers — Perencanaan Target Tabungan, Arus Kas, Anggaran Bulanan (PRO), Rencana Setoran Berkala (PRO), dan Asisten Keuangan AI (**OpenRouter.ai**).

---

## Tautan Pengumpulan & Demo Online

- **Backend REST API (Vercel):** https://216-savers-pws-api.vercel.app/api/health
- **Swagger UI / OpenAPI Docs (Online):** https://216-savers-pws-api.vercel.app/api-docs
- **OpenAPI JSON Spec:** https://216-savers-pws-api.vercel.app/openapi.json
- **Web App + Vercel Middleware Gateway + Chatbot UI:** https://216-savers-pws-frontend.vercel.app
- **Entity Relationship Diagram (ERD — G-Docs):** _(Lampirkan tautan G-Docs ERD Savers Anda di sini)_
- **Use Case Diagram (G-Docs):** _(Lampirkan tautan G-Docs Use Case Diagram Savers Anda di sini)_

---

## Log Progress Pengerjaan (Faktual)

| Tanggal / Tahap | Fokus Pekerjaan | Status | Bukti Utama |
| :--- | :--- | :---: | :--- |
| **21 Nov – 05 Des 2026** | Perancangan SRS Savers (v0.1–v0.4), desain ERD 7 tabel (60 kolom), Use Case Diagram (UC-01–UC-13), dan aturan bisnis RBAC `STANDARD`/`PRO`. | Selesai | Dokumen SRS Savers v0.4 (ERD & Use Case) |
| **27 Des 2026 (Tahap 1)** | Inisialisasi proyek backend, skema 7 tabel PostgreSQL (Prisma), migrasi SQL `0001_init_savers`, dan seed akun demo ke Supabase. | Selesai | `backend/prisma/schema.prisma`, `migration.sql`, `seed.js` |
| **27 Des 2026 (Tahap 2)** | Implementasi Layered Architecture, Auth `bcrypt` + JWT + Refresh Rotation, RBAC DB check, 5 fitur CRUDS lengkap, rekonsiliasi saldo atomik, upload Multer, dan Chatbot OpenRouter.ai. | Selesai | `backend/middlewares/`, `backend/services/`, `backend/routes/api.js` |
| **27–28 Des 2026 (Tahap 3)** | Pengujian Jest + Supertest (33 test case), audit keamanan, antarmuka Web formal + Vercel Middleware Gateway, Swagger UI (`/api-docs` & `/openapi.json`), serta deployment online ke Vercel & Supabase. | Selesai | `backend/docs/openapi.json`, `backend/tests/`, `frontend/`, Vercel Live |

---

## Arsitektur Sistem

```text
Client (Browser / Postman / Swagger UI / Android Savers)
        │
        ▼
[Frontend + Vercel Middleware Gateway] (frontend/)
  - Validasi Header Authorization: Bearer <JWT>
  - Gateway Rate Limiting (429 + Retry-After)
  - Reverse Proxy /api/gateway/* → Backend API
  - Web UI Savers Formal + Asisten Keuangan AI (Bonus +5–7%)
        │
        ▼
[Savers RESTful API — Node.js + Express] (backend/)
  - Swagger UI (/api-docs) & OpenAPI 3.0.3 (/openapi.json)
  - Routes → Middlewares → Controllers → Services → Repositories
  - Validasi Zod, Global Error Handler, Response Envelope Konsisten
  - Auth (bcrypt cost 12, JWT 15m, Refresh Token Rotation SHA-256 7d)
  - RBAC Real-Time DB Check (STANDARD vs PRO)
  - Integrasi OpenRouter.ai (/api/chat)
        │
        ▼
[Supabase PostgreSQL 16 + Prisma ORM] (7 Tabel, 60 Kolom sesuai SRS Savers v0.4)
```

---

## Panduan Penggunaan API & Akun Pengujian

### Akun Demo Seed
- **Pengguna STANDARD:** `standard@savers.app` / `Savers123!`
- **Pengguna PRO:** `pro@savers.app` / `Savers123!`

### Uji Melalui Swagger UI
1. Buka `https://216-savers-pws-api.vercel.app/api-docs` (atau `http://localhost:4000/api-docs` saat lokal).
2. Jalankan `POST /auth/login` untuk memperoleh `access_token`.
3. Klik tombol **Authorize** di kanan atas Swagger UI, masukkan `access_token`, lalu uji seluruh endpoint terproteksi secara interaktif.

### Menjalankan Secara Lokal
```bash
# 1. Backend
cd backend
cp .env.example .env
npm install
npx prisma migrate deploy
npm run prisma:seed
npm run dev

# 2. Pengujian Otomatis (Jest + Supertest + Swagger Sync)
cd backend
npm test

# 3. Frontend + Vercel Middleware Gateway + Chatbot UI
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

---

## Konfigurasi Deployment Tambahan (VPS / Tailscale / PM2 / Nginx)
Panduan lengkap deployment VPS + Tailscale + PM2 + Nginx tersedia di `deploy/DEPLOYMENT_GUIDE.md`, `deploy/ecosystem.config.cjs`, dan `deploy/nginx-savers.conf`. Koleksi Postman siap impor tersedia di `docs/Savers_API.postman_collection.json`.
