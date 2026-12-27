"use client";

import React, { useState } from "react";
import { Crown, Lock, Plus, CalendarClock, FastForward } from "lucide-react";
import { gatewayRequest } from "@/lib/api";
import { formatIDR, formatDateID, getMonthNameID } from "@/lib/format";
import type {
  BudgetItem,
  CategoryItem,
  RecurringFrequency,
  RecurringPlanItem,
  TargetItem,
  UserRole,
} from "@/lib/types";

interface ProPlanningSectionProps {
  accessToken: string;
  userRole: UserRole;
  budgets: BudgetItem[];
  plans: RecurringPlanItem[];
  categories: CategoryItem[];
  targets: TargetItem[];
  onSwitchPlan: () => void;
  onRefresh: () => Promise<void>;
  onNotify: (type: "success" | "error", text: string) => void;
}

export default function ProPlanningSection({
  accessToken,
  userRole,
  budgets,
  plans,
  categories,
  targets,
  onSwitchPlan,
  onRefresh,
  onNotify,
}: ProPlanningSectionProps) {
  const expenseCategories = categories.filter((c) => c.type === "EXPENSE");
  const now = new Date();

  const [budgetCatId, setBudgetCatId] = useState(expenseCategories[0]?.id || "");
  const [budgetLimit, setBudgetLimit] = useState("");
  const [budgetMonth, setBudgetMonth] = useState(now.getMonth() + 1);
  const [budgetYear, setBudgetYear] = useState(now.getFullYear());

  const [planTargetId, setPlanTargetId] = useState(targets[0]?.id || "");
  const [planTitle, setPlanTitle] = useState("");
  const [planAmount, setPlanAmount] = useState("");
  const [planFreq, setPlanFreq] = useState<RecurringFrequency>("MONTHLY");
  const [planDate, setPlanDate] = useState("2027-01-25");

  if (userRole !== "PRO") {
    return (
      <section className="bg-white rounded-2xl border border-slate-200 p-10 text-center max-w-2xl mx-auto">
        <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="mt-4 text-xl font-bold text-slate-900">
          Modul Perencanaan Lanjutan (Eksklusif PRO)
        </h2>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
          Akses menuju manajemen <strong>Anggaran Bulanan</strong> dan{" "}
          <strong>Rencana Setoran Berkala</strong> dilindungi oleh otorisasi berbasis peran (RBAC)
          dengan verifikasi langsung ke basis data PostgreSQL.
        </p>
        <button
          type="button"
          onClick={onSwitchPlan}
          className="mt-6 min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition cursor-pointer"
        >
          <Crown className="w-4 h-4" />
          Aktifkan Simulasi Paket PRO
        </button>
      </section>
    );
  }

  async function handleCreateBudget(e: React.FormEvent) {
    e.preventDefault();
    const { ok, json } = await gatewayRequest(
      "/budgets",
      {
        method: "POST",
        body: JSON.stringify({
          category_id: budgetCatId || expenseCategories[0]?.id,
          period_month: Number(budgetMonth),
          period_year: Number(budgetYear),
          limit_amount: Number(budgetLimit),
          alert_rules: { warning_percent: 80, critical_percent: 100 },
        }),
      },
      accessToken
    );
    if (!ok || !json.success) {
      onNotify("error", json.message || "Gagal membuat anggaran bulanan.");
      return;
    }
    setBudgetLimit("");
    onNotify("success", "Anggaran bulanan berhasil ditambahkan.");
    await onRefresh();
  }

  async function handleCreatePlan(e: React.FormEvent) {
    e.preventDefault();
    const { ok, json } = await gatewayRequest(
      "/recurring-plans",
      {
        method: "POST",
        body: JSON.stringify({
          target_id: planTargetId || targets[0]?.id,
          title: planTitle.trim(),
          amount: Number(planAmount),
          frequency: planFreq,
          next_run_date: planDate,
          schedule_config: { remind: true },
        }),
      },
      accessToken
    );
    if (!ok || !json.success) {
      onNotify("error", json.message || "Gagal membuat rencana berkala.");
      return;
    }
    setPlanTitle("");
    setPlanAmount("");
    onNotify("success", "Rencana setoran berkala berhasil dibuat.");
    await onRefresh();
  }

  async function handleAdvancePlan(plan: RecurringPlanItem) {
    const { ok, json } = await gatewayRequest(
      `/recurring-plans/${plan.id}/advance`,
      { method: "POST" },
      accessToken
    );
    if (!ok || !json.success) {
      onNotify("error", json.message || "Gagal memajukan jadwal.");
      return;
    }
    onNotify("success", `Jadwal "${plan.title}" berhasil dimajukan ke periode berikutnya.`);
    await onRefresh();
  }

  return (
    <div className="space-y-8">
      {/* Monthly Budgets */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleCreateBudget}
          className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-6 space-y-4 h-fit"
        >
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <Plus className="w-4 h-4 text-emerald-700" />
            Tetapkan Anggaran Bulanan
          </h2>

          <div>
            <label htmlFor="bgt-cat" className="block text-xs font-medium text-slate-700 mb-1">
              Kategori Pengeluaran
            </label>
            <select
              id="bgt-cat"
              value={budgetCatId || expenseCategories[0]?.id || ""}
              onChange={(e) => setBudgetCatId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {expenseCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="bgt-month" className="block text-xs font-medium text-slate-700 mb-1">
                Bulan (1–12)
              </label>
              <input
                id="bgt-month"
                type="number"
                min={1}
                max={12}
                required
                value={budgetMonth}
                onChange={(e) => setBudgetMonth(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="bgt-year" className="block text-xs font-medium text-slate-700 mb-1">
                Tahun
              </label>
              <input
                id="bgt-year"
                type="number"
                min={2024}
                max={2100}
                required
                value={budgetYear}
                onChange={(e) => setBudgetYear(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label htmlFor="bgt-limit" className="block text-xs font-medium text-slate-700 mb-1">
              Batas Anggaran (IDR)
            </label>
            <input
              id="bgt-limit"
              type="number"
              required
              min={1}
              placeholder="1500000"
              value={budgetLimit}
              onChange={(e) => setBudgetLimit(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm tabular-nums"
            />
          </div>

          <button
            type="submit"
            className="w-full min-h-[44px] py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition cursor-pointer"
          >
            Simpan Anggaran
          </button>
        </form>

        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6">
          <h2 className="text-base font-semibold text-slate-900 pb-4 border-b border-slate-100">
            Pemantauan Anggaran Bulanan ({budgets.length})
          </h2>
          {budgets.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              Belum ada anggaran bulanan yang ditetapkan.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {budgets.map((b) => (
                <div key={b.id} className="py-4 first:pt-4 last:pb-0">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">{b.category?.name}</h3>
                      <p className="text-xs text-slate-500">
                        Periode {getMonthNameID(b.period_month)} {b.period_year}
                      </p>
                    </div>
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-md tabular-nums ${
                        b.alert_status === "CRITICAL"
                          ? "bg-rose-100 text-rose-800"
                          : b.alert_status === "WARNING"
                            ? "bg-amber-100 text-amber-900"
                            : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      {b.alert_status} · {b.usage_percent}%
                    </span>
                  </div>
                  <div className="mt-2.5 w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        b.alert_status === "CRITICAL"
                          ? "bg-rose-600"
                          : b.alert_status === "WARNING"
                            ? "bg-amber-500"
                            : "bg-emerald-600"
                      }`}
                      style={{ width: `${b.progress_bar_percent}%` }}
                    />
                  </div>
                  <div className="mt-1.5 flex justify-between text-xs text-slate-600 tabular-nums">
                    <span>Realisasi: {formatIDR(b.spent_amount)}</span>
                    <span>Batas: {formatIDR(b.limit_amount)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Recurring Plans */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleCreatePlan}
          className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-6 space-y-4 h-fit"
        >
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-emerald-700" />
            Rencana Setoran Berkala
          </h2>

          <div>
            <label htmlFor="plan-title" className="block text-xs font-medium text-slate-700 mb-1">
              Nama Rencana
            </label>
            <input
              id="plan-title"
              type="text"
              required
              placeholder="Contoh: Setoran Rutin Dana Darurat"
              value={planTitle}
              onChange={(e) => setPlanTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label htmlFor="plan-target" className="block text-xs font-medium text-slate-700 mb-1">
              Target Tabungan
            </label>
            <select
              id="plan-target"
              value={planTargetId || targets[0]?.id || ""}
              onChange={(e) => setPlanTargetId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {targets.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="plan-amount" className="block text-xs font-medium text-slate-700 mb-1">
                Nominal (IDR)
              </label>
              <input
                id="plan-amount"
                type="number"
                required
                min={1}
                placeholder="500000"
                value={planAmount}
                onChange={(e) => setPlanAmount(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="plan-freq" className="block text-xs font-medium text-slate-700 mb-1">
                Frekuensi
              </label>
              <select
                id="plan-freq"
                value={planFreq}
                onChange={(e) => setPlanFreq(e.target.value as RecurringFrequency)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="DAILY">DAILY</option>
                <option value="WEEKLY">WEEKLY</option>
                <option value="MONTHLY">MONTHLY</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="plan-date" className="block text-xs font-medium text-slate-700 mb-1">
              Jadwal Berikutnya
            </label>
            <input
              id="plan-date"
              type="date"
              required
              value={planDate}
              onChange={(e) => setPlanDate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={targets.length === 0}
            className="w-full min-h-[44px] py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition disabled:opacity-50 cursor-pointer"
          >
            Simpan Rencana Berkala
          </button>
        </form>

        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6">
          <h2 className="text-base font-semibold text-slate-900 pb-4 border-b border-slate-100">
            Daftar Jadwal Pengingat Berkala ({plans.length})
          </h2>
          {plans.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              Belum ada jadwal setoran berkala yang tercatat.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {plans.map((p) => (
                <div key={p.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">{p.title}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Target: {p.target?.title || "-"} · {p.frequency} · Jadwal: {formatDateID(p.next_run_date)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-emerald-700 tabular-nums">
                      {formatIDR(p.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleAdvancePlan(p)}
                      className="inline-flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 transition cursor-pointer"
                    >
                      <FastForward className="w-3.5 h-3.5" /> Majukan Jadwal
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
