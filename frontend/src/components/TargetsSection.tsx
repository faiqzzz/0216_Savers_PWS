"use client";

import React, { useState } from "react";
import { Plus, Search, Pause, Play, Trash2 } from "lucide-react";
import { gatewayRequest } from "@/lib/api";
import { formatIDR, formatDateID } from "@/lib/format";
import type { CategoryItem, TargetItem, TargetStatus, UserRole } from "@/lib/types";

interface TargetsSectionProps {
  accessToken: string;
  userRole: UserRole;
  targets: TargetItem[];
  categories: CategoryItem[];
  onRefresh: () => Promise<void>;
  onNotify: (type: "success" | "error", text: string) => void;
}

export default function TargetsSection({
  accessToken,
  userRole,
  targets,
  categories,
  onRefresh,
  onNotify,
}: TargetsSectionProps) {
  const savingCategories = categories.filter((c) => c.type === "SAVING");
  const [title, setTitle] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [deadline, setDeadline] = useState("2027-12-31");
  const [categoryId, setCategoryId] = useState(savingCategories[0]?.id || "");
  const [priority, setPriority] = useState("Tinggi");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | TargetStatus>("ALL");
  const [submitting, setSubmitting] = useState(false);

  const selectedCategoryId = categoryId || savingCategories[0]?.id || "";

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const { ok, json } = await gatewayRequest(
      "/targets",
      {
        method: "POST",
        body: JSON.stringify({
          category_id: selectedCategoryId,
          title: title.trim(),
          target_amount: Number(targetAmount),
          deadline,
          custom_fields: { prioritas: priority },
        }),
      },
      accessToken
    );
    setSubmitting(false);

    if (!ok || !json.success) {
      onNotify("error", json.message || "Gagal menambahkan target tabungan.");
      return;
    }

    setTitle("");
    setTargetAmount("");
    onNotify("success", "Target tabungan baru berhasil disimpan.");
    await onRefresh();
  }

  async function handleToggleStatus(target: TargetItem) {
    const nextStatus = target.status === "ACTIVE" ? "PAUSED" : "ACTIVE";
    const { ok, json } = await gatewayRequest(
      `/targets/${target.id}`,
      {
        method: "PUT",
        body: JSON.stringify({ status: nextStatus }),
      },
      accessToken
    );
    if (!ok || !json.success) {
      onNotify("error", json.message || "Gagal memperbarui status target.");
      return;
    }
    onNotify("success", `Status target "${target.title}" diperbarui menjadi ${nextStatus}.`);
    await onRefresh();
  }

  async function handleDelete(target: TargetItem) {
    if (!window.confirm(`Apakah Anda yakin ingin menghapus target "${target.title}"?`)) {
      return;
    }
    const { ok, json } = await gatewayRequest(`/targets/${target.id}`, { method: "DELETE" }, accessToken);
    if (!ok || !json.success) {
      onNotify("error", json.message || "Target tidak dapat dihapus.");
      return;
    }
    onNotify("success", `Target "${target.title}" berhasil dihapus.`);
    await onRefresh();
  }

  const filteredTargets = targets.filter((t) => {
    const matchStatus = statusFilter === "ALL" || t.status === statusFilter;
    const matchQuery =
      !searchQuery.trim() || t.title.toLowerCase().includes(searchQuery.trim().toLowerCase());
    return matchStatus && matchQuery;
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Form Create Target */}
      <form
        onSubmit={handleCreate}
        className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-6 space-y-4 h-fit"
      >
        <div>
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <Plus className="w-4 h-4 text-emerald-700" />
            Tambah Target Tabungan
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {userRole === "PRO"
              ? "Paket PRO: Anda dapat membuat target aktif tanpa batas jumlah."
              : "Paket STANDARD: maksimal 3 target berstatus ACTIVE secara bersamaan."}
          </p>
        </div>

        <div>
          <label htmlFor="tgt-title" className="block text-xs font-medium text-slate-700 mb-1">
            Judul Target
          </label>
          <input
            id="tgt-title"
            type="text"
            required
            placeholder="Contoh: Dana Pendidikan S2"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>

        <div>
          <label htmlFor="tgt-amount" className="block text-xs font-medium text-slate-700 mb-1">
            Nominal Target (IDR)
          </label>
          <input
            id="tgt-amount"
            type="number"
            required
            min={1}
            placeholder="Contoh: 15000000"
            value={targetAmount}
            onChange={(e) => setTargetAmount(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>

        <div>
          <label htmlFor="tgt-category" className="block text-xs font-medium text-slate-700 mb-1">
            Kategori Tabungan
          </label>
          <select
            id="tgt-category"
            value={selectedCategoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
          >
            {savingCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="tgt-deadline" className="block text-xs font-medium text-slate-700 mb-1">
              Tenggat Waktu
            </label>
            <input
              id="tgt-deadline"
              type="date"
              required
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
          <div>
            <label htmlFor="tgt-priority" className="block text-xs font-medium text-slate-700 mb-1">
              Prioritas
            </label>
            <select
              id="tgt-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="Tinggi">Tinggi</option>
              <option value="Sedang">Sedang</option>
              <option value="Rendah">Rendah</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full min-h-[44px] py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition disabled:opacity-50 cursor-pointer"
        >
          {submitting ? "Menyimpan..." : "Simpan Target Tabungan"}
        </button>
      </form>

      {/* Targets List */}
      <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-100">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Cari target tabungan"
              placeholder="Cari judul target tabungan..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <select
            aria-label="Filter status target"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "ALL" | TargetStatus)}
            className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
          >
            <option value="ALL">Semua Status ({targets.length})</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="PAUSED">PAUSED</option>
          </select>
        </div>

        {filteredTargets.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-500">
            Tidak ada target tabungan yang sesuai dengan filter Anda.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredTargets.map((t) => (
              <div key={t.id} className="py-5 first:pt-4 last:pb-0">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-semibold text-slate-900">{t.title}</h3>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                          t.status === "COMPLETED"
                            ? "bg-emerald-100 text-emerald-800"
                            : t.status === "PAUSED"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {t.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Kategori: {t.category?.name || "-"} · Tenggat {formatDateID(t.deadline)}
                    </p>
                  </div>

                  <div className="text-left sm:text-right shrink-0">
                    <p className="text-base font-bold text-emerald-700 tabular-nums">
                      {formatIDR(t.current_amount)}
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      dari {formatIDR(t.target_amount)} ({t.progress_percent}%)
                    </p>
                  </div>
                </div>

                <div className="mt-3 w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 rounded-full"
                    style={{ width: `${t.progress_percent}%` }}
                  />
                </div>

                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-500 tabular-nums">
                    Sisa kebutuhan: {formatIDR(t.remaining_amount)}
                  </span>
                  <div className="flex items-center gap-2">
                    {t.status !== "COMPLETED" && (
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(t)}
                        className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer"
                      >
                        {t.status === "ACTIVE" ? (
                          <>
                            <Pause className="w-3.5 h-3.5" /> Jeda
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5" /> Aktifkan
                          </>
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(t)}
                      aria-label={`Hapus target ${t.title}`}
                      className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-700 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Hapus
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
