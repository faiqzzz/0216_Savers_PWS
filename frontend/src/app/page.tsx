"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Wallet,
  Target,
  ArrowUpDown,
  Crown,
  Bot,
  LogOut,
  Plus,
  Lock,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";
import ChatbotWidget from "@/components/ChatbotWidget";

interface UserSession {
  id: string;
  name: string;
  email: string;
  role: "STANDARD" | "PRO";
}

interface TargetItem {
  id: string;
  title: string;
  target_amount: number;
  current_amount: number;
  remaining_amount: number;
  progress_percent: number;
  deadline: string;
  status: string;
  category?: { id: string; name: string };
}

interface CategoryItem {
  id: string;
  name: string;
  type: "INCOME" | "EXPENSE" | "SAVING";
  is_builtin: boolean;
}

interface TransactionItem {
  id: string;
  type: "DEPOSIT" | "INCOME" | "EXPENSE";
  amount: number;
  note: string | null;
  transaction_date: string;
  category?: { name: string };
  target?: { title: string } | null;
}

interface BudgetItem {
  id: string;
  period_month: number;
  period_year: number;
  limit_amount: number;
  spent_amount: number;
  remaining_amount: number;
  usage_percent: number;
  progress_bar_percent: number;
  alert_status: "NORMAL" | "WARNING" | "CRITICAL";
  category?: { name: string };
}

interface DashboardData {
  role: "STANDARD" | "PRO";
  total_savings: number;
  monthly_income: number;
  monthly_expense: number;
  net_cashflow: number;
  target_counts: { total: number; active: number; completed: number; paused: number };
  priority_targets: TargetItem[];
  pro_analytics: {
    monthly_budgets: BudgetItem[];
    total_active_recurring_plans: number;
  } | null;
}

const formatIDR = (n: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(n || 0));

