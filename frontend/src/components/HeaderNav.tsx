"use client";

import React from "react";
import {
  Wallet,
  Target,
  ArrowUpDown,
  Tag,
  Crown,
  UserCircle,
  Bot,
  LogOut,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { getInitials } from "@/lib/format";
import type { ActiveTab, UserSession } from "@/lib/types";

interface HeaderNavProps {
  user: UserSession;
  activeTab: ActiveTab;
  busy: boolean;
  onTabChange: (tab: ActiveTab) => void;
  onSwitchPlan: () => void;
  onLogout: () => void;
}

const NAV_ITEMS: Array<{ id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "dashboard", label: "Ringkasan", icon: Wallet },
  { id: "targets", label: "Target Tabungan", icon: Target },
  { id: "transactions", label: "Transaksi", icon: ArrowUpDown },
  { id: "categories", label: "Kategori", icon: Tag },
  { id: "pro", label: "Perencanaan PRO", icon: Crown },
  { id: "profile", label: "Profil", icon: UserCircle },
  { id: "chatbot", label: "Asisten AI", icon: Bot },
];

export default function HeaderNav({
  user,
  activeTab,
  busy,
  onTabChange,
  onSwitchPlan,
  onLogout,
}: HeaderNavProps) {
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-emerald-700 text-white flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 tracking-tight">Savers</span>
                <span className="hidden sm:inline-flex items-center text-[11px] font-medium px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200/80">
                  Gateway Terverifikasi
                </span>
              </div>
              <p className="text-xs text-slate-500 truncate">{user.name}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-md border ${
                user.role === "PRO"
                  ? "bg-amber-50 text-amber-900 border-amber-200"
                  : "bg-slate-100 text-slate-700 border-slate-200"
              }`}
            >
              {user.role === "PRO" ? (
                <Crown className="w-3.5 h-3.5 text-amber-600" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5 text-slate-500" />
              )}
              {user.role}
            </span>

            <button
              type="button"
              onClick={onSwitchPlan}
              disabled={busy}
              className="hidden md:inline-flex items-center gap-1.5 min-h-[36px] text-xs font-medium px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 transition disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Ubah ke {user.role === "PRO" ? "STANDARD" : "PRO"}
            </button>

            <button
              type="button"
              onClick={() => onTabChange("profile")}
              aria-label="Buka halaman profil pengguna"
              className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center justify-center hover:bg-emerald-200 transition cursor-pointer"
              title={`${user.name} (${user.email})`}
            >
              {getInitials(user.name)}
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 min-h-[36px] text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>

        <nav
          aria-label="Navigasi utama Savers"
          className="flex items-center gap-1 overflow-x-auto -mb-px"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? "page" : undefined}
                onClick={() => onTabChange(item.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition cursor-pointer ${
                  isActive
                    ? "border-emerald-700 text-emerald-800"
                    : "border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300"
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
