"use client";

import React, { useState } from "react";
import { UserCircle, ShieldCheck, Crown, RefreshCw, LogOut } from "lucide-react";
import { gatewayRequest } from "@/lib/api";
import type { UserSession } from "@/lib/types";

interface ProfileSectionProps {
  accessToken: string;
  user: UserSession;
  busy: boolean;
  onUserUpdated: (user: UserSession) => void;
  onSwitchPlan: () => void;
  onLogout: () => void;
  onNotify: (type: "success" | "error", text: string) => void;
}

export default function ProfileSection({
  accessToken,
  user,
  busy,
  onUserUpdated,
  onSwitchPlan,
  onLogout,
  onNotify,
}: ProfileSectionProps) {
  const [name, setName] = useState(user.name);
  const [themePref, setThemePref] = useState(
    String((user.preferences as Record<string, unknown> | undefined)?.theme || "light")
  );
  const [saving, setSaving] = useState(false);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const { ok, json } = await gatewayRequest<UserSession>(
      "/profile",
      {
        method: "PATCH",
        body: JSON.stringify({
          name: name.trim(),
          preferences: {
            ...(user.preferences || {}),
            currency: "IDR",
            theme: themePref,
          },
        }),
      },
      accessToken
    );
    setSaving(false);

    if (!ok || !json.success) {
      onNotify("error", json.message || "Gagal memperbarui profil pengguna.");
      return;
    }

    onUserUpdated(json.data);
    onNotify("success", "Informasi profil Anda berhasil diperbarui.");
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form
        onSubmit={handleSaveProfile}
        className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-5"
      >
        <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
          <UserCircle className="w-5 h-5 text-emerald-700" />
          <div>
            <h2 className="text-base font-semibold text-slate-900">Informasi Profil Pengguna</h2>
            <p className="text-xs text-slate-500">
              Alamat email bersifat tetap (read-only) sebagai identitas akun utama Anda.
            </p>
          </div>
        </div>

        <div>
          <label htmlFor="prof-name" className="block text-xs font-medium text-slate-700 mb-1.5">
            Nama Lengkap
          </label>
          <input
            id="prof-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>

        <div>
          <label htmlFor="prof-email" className="block text-xs font-medium text-slate-700 mb-1.5">
            Alamat Email (Tetap)
          </label>
          <input
            id="prof-email"
            type="email"
            readOnly
            disabled
            value={user.email}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-500 cursor-not-allowed"
          />
        </div>

        <div>
          <label htmlFor="prof-theme" className="block text-xs font-medium text-slate-700 mb-1.5">
            Preferensi Tampilan (JSONB)
          </label>
          <select
            id="prof-theme"
            value={themePref}
            onChange={(e) => setThemePref(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
          >
            <option value="light">Mode Terang (Light)</option>
            <option value="dark">Mode Gelap (Dark)</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition disabled:opacity-50 cursor-pointer"
        >
          {saving ? "Menyimpan..." : "Simpan Perubahan Profil"}
        </button>
      </form>

      <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-5 h-fit">
        <div className="pb-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">Status Paket & Keamanan Sesi</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Perubahan paket akan merotasi token sesi Anda secara otomatis di basis data.
          </p>
        </div>

        <div className="flex items-center justify-between gap-3 py-2">
          <div>
            <p className="text-xs text-slate-500">Peran Akun Saat Ini</p>
            <p className="text-base font-bold text-slate-900 mt-0.5 flex items-center gap-1.5">
              {user.role === "PRO" ? (
                <Crown className="w-4 h-4 text-amber-600" />
              ) : (
                <ShieldCheck className="w-4 h-4 text-emerald-700" />
              )}
              Pengguna {user.role}
            </p>
          </div>
          <button
            type="button"
            onClick={onSwitchPlan}
            disabled={busy}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 text-xs font-semibold transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Ubah ke {user.role === "PRO" ? "STANDARD" : "PRO"}
          </button>
        </div>

        <div className="pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onLogout}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-rose-200 bg-rose-50/70 hover:bg-rose-100 text-rose-800 text-sm font-semibold transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Keluar & Cabut Sesi Aktif
          </button>
        </div>
      </section>
    </div>
  );
}
