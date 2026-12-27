"use client";

import React, { useState } from "react";
import { Plus, Search, Trash2 } from "lucide-react";
import { gatewayRequest } from "@/lib/api";
import { formatIDR, formatDateID } from "@/lib/format";
import type { CategoryItem, TargetItem, TransactionItem, TransactionType } from "@/lib/types";

interface TransactionsSectionProps {
  accessToken: string;
  transactions: TransactionItem[];
  categories: CategoryItem[];
  targets: TargetItem[];
  onRefresh: () => Promise<void>;
  onNotify: (type: "success" | "error", text: string) => void;
}

export default function TransactionsSection({
  accessToken,
  transactions,
  categories,
  targets,
  onRefresh,
  onNotify,
}: TransactionsSectionProps) {
  const [txType, setTxType] = useState<TransactionType>("DEPOSIT");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [method, setMethod] = useState("Transfer Bank");
  const [categoryId, setCategoryId] = useState("");
  const [targetId, setTargetId] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"ALL" | TransactionType>("ALL");
  const [submitting, setSubmitting] = useState(false);

  const expectedCategoryType = txType === "DEPOSIT" ? "SAVING" : txType;
  const matchingCategories = categories.filter((c) => c.type === expectedCategoryType);
  const activeTargets = targets.filter((t) => t.status === "ACTIVE");

  const resolvedCategoryId =
    matchingCategories.some((c) => c.id === categoryId)
      ? categoryId
      : matchingCategories[0]?.id || "";
  const resolvedTargetId =
    activeTargets.some((t) => t.id === targetId) ? targetId : activeTargets[0]?.id || "";

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const { ok, json } = await gatewayRequest(
      "/transactions",
      {
        method: "POST",
        body: JSON.stringify({
          type: txType,
          category_id: resolvedCategoryId,
          target_id: txType === "DEPOSIT" ? resolvedTargetId : null,
          amount: Number(amount),
          note: note.trim() || null,
          extra_attributes: { metode: method },
        }),
      },
      accessToken
    );
    setSubmitting(false);

    if (!ok || !json.success) {
      onNotify("error", json.message || "Gagal mencatat transaksi.");
      return;
    }

    setAmount("");
    setNote("");
    onNotify("success", "Transaksi berhasil dicatat dan saldo telah direkonsiliasi.");
    await onRefresh();
  }

  async function handleDelete(trx: TransactionItem) {
    if (!window.confirm("Apakah Anda yakin ingin menghapus catatan transaksi ini?")) {
      return;
    }
    const { ok, json } = await gatewayRequest(`/transactions/${trx.id}`, { method: "DELETE" }, accessToken);
    if (!ok || !json.success) {
      onNotify("error", json.message || "Gagal menghapus transaksi.");
      return;
    }
    onNotify("success", "Transaksi berhasil dihapus dan saldo diperbarui.");
    await onRefresh();
  }

  const filtered = transactions.filter((t) => {
    const matchType = typeFilter === "ALL" || t.type === typeFilter;
    const matchQuery =
      !searchQuery.trim() ||
      (t.note || "").toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
      (t.category?.name || "").toLowerCase().includes(searchQuery.trim().toLowerCase());
    return matchType && matchQuery;
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form
        onSubmit={handleCreate}
        className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-6 space-y-4 h-fit"
      >
        <div>
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <Plus className="w-4 h-4 text-emerald-700" />
            Pencatatan Transaksi
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Transaksi DEPOSIT akan memperbarui saldo target tabungan secara atomik.
          </p>
        </div>

        <div>
          <label htmlFor="trx-type" className="block text-xs font-medium text-slate-700 mb-1">
            Jenis Transaksi
          </label>
          <select
            id="trx-type"
            value={txType}
            onChange={(e) => setTxType(e.target.value as TransactionType)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
          >
            <option value="DEPOSIT">DEPOSIT — Setoran ke Target</option>
            <option value="INCOME">INCOME — Pemasukan Umum</option>
            <option value="EXPENSE">EXPENSE — Pengeluaran Umum</option>
          </select>
        </div>

        <div>
          <label htmlFor="trx-category" className="block text-xs font-medium text-slate-700 mb-1">
            Kategori ({expectedCategoryType})
          </label>
          <select
            id="trx-category"
            value={resolvedCategoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
          >
            {matchingCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {txType === "DEPOSIT" && (
          <div>
            <label htmlFor="trx-target" className="block text-xs font-medium text-slate-700 mb-1">
              Target Tabungan Tujuan (ACTIVE)
            </label>
            {activeTargets.length === 0 ? (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                Belum terdapat target berstatus ACTIVE. Buat target terlebih dahulu.
              </p>
            ) : (
              <select
                id="trx-target"
                value={resolvedTargetId}
                onChange={(e) => setTargetId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {activeTargets.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title} ({t.progress_percent}%)
                  </option>
                ))}
              </select>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="trx-amount" className="block text-xs font-medium text-slate-700 mb-1">
              Nominal (IDR)
            </label>
            <input
              id="trx-amount"
              type="number"
              required
              min={1}
              placeholder="250000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
          <div>
            <label htmlFor="trx-method" className="block text-xs font-medium text-slate-700 mb-1">
              Metode
            </label>
            <select
              id="trx-method"
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="Transfer Bank">Transfer Bank</option>
              <option value="QRIS">QRIS</option>
              <option value="Tunai">Tunai</option>
              <option value="Dompet Digital">Dompet Digital</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="trx-note" className="block text-xs font-medium text-slate-700 mb-1">
            Catatan (Opsional)
          </label>
          <input
            id="trx-note"
            type="text"
            placeholder="Contoh: Setoran bulanan dana darurat"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>

        <button
          type="submit"
          disabled={submitting || (txType === "DEPOSIT" && activeTargets.length === 0)}
          className="w-full min-h-[44px] py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition disabled:opacity-50 cursor-pointer"
        >
          {submitting ? "Menyimpan..." : "Simpan Transaksi"}
        </button>
      </form>

      <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-100">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Cari transaksi"
              placeholder="Cari catatan atau kategori transaksi..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <select
            aria-label="Filter jenis transaksi"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as "ALL" | TransactionType)}
            className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
          >
            <option value="ALL">Semua Jenis ({transactions.length})</option>
            <option value="DEPOSIT">DEPOSIT</option>
            <option value="INCOME">INCOME</option>
            <option value="EXPENSE">EXPENSE</option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-500">
            Belum ada riwayat transaksi yang sesuai.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((trx) => (
              <div
                key={trx.id}
                className="py-4 first:pt-4 last:pb-0 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {trx.note || trx.category?.name || trx.type}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {trx.type} · {trx.category?.name}
                    {trx.target ? ` → ${trx.target.title}` : ""} · {formatDateID(trx.transaction_date)}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className={`text-sm font-bold tabular-nums ${
                      trx.type === "EXPENSE" ? "text-rose-600" : "text-emerald-700"
                    }`}
                  >
                    {trx.type === "EXPENSE" ? "-" : "+"}
                    {formatIDR(trx.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDelete(trx)}
                    aria-label="Hapus transaksi"
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
