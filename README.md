# Savers Web Service — Proyek Akhir UCP 2 (Pengembangan Web Service)

**Pengembang:** Ridho Faiq Ahmad (0216)  
**Tema:** Savers — Aplikasi Perencanaan Target Tabungan, Arus Kas, Anggaran Bulanan (PRO), Rencana Berkala (PRO), dan Asisten Keuangan AI (**OpenRouter.ai**).

---

## Arsitektur Sistem

```
Client (Browser / Postman / Android Savers)
        │
        ▼
[Frontend + Vercel Middleware Gateway] (frontend/)
  - Validasi Header Authorization: Bearer <JWT>
  - Gateway Rate Limiting (429 + Retry-After)
  - Reverse Proxy /api/gateway/* → Backend VPS
  - Web UI Savers + Tampilan Chatbot AI (Bonus +5-7%)
        │
        ▼  (Jaringan Privat Tailscale / HTTPS)
[Nginx Reverse Proxy + PM2] (VPS)
        │
        ▼
[Savers RESTful API — Node.js + Express] (backend/)
  - Routes → Middlewares → Controllers → Services → Repositories
  - Validasi Zod, Global Error Handler, Response Envelope Konsisten
  - Auth (bcrypt cost 12, JWT 15m, Refresh Token Rotation SHA-256 7d)
  - RBAC Real-Time DB Check (STANDARD vs PRO)
  - Chatbot OpenRouter.ai (/api/chat)
        │
        ▼
[PostgreSQL 16 + Prisma ORM] (7 Tabel, 60 Kolom sesuai SRS Savers v0.4)
```

---

## Pemetaan Rubrik UCP 2 (CPL05)

| CPMK | Kriteria | Implementasi di Proyek Ini |
| :--- | :--- | :--- |
| **CPMK 3 (40%)** | RESTful API & Endpoint | Seluruh endpoint CRUDS Savers (`/auth`, `/profile`, `/dashboard`, `/categories`, `/targets`, `/transactions`, `/recurring-plans`, `/budgets`, `/reports/summary`, `/chat`). |
| | PostgreSQL & Prisma | 7 tabel (`users`, `refresh_tokens`, `categories`, `saving_targets`, `transactions`, `recurring_plans`, `monthly_budgets`) + migrasi SQL + `seed.js` + transaksi atomik (`SELECT ... FOR UPDATE`). |
| | Layered Architecture | Pemisahan tegas `routes/` → `middlewares/` → `controllers/` → `services/` → `repositories/` + injeksi dependensi untuk unit testing. |
| | Validasi, Error & Docs | Validasi **Zod**, `errorMiddleware.js`, response envelope (`{ success, message, data, errors }`), dan Postman Collection di `docs/Savers_API.postman_collection.json`. |
| **CPMK 4 (30%)** | Authentication & Password | Register, Login, `bcrypt` (cost 12), JWT Access Token (15m), protected endpoints. |
| | Authorization, RBAC & Token | Role `STANDARD` & `PRO` dengan verifikasi `users.role` langsung di PostgreSQL (`rbacMiddleware.js`), Refresh Token Rotation + deteksi *replay attack* (fail-closed), dan Logout revocation. |
| | Gateway, Rate Limit & Proxy | `frontend/src/middleware.ts` (**Vercel Middleware Gateway**) + `frontend/src/app/api/gateway/[...path]/route.ts` + Express `rateLimitMiddleware.js` (`429` + `Retry-After`). |
| **CPMK 5 (30%)** | Unit & Integration Testing | **Jest + Supertest** (`backend/tests/unit/` & `backend/tests/integration/`) dengan coverage report. |
| | Private Network & Deploy | Konfigurasi **PM2** (`deploy/ecosystem.config.cjs`), **Nginx** (`deploy/nginx-savers.conf`), dan panduan **Tailscale + VPS + Vercel** (`deploy/DEPLOYMENT_GUIDE.md`). |
| **Bonus (+5–7%)** | Chatbot & Tampilan Chatbot | Endpoint `POST /api/chat` terintegrasi **OpenRouter.ai** (kontekstual dari data tabungan user) + UI Chatbot interaktif di `frontend/src/components/ChatbotWidget.tsx`. |

---

## Cara Menjalankan di Lokal

### 1. Backend (`backend/`)
```bash
cd backend
cp .env.example .env
# Edit .env dan isi DATABASE_URL PostgreSQL (Neon / lokal) & OPENROUTER_API_KEY (opsional)
npm install
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed
npm run dev
```

### 2. Menjalankan Pengujian Jest & Supertest
```bash
cd backend
npm test
npm run test:coverage
```

### 3. Frontend + Vercel Middleware Gateway + Chatbot UI (`frontend/`)
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```
Buka `http://localhost:3000` lalu login menggunakan akun demo seed:
- **STANDARD:** `standard@savers.app` / `Savers123!`
- **PRO:** `pro@savers.app` / `Savers123!`

---

## Poin Penting untuk Code Review Individual (Pertemuan 16)
1. **Mengapa Layered Architecture?** Memisahkan tanggung jawab HTTP (`controllers`), aturan bisnis (`services`), dan akses database (`repositories`) sehingga mudah diuji terisolasi (mock repository di Jest) dan mudah dirawat.
2. **Mengapa `rbacMiddleware` mengecek PostgreSQL langsung pada endpoint PRO?** Agar ketika pengguna melakukan downgrade `PRO → STANDARD` atau akun dinonaktifkan, akses langsung ditolak (`403`/`401`) tanpa menunggu `access_token` JWT 15 menit kedaluwarsa.
3. **Mengapa Refresh Token disimpan sebagai hash SHA-256 (bukan bcrypt)?** Token 256-bit memiliki entropi tinggi sehingga SHA-256 sudah aman dan cepat dicocokkan langsung lewat indeks unik, sedangkan password manusia wajib memakai `bcrypt` (cost 12). Jika refresh token tercabut dipakai ulang (*replay attack*), sistem langsung mencabut semua sesi aktif user (*fail-closed*).
4. **Bagaimana konsistensi saldo target dijaga?** Seluruh mutasi transaksi `DEPOSIT` (Create, 5 kondisi Update, Delete) berjalan dalam `prisma.$transaction` dengan penguncian baris `SELECT ... FOR UPDATE` terurut deterministik (`ORDER BY id ASC`) untuk mencegah *race condition* dan *deadlock*.
