"use client";

import React, { useState, useEffect, useCallback } from "react";
import { gatewayRequest } from "@/lib/api";
import type {
  ActiveTab,
  BudgetItem,
  CategoryItem,
  DashboardData,
  RecurringPlanItem,
  TargetItem,
  TransactionItem,
  UserSession,
} from "@/lib/types";
import AuthView from "@/components/AuthView";
import HeaderNav from "@/components/HeaderNav";
import DashboardSection from "@/components/DashboardSection";
import TargetsSection from "@/components/TargetsSection";
import TransactionsSection from "@/components/TransactionsSection";
import CategoriesSection from "@/components/CategoriesSection";
import ProPlanningSection from "@/components/ProPlanningSection";
import ProfileSection from "@/components/ProfileSection";
import ChatbotWidget from "@/components/ChatbotWidget";

export default function SaversHomePage() {
  const [accessToken, setAccessToken] = useState("");
  const [refreshToken, setRefreshToken] = useState("");
  const [user, setUser] = useState<UserSession | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>("dashboard");
  const [statusMessage, setStatusMessage] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [targets, setTargets] = useState<TargetItem[]>([]);
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [budgets, setBudgets] = useState<BudgetItem[]>([]);
  const [plans, setPlans] = useState<RecurringPlanItem[]>([]);

  const notify = useCallback((type: "success" | "error", text: string) => {
    setStatusMessage({ type, text });
  }, []);

  const loadWorkspaceData = useCallback(async (token: string, role: "STANDARD" | "PRO") => {
    const [dashRes, catRes, tgtRes, trxRes] = await Promise.all([
      gatewayRequest<DashboardData>("/dashboard", {}, token),
      gatewayRequest<CategoryItem[]>("/categories", {}, token),
      gatewayRequest<TargetItem[]>("/targets", {}, token),
      gatewayRequest<TransactionItem[]>("/transactions", {}, token),
    ]);

    if (dashRes.ok) setDashboard(dashRes.json.data);
    if (catRes.ok) setCategories(catRes.json.data || []);
    if (tgtRes.ok) setTargets(tgtRes.json.data || []);
    if (trxRes.ok) setTransactions(trxRes.json.data || []);

    if (role === "PRO") {
      const [bgtRes, planRes] = await Promise.all([
        gatewayRequest<BudgetItem[]>("/budgets", {}, token),
        gatewayRequest<RecurringPlanItem[]>("/recurring-plans", {}, token),
      ]);
      if (bgtRes.ok) setBudgets(bgtRes.json.data || []);
      if (planRes.ok) setPlans(planRes.json.data || []);
    } else {
      setBudgets([]);
      setPlans([]);
    }
  }, []);

  useEffect(() => {
    if (accessToken && user) {
      loadWorkspaceData(accessToken, user.role);
    }
  }, [accessToken, user, loadWorkspaceData]);

  async function handleSwitchPlan() {
    if (!user) return;
    const nextRole = user.role === "PRO" ? "STANDARD" : "PRO";
    setBusy(true);
    setStatusMessage(null);
    const { ok, json } = await gatewayRequest<{
      user: UserSession;
      access_token: string;
      refresh_token: string;
    }>(
      "/auth/switch-plan",
      {
        method: "POST",
        body: JSON.stringify({ role: nextRole }),
      },
      accessToken
    );
    setBusy(false);

    if (!ok || !json.success) {
      notify("error", json.message || "Gagal melakukan simulasi perubahan paket.");
      return;
    }

    setAccessToken(json.data.access_token);
    setRefreshToken(json.data.refresh_token);
    setUser(json.data.user);
    notify("success", json.message);
  }

  async function handleLogout() {
    if (!window.confirm("Apakah Anda yakin ingin keluar dan mencabut sesi aktif saat ini?")) {
      return;
    }
    if (refreshToken) {
      await gatewayRequest(
        "/auth/logout",
        {
          method: "POST",
          body: JSON.stringify({ refresh_token: refreshToken }),
        },
        accessToken
      );
    }
    setAccessToken("");
    setRefreshToken("");
    setUser(null);
    setDashboard(null);
    setActiveTab("dashboard");
  }

  if (!user) {
    return (
      <AuthView
        onAuthenticated={({ user: authedUser, accessToken: nextAt, refreshToken: nextRt, message }) => {
          setAccessToken(nextAt);
          setRefreshToken(nextRt);
          setUser(authedUser);
          notify("success", message);
        }}
      />
    );
  }

  const refreshAll = () => loadWorkspaceData(accessToken, user.role);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <HeaderNav
        user={user}
        activeTab={activeTab}
        busy={busy}
        onTabChange={setActiveTab}
        onSwitchPlan={handleSwitchPlan}
        onLogout={handleLogout}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-7">
        {statusMessage && (
          <div
            role="status"
            className={`mb-6 px-4 py-3 rounded-xl text-sm flex justify-between items-center border ${
              statusMessage.type === "error"
                ? "bg-rose-50 text-rose-800 border-rose-200"
                : "bg-emerald-50 text-emerald-900 border-emerald-200"
            }`}
          >
            <span>{statusMessage.text}</span>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="text-xs font-semibold underline ml-4 cursor-pointer"
            >
              Tutup
            </button>
          </div>
        )}

        {activeTab === "dashboard" && dashboard && (
          <DashboardSection
            user={user}
            dashboard={dashboard}
            recentTransactions={transactions}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === "targets" && (
          <TargetsSection
            accessToken={accessToken}
            userRole={user.role}
            targets={targets}
            categories={categories}
            onRefresh={refreshAll}
            onNotify={notify}
          />
        )}

        {activeTab === "transactions" && (
          <TransactionsSection
            accessToken={accessToken}
            transactions={transactions}
            categories={categories}
            targets={targets}
            onRefresh={refreshAll}
            onNotify={notify}
          />
        )}

        {activeTab === "categories" && (
          <CategoriesSection
            accessToken={accessToken}
            categories={categories}
            onRefresh={refreshAll}
            onNotify={notify}
          />
        )}

        {activeTab === "pro" && (
          <ProPlanningSection
            accessToken={accessToken}
            userRole={user.role}
            budgets={budgets}
            plans={plans}
            categories={categories}
            targets={targets}
            onSwitchPlan={handleSwitchPlan}
            onRefresh={refreshAll}
            onNotify={notify}
          />
        )}

        {activeTab === "profile" && (
          <ProfileSection
            accessToken={accessToken}
            user={user}
            busy={busy}
            onUserUpdated={setUser}
            onSwitchPlan={handleSwitchPlan}
            onLogout={handleLogout}
            onNotify={notify}
          />
        )}

        {activeTab === "chatbot" && (
          <div className="max-w-3xl mx-auto">
            <ChatbotWidget
              accessToken={accessToken}
              userName={user.name}
              userRole={user.role}
              inline
            />
          </div>
        )}
      </main>

      {activeTab !== "chatbot" && (
        <ChatbotWidget accessToken={accessToken} userName={user.name} userRole={user.role} />
      )}
    </div>
  );
}