export default function SaversHomePage() {
  const [accessToken, setAccessToken] = useState<string>("");
  const [refreshToken, setRefreshToken] = useState<string>("");
  const [user, setUser] = useState<UserSession | null>(null);
  const [activeTab, setActiveTab] = useState<"dashboard" | "targets" | "transactions" | "pro" | "chatbot">("dashboard");

  // Auth form state
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("standard@savers.app");
  const [password, setPassword] = useState("Savers123!");
  const [confirmPassword, setConfirmPassword] = useState("Savers123!");
  const [statusMessage, setStatusMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Domain state
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [targets, setTargets] = useState<TargetItem[]>([]);
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [budgets, setBudgets] = useState<BudgetItem[]>([]);

  // Quick create target form
  const [newTargetTitle, setNewTargetTitle] = useState("");
  const [newTargetAmount, setNewTargetAmount] = useState("");
  const [newTargetDeadline, setNewTargetDeadline] = useState("2027-12-31");
  const [newTargetCategoryId, setNewTargetCategoryId] = useState("");

  // Quick create transaction form
  const [txType, setTxType] = useState<"DEPOSIT" | "INCOME" | "EXPENSE">("DEPOSIT");
  const [txAmount, setTxAmount] = useState("");
  const [txNote, setTxNote] = useState("");
  const [txCategoryId, setTxCategoryId] = useState("");
  const [txTargetId, setTxTargetId] = useState("");

  const apiFetch = useCallback(
    async (path: string, options: RequestInit = {}, tokenOverride?: string) => {
      const token = tokenOverride || accessToken;
      const res = await fetch(`/api/gateway${path}`, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(options.headers || {}),
        },
      });
      const json = await res.json();
      return { ok: res.ok, status: res.status, json };
    },
    [accessToken]
  );

  const loadWorkspaceData = useCallback(
    async (token: string, role: "STANDARD" | "PRO") => {
      const [dashRes, catRes, tgtRes, trxRes] = await Promise.all([
        apiFetch("/dashboard", {}, token),
        apiFetch("/categories", {}, token),
        apiFetch("/targets", {}, token),
        apiFetch("/transactions", {}, token),
      ]);

      if (dashRes.ok) setDashboard(dashRes.json.data);
      if (catRes.ok) {
        const list: CategoryItem[] = catRes.json.data || [];
        setCategories(list);
        const firstSaving = list.find((c) => c.type === "SAVING");
        if (firstSaving) {
          setNewTargetCategoryId((prev) => prev || firstSaving.id);
          setTxCategoryId((prev) => prev || firstSaving.id);
        }
      }
      if (tgtRes.ok) {
        const list: TargetItem[] = tgtRes.json.data || [];
        setTargets(list);
        const activeTgt = list.find((t) => t.status === "ACTIVE");
        if (activeTgt) setTxTargetId((prev) => prev || activeTgt.id);
      }
      if (trxRes.ok) setTransactions(trxRes.json.data || []);

      if (role === "PRO") {
        const bgtRes = await apiFetch("/budgets", {}, token);
        if (bgtRes.ok) setBudgets(bgtRes.json.data || []);
      } else {
        setBudgets([]);
      }
    },
    [apiFetch]
  );

  useEffect(() => {
    if (accessToken && user) {
      loadWorkspaceData(accessToken, user.role);
    }
  }, [accessToken, user, loadWorkspaceData]);

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatusMessage(null);

    try {
      const endpoint = authMode === "login" ? "/auth/login" : "/auth/register";
      const body =
        authMode === "login"
          ? { email, password }
          : { name, email, password, confirm_password: confirmPassword };

      const { ok, json } = await apiFetch(endpoint, {
        method: "POST",
        body: JSON.stringify(body),
      });

      if (!ok) {
        setStatusMessage({ type: "error", text: json.message || "Autentikasi gagal." });
        return;
      }

      setAccessToken(json.data.access_token);
      setRefreshToken(json.data.refresh_token);
      setUser(json.data.user);
      setStatusMessage({ type: "success", text: json.message });
    } catch {
      setStatusMessage({
        type: "error",
        text: "Tidak dapat terhubung ke Gateway/Backend Savers.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleSwitchPlan() {
    if (!user) return;
    const nextRole = user.role === "PRO" ? "STANDARD" : "PRO";
    setBusy(true);
    setStatusMessage(null);
    const { ok, json } = await apiFetch("/auth/switch-plan", {
      method: "POST",
      body: JSON.stringify({ role: nextRole }),
    });
    setBusy(false);

    if (!ok) {
      setStatusMessage({ type: "error", text: json.message || "Gagal ubah paket." });
      return;
    }

    setAccessToken(json.data.access_token);
    setRefreshToken(json.data.refresh_token);
    setUser(json.data.user);
    setStatusMessage({ type: "success", text: json.message });
  }

  async function handleLogout() {
    if (refreshToken) {
      await apiFetch("/auth/logout", {
        method: "POST",
        body: JSON.stringify({ refresh_token: refreshToken }),
      });
    }
    setAccessToken("");
    setRefreshToken("");
    setUser(null);
    setDashboard(null);
    setStatusMessage({ type: "success", text: "Berhasil logout dan mencabut refresh token." });
  }

  async function handleCreateTarget(e: React.FormEvent) {
    e.preventDefault();
    setStatusMessage(null);
    const { ok, json } = await apiFetch("/targets", {
      method: "POST",
      body: JSON.stringify({
        category_id: newTargetCategoryId,
        title: newTargetTitle,
        target_amount: Number(newTargetAmount),
        deadline: newTargetDeadline,
        custom_fields: { prioritas: "Tinggi" },
      }),
    });

    if (!ok) {
      setStatusMessage({ type: "error", text: json.message || "Gagal membuat target." });
      return;
    }

    setNewTargetTitle("");
    setNewTargetAmount("");
    setStatusMessage({ type: "success", text: "Target tabungan berhasil ditambahkan!" });
    if (user) loadWorkspaceData(accessToken, user.role);
  }

  async function handleCreateTransaction(e: React.FormEvent) {
    e.preventDefault();
    setStatusMessage(null);
    const { ok, json } = await apiFetch("/transactions", {
      method: "POST",
      body: JSON.stringify({
        type: txType,
        category_id: txCategoryId,
        target_id: txType === "DEPOSIT" ? txTargetId : null,
        amount: Number(txAmount),
        note: txNote || null,
        extra_attributes: { kanal: "Web UI" },
      }),
    });

    if (!ok) {
      setStatusMessage({ type: "error", text: json.message || "Gagal mencatat transaksi." });
      return;
    }

    setTxAmount("");
    setTxNote("");
    setStatusMessage({ type: "success", text: "Transaksi berhasil dicatat & saldo direkonsiliasi!" });
    if (user) loadWorkspaceData(accessToken, user.role);
  }

  // Filter kategori sesuai tipe transaksi
  const expectedCatType = txType === "DEPOSIT" ? "SAVING" : txType;
  const matchingCategories = categories.filter((c) => c.type === expectedCatType);

  if (!user) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-emerald-50 via-slate-50 to-teal-50">
        <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-xl p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
              <Wallet className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Savers Web Service</h1>
              <p className="text-xs text-slate-500">
                Vercel Middleware Gateway · Express + Prisma · OpenRouter AI
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl mb-6">
            <button
              type="button"
              onClick={() => setAuthMode("login")}
              className={`py-2 text-sm font-medium rounded-lg transition ${
                authMode === "login" ? "bg-white text-emerald-700 shadow-xs" : "text-slate-600"
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => setAuthMode("register")}
              className={`py-2 text-sm font-medium rounded-lg transition ${
                authMode === "register" ? "bg-white text-emerald-700 shadow-xs" : "text-slate-600"
              }`}
            >
              Daftar Akun
            </button>
          </div>

          {statusMessage && (
            <div
              className={`mb-4 px-3.5 py-2.5 rounded-xl text-sm ${
                statusMessage.type === "error"
                  ? "bg-rose-50 text-rose-700 border border-rose-200"
                  : "bg-emerald-50 text-emerald-700 border border-emerald-200"
              }`}
            >
              {statusMessage.text}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {authMode === "register" && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ridho Faiq Ahmad"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Kata Sandi</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            {authMode === "register" && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Konfirmasi Kata Sandi
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            )}
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition disabled:opacity-50"
            >
              {busy ? "Memproses..." : authMode === "login" ? "Masuk ke Savers" : "Daftar Sekarang"}
            </button>
          </form>

          {authMode === "login" && (
            <div className="mt-6 pt-5 border-t border-slate-100">
              <p className="text-xs text-slate-500 mb-2.5 font-medium">Akun Demo Seed (klik untuk isi):</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEmail("standard@savers.app");
                    setPassword("Savers123!");
                  }}
                  className="text-xs px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium"
                >
                  STANDARD Demo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmail("pro@savers.app");
                    setPassword("Savers123!");
                  }}
                  className="text-xs px-3 py-2 rounded-xl border border-amber-200 bg-amber-50/70 hover:bg-amber-100 text-amber-800 font-medium"
                >
                  PRO Demo
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-slate-900">Savers</span>
              <span className="ml-2 text-[11px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                Gateway Active
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${
                user.role === "PRO"
                  ? "bg-amber-100 text-amber-800 border border-amber-300"
                  : "bg-slate-100 text-slate-700 border border-slate-200"
              }`}
            >
              {user.role === "PRO" ? <Crown className="w-3.5 h-3.5" /> : <ShieldCheck className="w-3.5 h-3.5" />}
              {user.role}
            </span>

            <button
              type="button"
              onClick={handleSwitchPlan}
              disabled={busy}
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Switch ke {user.role === "PRO" ? "STANDARD" : "PRO"}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              Keluar
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        <nav className="flex gap-2 overflow-x-auto pb-2 mb-6">
          {[
            { id: "dashboard", label: "Dashboard", icon: Wallet },
            { id: "targets", label: "Target Tabungan", icon: Target },
            { id: "transactions", label: "Transaksi", icon: ArrowUpDown },
            { id: "pro", label: "Anggaran (PRO)", icon: Crown },
            { id: "chatbot", label: "Chatbot Savers AI", icon: Bot },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition ${
                  isActive
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>

        {statusMessage && (
          <div
            className={`mb-5 px-4 py-3 rounded-xl text-sm flex justify-between items-center ${
              statusMessage.type === "error"
                ? "bg-rose-50 text-rose-700 border border-rose-200"
                : "bg-emerald-50 text-emerald-700 border border-emerald-200"
            }`}
          >
            <span>{statusMessage.text}</span>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="text-xs underline ml-4"
            >
              Tutup
            </button>
          </div>
        )}

        {activeTab === "dashboard" && dashboard && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-emerald-700 text-white rounded-2xl p-5 shadow-sm">
                <p className="text-xs text-emerald-100">Total Tabungan Terkumpul</p>
                <p className="text-2xl font-bold mt-1">{formatIDR(dashboard.total_savings)}</p>
                <p className="text-xs text-emerald-100 mt-2">
                  {dashboard.target_counts.active} target aktif · {dashboard.target_counts.completed} selesai
                </p>
              </div>
              <div className="bg-white rounded-2xl p-5 border border-slate-200">
                <p className="text-xs text-slate-500">Pemasukan Bulan Ini</p>
                <p className="text-2xl font-bold text-emerald-700 mt-1">
                  {formatIDR(dashboard.monthly_income)}
                </p>
              </div>
              <div className="bg-white rounded-2xl p-5 border border-slate-200">
                <p className="text-xs text-slate-500">Pengeluaran Bulan Ini</p>
                <p className="text-2xl font-bold text-rose-600 mt-1">
                  {formatIDR(dashboard.monthly_expense)}
                </p>
              </div>
              <div className="bg-white rounded-2xl p-5 border border-slate-200">
                <p className="text-xs text-slate-500">Arus Kas Bersih</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {formatIDR(dashboard.net_cashflow)}
                </p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <h2 className="text-base font-semibold text-slate-900 mb-4">Target Tabungan Prioritas</h2>
              {dashboard.priority_targets.length === 0 ? (
                <p className="text-sm text-slate-500">Belum ada target tabungan aktif.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {dashboard.priority_targets.map((t) => (
                    <div key={t.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50">
                      <div className="flex justify-between items-start gap-2">
                        <h3 className="font-semibold text-sm text-slate-900">{t.title}</h3>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-medium">
                          {t.progress_percent}%
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">Tenggat: {t.deadline}</p>
                      <div className="w-full h-2 bg-slate-200 rounded-full mt-3 overflow-hidden">
                        <div
                          className="h-full bg-emerald-600 rounded-full"
                          style={{ width: `${t.progress_percent}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-xs mt-2 text-slate-600">
                        <span>{formatIDR(t.current_amount)}</span>
                        <span>{formatIDR(t.target_amount)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "targets" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form
              onSubmit={handleCreateTarget}
              className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 h-fit"
            >
              <h2 className="font-semibold text-slate-900 flex items-center gap-2">
                <Plus className="w-4 h-4 text-emerald-600" /> Buat Target Baru
              </h2>
              <input
                type="text"
                required
                placeholder="Judul target (mis. Laptop Kerja)"
                value={newTargetTitle}
                onChange={(e) => setNewTargetTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="number"
                required
                min={1}
                placeholder="Nominal target (IDR)"
                value={newTargetAmount}
                onChange={(e) => setNewTargetAmount(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <select
                value={newTargetCategoryId}
                onChange={(e) => setNewTargetCategoryId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              >
                {categories
                  .filter((c) => c.type === "SAVING")
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
              <input
                type="date"
                required
                value={newTargetDeadline}
                onChange={(e) => setNewTargetDeadline(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <button
                type="submit"
                className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium"
              >
                Simpan Target
              </button>
              <p className="text-[11px] text-slate-500">
                Akun STANDARD dibatasi maks. 3 target ACTIVE (PRO tanpa batas).
              </p>
            </form>

            <div className="lg:col-span-2 space-y-3">
              {targets.map((t) => (
                <div
                  key={t.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-slate-900">{t.title}</h3>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {t.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {t.category?.name} · Tenggat {t.deadline}
                    </p>
                    <div className="w-full h-2 bg-slate-100 rounded-full mt-2.5 overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 rounded-full"
                        style={{ width: `${t.progress_percent}%` }}
                      />
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-emerald-700">{formatIDR(t.current_amount)}</p>
                    <p className="text-xs text-slate-500">dari {formatIDR(t.target_amount)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "transactions" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form
              onSubmit={handleCreateTransaction}
              className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 h-fit"
            >
              <h2 className="font-semibold text-slate-900">Catat Transaksi</h2>
              <select
                value={txType}
                onChange={(e) => {
                  const nextType = e.target.value as "DEPOSIT" | "INCOME" | "EXPENSE";
                  setTxType(nextType);
                  const expected = nextType === "DEPOSIT" ? "SAVING" : nextType;
                  const firstMatch = categories.find((c) => c.type === expected);
                  if (firstMatch) setTxCategoryId(firstMatch.id);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              >
                <option value="DEPOSIT">DEPOSIT (Setoran Target)</option>
                <option value="INCOME">INCOME (Pemasukan)</option>
                <option value="EXPENSE">EXPENSE (Pengeluaran)</option>
              </select>

              <select
                value={txCategoryId}
                onChange={(e) => setTxCategoryId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              >
                {matchingCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.type})
                  </option>
                ))}
              </select>

              {txType === "DEPOSIT" && (
                <select
                  value={txTargetId}
                  onChange={(e) => setTxTargetId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  {targets
                    .filter((t) => t.status === "ACTIVE")
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                </select>
              )}

              <input
                type="number"
                required
                min={1}
                placeholder="Nominal (IDR)"
                value={txAmount}
                onChange={(e) => setTxAmount(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="text"
                placeholder="Catatan singkat"
                value={txNote}
                onChange={(e) => setTxNote(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <button
                type="submit"
                className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium"
              >
                Simpan Transaksi
              </button>
            </form>

            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
              {transactions.map((trx) => (
                <div key={trx.id} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-medium text-sm text-slate-900">
                      {trx.note || trx.category?.name || trx.type}
                    </p>
                    <p className="text-xs text-slate-500">
                      {trx.type} · {trx.category?.name}
                      {trx.target ? ` → ${trx.target.title}` : ""}
                    </p>
                  </div>
                  <span
                    className={`font-semibold text-sm ${
                      trx.type === "EXPENSE" ? "text-rose-600" : "text-emerald-700"
                    }`}
                  >
                    {trx.type === "EXPENSE" ? "-" : "+"}
                    {formatIDR(trx.amount)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "pro" && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            {user.role !== "PRO" ? (
              <div className="text-center py-10 space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                  <Lock className="w-6 h-6" />
                </div>
                <h2 className="text-lg font-semibold text-slate-900">Fitur Eksklusif PRO (RBAC)</h2>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  Endpoint <code className="bg-slate-100 px-1.5 py-0.5 rounded">/api/budgets</code> dan{" "}
                  <code className="bg-slate-100 px-1.5 py-0.5 rounded">/api/recurring-plans</code> dilindungi
                  verifikasi role langsung di PostgreSQL (403 Forbidden untuk STANDARD).
                </p>
                <button
                  type="button"
                  onClick={handleSwitchPlan}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold"
                >
                  <Crown className="w-4 h-4" /> Simulasi Upgrade ke PRO
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <h2 className="text-base font-semibold text-slate-900">
                  Anggaran Bulanan (Monthly Budgets — PRO)
                </h2>
                {budgets.length === 0 ? (
                  <p className="text-sm text-slate-500">Belum ada anggaran bulanan tercatat.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {budgets.map((b) => (
                      <div key={b.id} className="p-4 rounded-xl border border-slate-200">
                        <div className="flex justify-between items-center">
                          <span className="font-semibold text-sm">{b.category?.name}</span>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                              b.alert_status === "CRITICAL"
                                ? "bg-rose-100 text-rose-700"
                                : b.alert_status === "WARNING"
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-emerald-100 text-emerald-700"
                            }`}
                          >
                            {b.alert_status} ({b.usage_percent}%)
                          </span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-full mt-2.5 overflow-hidden">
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
                        <p className="text-xs text-slate-500 mt-2">
                          Terpakai {formatIDR(b.spent_amount)} dari {formatIDR(b.limit_amount)} (Periode{" "}
                          {b.period_month}/{b.period_year})
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === "chatbot" && (
          <div className="max-w-3xl mx-auto">
            <ChatbotWidget accessToken={accessToken} userRole={user.role} inline />
          </div>
        )}
      </div>

      {activeTab !== "chatbot" && (
        <ChatbotWidget accessToken={accessToken} userRole={user.role} />
      )}
    </div>
  );
}
