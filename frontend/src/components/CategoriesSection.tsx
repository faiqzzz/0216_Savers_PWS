"use client";

import React, { useState } from "react";
import { Plus, Trash2, Lock } from "lucide-react";
import { gatewayRequest } from "@/lib/api";
import type { CategoryItem, CategoryType } from "@/lib/types";

interface CategoriesSectionProps {
  accessToken: string;
  categories: CategoryItem[];
  onRefresh: () => Promise<void>;
  onNotify: (type: "success" | "error", text: string) => void;
}

export default function CategoriesSection({
  accessToken,
  categories,
  onRefresh,
  onNotify,
}: CategoriesSectionProps) {
  const [name, setName] = useState("");
  const [type, setType] = useState<CategoryType>("EXPENSE");
  const [colorHex, setColorHex] = useState("#047857");
  const [submitting, setSubmitting] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const { ok, json } = await gatewayRequest(
      "/categories",
      {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          type,
          color_hex: colorHex,
          metadata: { sumber: "Web UI" },
        }),
      },
      accessToken
    );
    setSubmitting(false);

    if (!ok || !json.success) {
      onNotify("error", json.message || "Gagal menambahkan kategori pribadi.");
      return;
    }

    setName("");
    onNotify("success", "Kategori pribadi baru berhasil ditambahkan.");
    await onRefresh();
  }

  async function handleDelete(cat: CategoryItem) {
    if (!window.confirm(`Apakah Anda yakin ingin menghapus kategori "${cat.name}"?`)) {
      return;
    }
    const { ok, json } = await gatewayRequest(`/categories/${cat.id}`, { method: "DELETE" }, accessToken);
    if (!ok || !json.success) {
      onNotify("error", json.message || "Kategori tidak dapat dihapus.");
      return;
    }
    onNotify("success", `Kategori "${cat.name}" berhasil dihapus.`);
    await onRefresh();
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form
        onSubmit={handleCreate}
        className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-6 space-y-4 h-fit"
      >
        <div>
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <Plus className="w-4 h-4 text-emerald-700" />
            Tambah Kategori Pribadi
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Kategori bawaan sistem bersifat baca-saja; Anda dapat menambahkan kategori khusus di sini.
          </p>
        </div>

        <div>
          <label htmlFor="cat-name" className="block text-xs font-medium text-slate-700 mb-1">
            Nama Kategori
          </label>
          <input
            id="cat-name"
            type="text"
            required
            placeholder="Contoh: Buku & Referensi"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="cat-type" className="block text-xs font-medium text-slate-700 mb-1">
              Tipe Kategori
            </label>
            <select
              id="cat-type"
              value={type}
              onChange={(e) => setType(e.target.value as CategoryType)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="SAVING">SAVING</option>
              <option value="INCOME">INCOME</option>
              <option value="EXPENSE">EXPENSE</option>
            </select>
          </div>
          <div>
            <label htmlFor="cat-color" className="block text-xs font-medium text-slate-700 mb-1">
              Warna Penanda
            </label>
            <input
              id="cat-color"
              type="color"
              value={colorHex}
              onChange={(e) => setColorHex(e.target.value)}
              className="w-full h-[42px] px-1.5 py-1 rounded-xl border border-slate-300 bg-white cursor-pointer"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full min-h-[44px] py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition disabled:opacity-50 cursor-pointer"
        >
          {submitting ? "Menyimpan..." : "Simpan Kategori"}
        </button>
      </form>

      <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6">
        <h2 className="text-base font-semibold text-slate-900 pb-4 border-b border-slate-100">
          Daftar Kategori ({categories.length})
        </h2>
        <div className="divide-y divide-slate-100">
          {categories.map((cat) => (
            <div key={cat.id} className="py-3.5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: cat.color_hex || "#047857" }}
                />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{cat.name}</p>
                  <p className="text-xs text-slate-500">
                    {cat.type} · {cat.is_builtin ? "Kategori Bawaan Sistem" : "Kategori Pribadi"}
                  </p>
                </div>
              </div>

              {cat.is_builtin ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md">
                  <Lock className="w-3 h-3" /> Baca-Saja
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => handleDelete(cat)}
                  aria-label={`Hapus kategori ${cat.name}`}
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
