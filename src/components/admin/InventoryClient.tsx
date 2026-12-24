"use client";

import React, { useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  Minus,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { useAdmin } from "./AdminShell";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { StockBadge } from "@/components/StockBadge";
import { formatCurrency, MEDICINE_CATEGORIES } from "@/lib/validation";
import type { MedicineAdmin, StockStatus } from "@/lib/types";

interface InventoryClientProps {
  initialItems: MedicineAdmin[];
  globalThreshold: number;
}

const EMPTY_FORM = {
  sku: "",
  name: "",
  generic_name: "",
  manufacturer: "",
  category: MEDICINE_CATEGORIES[0] as string,
  pack_size: "",
  mrp: "",
  ptr: "",
  ptc: "",
  quantity: "0",
  low_stock_threshold_override: "",
  is_prescription_required: false,
  is_featured: false,
  is_public: true,
  description: "",
};

export function InventoryClient({
  initialItems,
  globalThreshold,
}: InventoryClientProps) {
  const { apiFetch } = useAdmin();
  const router = useRouter();
  const [items, setItems] = useState<MedicineAdmin[]>(initialItems);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StockStatus | "">("");
  const [visibilityFilter, setVisibilityFilter] = useState<"all" | "public" | "hidden">("all");
  const [editing, setEditing] = useState<MedicineAdmin | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<MedicineAdmin | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const reload = async (overrideSearch?: string) => {
    const params = new URLSearchParams();
    const s = overrideSearch !== undefined ? overrideSearch : search;
    if (s.trim()) params.set("search", s.trim());
    if (statusFilter) params.set("status", statusFilter);
    if (visibilityFilter !== "all") params.set("visibility", visibilityFilter);
    const res = await fetch(`/api/admin/medicines?${params.toString()}`, { cache: "no-store" });
    if (res.ok) {
      const json = (await res.json()) as { items: MedicineAdmin[] };
      setItems(json.items);
    }
    router.refresh();
  };

  const filtered = items.filter((m) => {
    const q = search.trim().toLowerCase();
    if (
      q &&
      !(
        m.name.toLowerCase().includes(q) ||
        m.generic_name.toLowerCase().includes(q) ||
        m.manufacturer.toLowerCase().includes(q) ||
        (m.sku || "").toLowerCase().includes(q)
      )
    ) {
      return false;
    }
    if (statusFilter && m.stock_status !== statusFilter) return false;
    if (visibilityFilter === "public" && m.is_public !== 1) return false;
    if (visibilityFilter === "hidden" && m.is_public !== 0) return false;
    return true;
  });

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setImageFile(null);
    setRemoveImage(false);
    dialogRef.current?.showModal();
  };

  const openEdit = (m: MedicineAdmin) => {
    setEditing(m);
    setForm({
      sku: m.sku || "",
      name: m.name,
      generic_name: m.generic_name,
      manufacturer: m.manufacturer,
      category: m.category,
      pack_size: m.pack_size || "",
      mrp: String(m.mrp),
      ptr: m.ptr !== null ? String(m.ptr) : "",
      ptc: m.ptc !== null ? String(m.ptc) : "",
      quantity: String(m.quantity),
      low_stock_threshold_override:
        m.low_stock_threshold_override !== null
          ? String(m.low_stock_threshold_override)
          : "",
      is_prescription_required: m.is_prescription_required === 1,
      is_featured: m.is_featured === 1,
      is_public: m.is_public === 1,
      description: m.description || "",
    });
    setImageFile(null);
    setRemoveImage(false);
    dialogRef.current?.showModal();
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const fd = new FormData();
      fd.append("sku", form.sku);
      fd.append("name", form.name);
      fd.append("generic_name", form.generic_name);
      fd.append("manufacturer", form.manufacturer);
      fd.append("category", form.category);
      fd.append("pack_size", form.pack_size);
      fd.append("mrp", form.mrp);
      fd.append("ptr", form.ptr);
      fd.append("ptc", form.ptc);
      fd.append("quantity", form.quantity);
      fd.append("low_stock_threshold_override", form.low_stock_threshold_override);
      fd.append("is_prescription_required", form.is_prescription_required ? "1" : "0");
      fd.append("is_featured", form.is_featured ? "1" : "0");
      fd.append("is_public", form.is_public ? "1" : "0");
      fd.append("description", form.description);
      if (imageFile) fd.append("image", imageFile);
      if (removeImage) fd.append("remove_image", "1");

      const res = await apiFetch(
        editing ? `/api/admin/medicines/${editing.id}` : "/api/admin/medicines",
        { method: editing ? "PUT" : "POST", body: fd }
      );
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setMsg({ type: "err", text: json.error || "Failed to save medicine." });
        return;
      }
      dialogRef.current?.close();
      setMsg({
        type: "ok",
        text: editing ? `Updated "${form.name}".` : `Added "${form.name}".`,
      });
      await reload("");
      setSearch("");
    } finally {
      setBusy(false);
    }
  };

  const quickPatch = async (
    m: MedicineAdmin,
    patch: { quantity?: number; is_public?: boolean; is_featured?: boolean }
  ) => {
    const res = await apiFetch(`/api/admin/medicines/${m.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      await reload();
    } else {
      setMsg({ type: "err", text: "Quick update failed." });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      const res = await apiFetch(`/api/admin/medicines/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setMsg({ type: "ok", text: `Deleted "${deleteTarget.name}".` });
        await reload();
      } else {
        setMsg({ type: "err", text: "Failed to delete medicine." });
      }
    } finally {
      setBusy(false);
      setDeleteTarget(null);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0B2545] focus:border-[#087F5B] focus:outline-none focus:ring-2 focus:ring-[#087F5B]/20";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0B2545] sm:text-3xl">
            Medicine Inventory
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Global low-stock threshold: <strong>{globalThreshold} units</strong> (configurable in Store Profile).
            Public users only see stock badges, never exact quantities.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 rounded-xl bg-[#087F5B] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#066347] cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Medicine
        </button>
      </div>

      {msg ? (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
            msg.type === "ok"
              ? "border-[#C4E5D5] bg-[#E8F5EF] text-[#066347]"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          {msg.text}
        </div>
      ) : null}

      {/* Filters */}
      <div className="grid gap-3 sm:grid-cols-12 rounded-2xl border border-slate-200 bg-white p-4 card-elevated">
        <div className="sm:col-span-6 relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by name, salt, manufacturer, or SKU..."
            className="w-full rounded-xl border border-slate-300 py-2 pl-10 pr-4 text-sm text-[#0B2545] focus:border-[#087F5B] focus:outline-none"
          />
        </div>
        <div className="sm:col-span-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StockStatus | "")}
            className={inputClass}
          >
            <option value="">All Stock Status</option>
            <option value="In Stock">In Stock</option>
            <option value="Low Stock">Low Stock</option>
            <option value="Out of Stock">Out of Stock</option>
          </select>
        </div>
        <div className="sm:col-span-3">
          <select
            value={visibilityFilter}
            onChange={(e) => setVisibilityFilter(e.target.value as "all" | "public" | "hidden")}
            className={inputClass}
          >
            <option value="all">All Visibility</option>
            <option value="public">Public Only</option>
            <option value="hidden">Hidden Only</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div
        tabIndex={0}
        role="region"
        aria-labelledby="admin-inv-caption"
        className="responsive-table-wrap responsive-table-stacked rounded-2xl border border-slate-200 bg-white card-elevated"
      >
        <table>
          <caption id="admin-inv-caption" className="sr-only">
            Admin medicine inventory table
          </caption>
          <thead className="bg-[#0B2545] text-white text-xs uppercase tracking-wider">
            <tr>
              <th className="px-4 py-3.5 text-left font-semibold">Medicine</th>
              <th className="px-3 py-3.5 text-left font-semibold">Manufacturer</th>
              <th className="px-3 py-3.5 text-right font-semibold">MRP</th>
              <th className="px-3 py-3.5 text-right font-semibold">PTR / PTC</th>
              <th className="px-3 py-3.5 text-center font-semibold">Qty</th>
              <th className="px-3 py-3.5 text-left font-semibold">Status</th>
              <th className="px-3 py-3.5 text-center font-semibold">Flags</th>
              <th className="px-4 py-3.5 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {filtered.map((m) => (
              <tr key={m.id} className="hover:bg-[#E8F5EF]/25 transition">
                <td data-label="Medicine" className="px-4 py-3.5 text-left">
                  <div className="font-bold text-[#0B2545]">{m.name}</div>
                  <div className="text-xs text-slate-500">{m.generic_name}</div>
                </td>
                <td data-label="Manufacturer" className="px-3 py-3.5 text-xs text-slate-600">
                  {m.manufacturer}
                </td>
                <td data-label="MRP" className="px-3 py-3.5 text-right font-bold text-[#0B2545] whitespace-nowrap">
                  {formatCurrency(m.mrp)}
                </td>
                <td data-label="PTR / PTC" className="px-3 py-3.5 text-right text-xs text-slate-600 whitespace-nowrap">
                  <div>{formatCurrency(m.ptr)}</div>
                  <div className="text-slate-400">{formatCurrency(m.ptc)}</div>
                </td>
                <td data-label="Qty" className="px-3 py-3.5 text-center">
                  <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-[#F5F7F8] p-1">
                    <button
                      type="button"
                      aria-label={`Decrease quantity for ${m.name}`}
                      onClick={() => quickPatch(m, { quantity: Math.max(0, m.quantity - 1) })}
                      className="rounded p-1 hover:bg-white cursor-pointer"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="min-w-[2.2rem] text-center text-xs font-extrabold text-[#0B2545]">
                      {m.quantity}
                    </span>
                    <button
                      type="button"
                      aria-label={`Increase quantity for ${m.name}`}
                      onClick={() => quickPatch(m, { quantity: m.quantity + 1 })}
                      className="rounded p-1 hover:bg-white cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </td>
                <td data-label="Status" className="px-3 py-3.5">
                  <StockBadge status={m.stock_status} />
                </td>
                <td data-label="Flags" className="px-3 py-3.5 text-center">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      title={m.is_public === 1 ? "Visible publicly — click to hide" : "Hidden — click to make public"}
                      onClick={() => quickPatch(m, { is_public: m.is_public !== 1 })}
                      className={`rounded-lg p-1.5 cursor-pointer ${
                        m.is_public === 1
                          ? "bg-[#E8F5EF] text-[#087F5B]"
                          : "bg-slate-100 text-slate-400"
                      }`}
                    >
                      {m.is_public === 1 ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      title={m.is_featured === 1 ? "Featured on Home — click to unfeature" : "Click to feature on Home"}
                      onClick={() => quickPatch(m, { is_featured: m.is_featured !== 1 })}
                      className={`rounded-lg p-1.5 cursor-pointer ${
                        m.is_featured === 1
                          ? "bg-amber-50 text-[#D4A94D]"
                          : "bg-slate-100 text-slate-400"
                      }`}
                    >
                      <Star className="h-4 w-4" fill={m.is_featured === 1 ? "currentColor" : "none"} />
                    </button>
                  </div>
                </td>
                <td data-label="Actions" className="px-4 py-3.5 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(m)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0B2545] hover:border-[#087F5B] cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5 inline mr-1" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${m.name}`}
                      onClick={() => setDeleteTarget(m)}
                      className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Medicine Dialog */}
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        className="w-[min(95vw,46rem)] rounded-2xl bg-white p-0 shadow-2xl border border-slate-200"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 id={titleId} className="text-lg font-bold text-[#0B2545]">
            {editing ? `Edit Medicine — ${editing.name}` : "Add New Medicine"}
          </h2>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-4 max-h-[75dvh] overflow-y-auto">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Medicine Name</label>
              <input required className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">SKU (optional)</label>
              <input className={inputClass} value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} placeholder="GHM-025" />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Salt / Generic Name</label>
              <input required className={inputClass} value={form.generic_name} onChange={(e) => setForm({ ...form, generic_name: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Manufacturer</label>
              <input required className={inputClass} value={form.manufacturer} onChange={(e) => setForm({ ...form, manufacturer: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Category</label>
              <select className={inputClass} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {MEDICINE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Pack Size</label>
              <input className={inputClass} value={form.pack_size} onChange={(e) => setForm({ ...form, pack_size: e.target.value })} placeholder="Strip of 10 Tablets" />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">MRP (₹)</label>
              <input type="number" step="0.01" min="0" required className={inputClass} value={form.mrp} onChange={(e) => setForm({ ...form, mrp: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">PTR (₹)</label>
              <input type="number" step="0.01" min="0" className={inputClass} value={form.ptr} onChange={(e) => setForm({ ...form, ptr: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">PTC (₹)</label>
              <input type="number" step="0.01" min="0" className={inputClass} value={form.ptc} onChange={(e) => setForm({ ...form, ptc: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Stock Qty</label>
              <input type="number" min="0" required className={inputClass} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                Custom Low-Stock Threshold (optional)
              </label>
              <input
                type="number"
                min="0"
                placeholder={`Default: ${globalThreshold}`}
                className={inputClass}
                value={form.low_stock_threshold_override}
                onChange={(e) => setForm({ ...form, low_stock_threshold_override: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                Medicine Image (optional)
              </label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-slate-600 file:mr-2 file:rounded-lg file:border-0 file:bg-[#E8F5EF] file:px-3 file:py-2 file:font-semibold file:text-[#066347]"
              />
              {editing?.image_path ? (
                <label className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                  <input type="checkbox" checked={removeImage} onChange={(e) => setRemoveImage(e.target.checked)} />
                  Remove current image
                </label>
              ) : null}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Notes / Description</label>
            <textarea rows={2} className={inputClass} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>

          <div className="flex flex-wrap gap-5 pt-2">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-[#0B2545] cursor-pointer">
              <input type="checkbox" className="h-4 w-4 accent-[#087F5B]" checked={form.is_public} onChange={(e) => setForm({ ...form, is_public: e.target.checked })} />
              Visible on Public Website
            </label>
            <label className="inline-flex items-center gap-2 text-sm font-medium text-[#0B2545] cursor-pointer">
              <input type="checkbox" className="h-4 w-4 accent-[#D4A94D]" checked={form.is_featured} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} />
              Featured on Homepage
            </label>
            <label className="inline-flex items-center gap-2 text-sm font-medium text-[#0B2545] cursor-pointer">
              <input type="checkbox" className="h-4 w-4 accent-[#0B2545]" checked={form.is_prescription_required} onChange={(e) => setForm({ ...form, is_prescription_required: e.target.checked })} />
              Prescription Only (Rx)
            </label>
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-[#087F5B] px-5 py-2 text-sm font-bold text-white hover:bg-[#066347] disabled:opacity-50 cursor-pointer"
            >
              {busy ? "Saving..." : editing ? "Save Changes" : "Add Medicine"}
            </button>
          </div>
        </form>
      </dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.name || ""}"?`}
        description="This permanently removes the medicine from both the Admin inventory and the public Medicine Stock directory."
        confirmLabel="Delete Medicine"
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
