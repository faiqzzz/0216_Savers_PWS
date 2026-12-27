"use client";

import React from "react";
import { ArrowUpRight, ArrowDownRight, Plus, Target, TrendingUp } from "lucide-react";
import { formatIDR, formatDateID, getMonthNameID } from "@/lib/format";
import type { ActiveTab, DashboardData, TransactionItem, UserSession } from "@/lib/types";

interface DashboardSectionProps {
  user: UserSession;
  dashboard: DashboardData;
  recentTransactions: TransactionItem[];
  onNavigate: (tab: ActiveTab) => void;
}

export default function DashboardSection({
  user,
  dashboard,
  recentTransactions,
  onNavigate,
}: DashboardSectionProps) {
  const periodLabel = `${getMonthNameID(dashboard.period.month)} ${dashboard.period.year}`;

  return (
    <div className="space-y-8">
      {/* Formal Greeting Banner */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
            Ringkasan Finansial · {periodLabel}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Selamat datang, {user.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Pantau akumulasi target tabungan serta keseimbangan arus kas Anda pada periode berjalan.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate("targets")}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-medium transition cursor-pointer"
          >
            <Target className="w-4 h-4 text-emerald-700" />
            Target Baru
          </button>
          <button
            type="button"
            onClick={() => onNavigate("transactions")}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Catat Transaksi
          </button>
        </div>
      </div>

      {/* Asymmetric Primary Financial Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-emerald-800 text-white rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-emerald-200">
              Total Tabungan Terkumpul
            </p>
            <p className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight tabular-nums">
              {formatIDR(dashboard.total_savings)}
            </p>
          </div>

          <div className="mt-6 pt-5 border-t border-emerald-700/80 grid grid-cols-3 gap-3 text-center">
            <div>
              <p className="text-lg font-bold tabular-nums">{dashboard.target_counts.active}</p>
              <p className="text-[11px] text-emerald-200">Target Aktif</p>
            </div>
            <div>
              <p className="text-lg font-bold tabular-nums">{dashboard.target_counts.completed}</p>
              <p className="text-[11px] text-emerald-200">Tercapai</p>
            </div>
            <div>
              <p className="text-lg font-bold tabular-nums">{dashboard.target_counts.paused}</p>
              <p className="text-[11px] text-emerald-200">Dijeda</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
          <div className="p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <ArrowUpRight className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <p className="text-sm font-medium text-slate-900">Pemasukan Umum ({periodLabel})</p>
                <p className="text-xs text-slate-500">Akumulasi seluruh transaksi bertipe INCOME</p>
              </div>
            </div>
            <p className="text-lg font-bold text-emerald-700 tabular-nums">
              {formatIDR(dashboard.monthly_income)}
            </p>
          </div>

          <div className="p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <ArrowDownRight className="w-5 h-5 text-rose-600 shrink-0" />
              <div>
                <p className="text-sm font-medium text-slate-900">Pengeluaran Umum ({periodLabel})</p>
                <p className="text-xs text-slate-500">Akumulasi seluruh transaksi bertipe EXPENSE</p>
              </div>
            </div>
            <p className="text-lg font-bold text-rose-600 tabular-nums">
              {formatIDR(dashboard.monthly_expense)}
            </p>
          </div>

          <div className="p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <TrendingUp className="w-5 h-5 text-slate-700 shrink-0" />
              <div>
                <p className="text-sm font-medium text-slate-900">Arus Kas Bersih Bulan Ini</p>
                <p className="text-xs text-slate-500">
                  Selisih pemasukan terhadap pengeluaran (terpisah dari saldo tabungan)
                </p>
              </div>
            </div>
            <p
              className={`text-lg font-bold tabular-nums ${
                dashboard.net_cashflow < 0 ? "text-rose-600" : "text-slate-900"
              }`}
            >
              {formatIDR(dashboard.net_cashflow)}
            </p>
          </div>
        </div>
      </div>

      {/* Priority Targets & Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6">
          <div className="flex items-center justify-between gap-2 mb-5">
            <h2 className="text-base font-semibold text-slate-900">Target Tabungan Prioritas</h2>
            <button
              type="button"
              onClick={() => onNavigate("targets")}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
            >
              Kelola Semua Target
            </button>
          </div>

          {dashboard.priority_targets.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-slate-600">
                Belum terdapat target tabungan aktif pada akun Anda.
              </p>
              <button
                type="button"
                onClick={() => onNavigate("targets")}
                className="mt-3 text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
              >
                Buat target tabungan pertama Anda
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {dashboard.priority_targets.map((target) => (
                <div key={target.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex items-baseline justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">{target.title}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Tenggat: {formatDateID(target.deadline)} · Sisa {formatIDR(target.remaining_amount)}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md tabular-nums">
                      {target.progress_percent}%
                    </span>
                  </div>
                  <div className="mt-2.5 w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 rounded-full transition-all"
                      style={{ width: `${target.progress_percent}%` }}
                    />
                  </div>
                  <div className="mt-1.5 flex justify-between text-xs text-slate-600 tabular-nums">
                    <span>Terkumpul {formatIDR(target.current_amount)}</span>
                    <span>Target {formatIDR(target.target_amount)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6">
          <div className="flex items-center justify-between gap-2 mb-5">
            <h2 className="text-base font-semibold text-slate-900">Aktivitas Transaksi Terbaru</h2>
            <button
              type="button"
              onClick={() => onNavigate("transactions")}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
            >
              Lihat Riwayat
            </button>
          </div>

          {recentTransactions.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              Belum ada transaksi yang tercatat.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentTransactions.slice(0, 5).map((trx) => (
                <div key={trx.id} className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {trx.note || trx.category?.name || trx.type}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {trx.type} · {formatDateID(trx.transaction_date)}
                    </p>
                  </div>
                  <span
                    className={`text-sm font-semibold tabular-nums shrink-0 ${
                      trx.type === "EXPENSE" ? "text-rose-600" : "text-emerald-700"
                    }`}
                  >
                    {trx.type === "EXPENSE" ? "-" : "+"}
                    {formatIDR(trx.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
