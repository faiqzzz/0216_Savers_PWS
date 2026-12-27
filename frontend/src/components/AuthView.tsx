"use client";

import React, { useState } from "react";
import { Wallet, ShieldCheck, Layers, Bot, ArrowRight } from "lucide-react";
import { gatewayRequest } from "@/lib/api";
import type { UserSession } from "@/lib/types";

interface AuthViewProps {
  onAuthenticated: (payload: {
    user: UserSession;
    accessToken: string;
    refreshToken: string;
    message: string;
  }) => void;
}

export default function AuthView({ onAuthenticated }: AuthViewProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("standard@savers.app");
  const [password, setPassword] = useState("Savers123!");
  const [confirmPassword, setConfirmPassword] = useState("Savers123!");
  const [errorText, setErrorText] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorText(null);

    try {
      const endpoint = mode === "login" ? "/auth/login" : "/auth/register";
      const payload =
        mode === "login"
          ? { email, password }
          : { name, email, password, confirm_password: confirmPassword };

      const { ok, json } = await gatewayRequest<{
        user: UserSession;
        access_token: string;
        refresh_token: string;
      }>(endpoint, {
        method: "POST",
        body: JSON.stringify(payload),
      });

      if (!ok || !json.success) {
        const firstDetail = json.errors?.[0]?.message;
        setErrorText(firstDetail || json.message || "Autentikasi gagal. Periksa kembali data Anda.");
        return;
      }

      onAuthenticated({
        user: json.data.user,
        accessToken: json.data.access_token,
        refreshToken: json.data.refresh_token,
        message: json.message,
      });
    } catch {
      setErrorText("Koneksi ke Gateway/Backend Savers terputus. Silakan coba beberapa saat lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-slate-50">
      {/* Brand Panel */}
      <section className="hidden lg:flex lg:col-span-5 bg-emerald-800 text-white p-12 flex-col justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-700 border border-emerald-600 flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight">Savers</span>
              <p className="text-xs text-emerald-200">Manajemen Tabungan & Arus Kas</p>
            </div>
          </div>

          <h1 className="mt-12 text-3xl font-bold leading-snug tracking-tight">
            Perencanaan tabungan yang terukur, transparan, dan terintegrasi.
          </h1>
          <p className="mt-4 text-sm text-emerald-100 leading-relaxed max-w-md">
            Kelola target tabungan, pencatatan transaksi harian, pemantauan anggaran bulanan, dan
            konsultasi perencanaan keuangan dalam satu platform terpadu.
          </p>

          <dl className="mt-10 space-y-5 border-t border-emerald-700/80 pt-8">
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
              <div>
                <dt className="text-sm font-semibold">Keamanan Sesi & Otorisasi Berbasis Peran</dt>
                <dd className="text-xs text-emerald-200 mt-0.5">
                  Enkripsi kata sandi bcrypt, rotasi refresh token, serta verifikasi peran STANDARD & PRO langsung di basis data.
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Layers className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
              <div>
                <dt className="text-sm font-semibold">Rekonsiliasi Saldo Atomik</dt>
                <dd className="text-xs text-emerald-200 mt-0.5">
                  Setiap transaksi setoran secara otomatis menyelaraskan saldo dan status pencapaian target tabungan Anda.
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Bot className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
              <div>
                <dt className="text-sm font-semibold">Asisten Keuangan AI Kontekstual</dt>
                <dd className="text-xs text-emerald-200 mt-0.5">
                  Terintegrasi dengan OpenRouter.ai untuk membantu evaluasi progres tabungan dan pengendalian pengeluaran.
                </dd>
              </div>
            </div>
          </dl>
        </div>

        <p className="text-xs text-emerald-300/90">
          Savers Web Service · Vercel Middleware Gateway & Express PostgreSQL
        </p>
      </section>

      {/* Form Panel */}
      <section className="lg:col-span-7 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-7 sm:p-8 shadow-xs">
          <div className="lg:hidden flex items-center gap-2.5 mb-6">
            <div className="w-9 h-9 rounded-lg bg-emerald-700 text-white flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
            <span className="text-lg font-bold text-slate-900">Savers</span>
          </div>

          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
            {mode === "login" ? "Masuk ke Akun Anda" : "Pendaftaran Akun Baru"}
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            {mode === "login"
              ? "Masukkan alamat email dan kata sandi terdaftar untuk mengakses dasbor finansial."
              : "Lengkapi data berikut untuk mulai merencanakan target tabungan Anda."}
          </p>

          <div
            role="tablist"
            aria-label="Mode autentikasi"
            className="mt-6 grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              onClick={() => {
                setMode("login");
                setErrorText(null);
              }}
              className={`py-2.5 text-sm font-medium rounded-lg transition cursor-pointer ${
                mode === "login"
                  ? "bg-white text-emerald-800 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "register"}
              onClick={() => {
                setMode("register");
                setErrorText(null);
              }}
              className={`py-2.5 text-sm font-medium rounded-lg transition cursor-pointer ${
                mode === "register"
                  ? "bg-white text-emerald-800 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Daftar Akun
            </button>
          </div>

          {errorText && (
            <div
              role="alert"
              className="mt-5 px-4 py-3 rounded-xl text-sm bg-rose-50 text-rose-800 border border-rose-200"
            >
              {errorText}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === "register" && (
              <div>
                <label htmlFor="auth-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Nama Lengkap
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Masukkan nama lengkap Anda"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                Alamat Email
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-sm font-medium text-slate-700 mb-1.5">
                Kata Sandi
              </label>
              <input
                id="auth-password"
                type="password"
                required
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 8 karakter"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
              />
            </div>

            {mode === "register" && (
              <div>
                <label htmlFor="auth-confirm" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Konfirmasi Kata Sandi
                </label>
                <input
                  id="auth-confirm"
                  type="password"
                  required
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi kata sandi Anda"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[44px] mt-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm transition disabled:opacity-50 cursor-pointer"
            >
              {loading
                ? "Memverifikasi kredensial..."
                : mode === "login"
                  ? "Masuk ke Dasbor"
                  : "Daftarkan Akun"}
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          {mode === "login" && (
            <div className="mt-6 pt-5 border-t border-slate-200">
              <p className="text-xs font-medium text-slate-500 mb-2.5">
                Akses Cepat Akun Pengujian (Seed):
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setEmail("standard@savers.app");
                    setPassword("Savers123!");
                    setErrorText(null);
                  }}
                  className="min-h-[40px] text-xs px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium transition cursor-pointer"
                >
                  Akun STANDARD
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmail("pro@savers.app");
                    setPassword("Savers123!");
                    setErrorText(null);
                  }}
                  className="min-h-[40px] text-xs px-3 py-2 rounded-xl border border-amber-200 bg-amber-50/70 hover:bg-amber-100/80 text-amber-900 font-medium transition cursor-pointer"
                >
                  Akun PRO
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
