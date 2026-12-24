"use client";

import React, { useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Edit3,
  FileBadge2,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useAdmin } from "./AdminShell";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { DocumentViewer } from "@/components/DocumentViewer";
import { formatDate } from "@/lib/validation";
import type { Licence, LicenceStatus } from "@/lib/types";

const EMPTY_FORM = {
  form_type: "Form 20",
  licence_number: "",
  issuing_authority: "Drugs Licensing Authority, Food Safety & Drug Administration, UP",
  issue_date: "2024-01-01",
  expiry_date: "2029-01-01",
  status: "Active" as LicenceStatus,
  notes: "",
};

export function LicencesClient({ initial }: { initial: Licence[] }) {
  const { apiFetch } = useAdmin();
  const router = useRouter();
  const [licences, setLicences] = useState<Licence[]>(initial);
  const [editing, setEditing] = useState<Licence | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [file, setFile] = useState<File | null>(null);
  const [removeDoc, setRemoveDoc] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Licence | null>(null);

  const modalRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const reload = async () => {
    const res = await fetch("/api/admin/licences", { cache: "no-store" });
    if (res.ok) {
      setLicences((await res.json()) as Licence[]);
    }
    router.refresh();
  };

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFile(null);
    setRemoveDoc(false);
    modalRef.current?.showModal();
  };

  const openEdit = (lic: Licence) => {
    setEditing(lic);
    setForm({
      form_type: lic.form_type,
      licence_number: lic.licence_number,
      issuing_authority: lic.issuing_authority,
      issue_date: lic.issue_date,
      expiry_date: lic.expiry_date,
      status: lic.status,
      notes: lic.notes || "",
    });
    setFile(null);
    setRemoveDoc(false);
    modalRef.current?.showModal();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
      if (file) fd.append("document", file);
      if (removeDoc) fd.append("remove_document", "1");

      const url = editing ? `/api/admin/licences/${editing.id}` : "/api/admin/licences";
      const res = await apiFetch(url, {
        method: editing ? "PUT" : "POST",
        body: fd,
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setMsg({ type: "err", text: json.error || "Failed to save licence." });
        return;
      }
      modalRef.current?.close();
      setMsg({ type: "ok", text: editing ? "Licence updated." : "New licence added." });
      await reload();
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      const res = await apiFetch(`/api/admin/licences/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setMsg({ type: "ok", text: `Deleted ${deleteTarget.form_type}.` });
        await reload();
      } else {
        setMsg({ type: "err", text: "Failed to delete licence." });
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
            Drug Licence Management
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage Form 20, Form 21, issuing details, and upload verified PDF/JPG/PNG copies.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 rounded-xl bg-[#087F5B] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#066347] cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Licence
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

      <div className="grid gap-6 lg:grid-cols-2">
        {licences.map((lic) => (
          <div key={lic.id} className="rounded-2xl border border-slate-200 bg-white p-6 card-elevated flex flex-col">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0B2545] text-[#D4A94D]">
                  <FileBadge2 className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-[#0B2545]">{lic.form_type}</h2>
                  <p className="font-mono text-sm font-semibold text-[#087F5B]">
                    {lic.licence_number}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[#E8F5EF] px-3 py-1 text-xs font-bold text-[#066347]">
                {lic.status}
              </span>
            </div>

            <dl className="mt-4 space-y-2 text-sm text-slate-600">
              <div>
                <dt className="text-xs font-bold uppercase text-slate-400">Issuing Authority</dt>
                <dd className="text-[#0B2545]">{lic.issuing_authority}</dd>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <dt className="text-xs font-bold uppercase text-slate-400">Issue Date</dt>
                  <dd className="font-semibold text-[#0B2545]">{formatDate(lic.issue_date)}</dd>
                </div>
                <div>
                  <dt className="text-xs font-bold uppercase text-slate-400">Expiry Date</dt>
                  <dd className="font-semibold text-[#0B2545]">{formatDate(lic.expiry_date)}</dd>
                </div>
              </div>
            </dl>

            <div className="mt-auto pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              {lic.document_path ? (
                <DocumentViewer
                  title={`${lic.form_type} — ${lic.licence_number}`}
                  subtitle={lic.issuing_authority}
                  documentUrl={lic.document_path}
                  originalName={lic.document_original_name}
                  mime={lic.document_mime}
                  compact
                  viewLabel="Preview"
                  downloadLabel="PDF"
                />
              ) : (
                <span className="text-xs text-slate-400">No document uploaded</span>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(lic)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0B2545] hover:bg-slate-50 cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(lic)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Dialog */}
      <dialog
        ref={modalRef}
        aria-labelledby={titleId}
        className="w-[min(94vw,38rem)] rounded-2xl bg-white p-0 shadow-2xl border border-slate-200"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 id={titleId} className="text-lg font-bold text-[#0B2545]">
            {editing ? `Edit ${editing.form_type}` : "Add Drug Licence"}
          </h2>
          <button
            type="button"
            onClick={() => modalRef.current?.close()}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Form Type</label>
              <select
                className={inputClass}
                value={form.form_type}
                onChange={(e) => setForm({ ...form, form_type: e.target.value })}
              >
                <option value="Form 20">Form 20</option>
                <option value="Form 21">Form 21</option>
                <option value="Form 20B">Form 20B</option>
                <option value="Form 21B">Form 21B</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Status</label>
              <select
                className={inputClass}
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as LicenceStatus })}
              >
                <option value="Active">Active</option>
                <option value="Renewal Pending">Renewal Pending</option>
                <option value="Expired">Expired</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Licence Number</label>
            <input required className={inputClass} value={form.licence_number} onChange={(e) => setForm({ ...form, licence_number: e.target.value })} />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Issuing Authority</label>
            <input required className={inputClass} value={form.issuing_authority} onChange={(e) => setForm({ ...form, issuing_authority: e.target.value })} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Issue Date</label>
              <input type="date" required className={inputClass} value={form.issue_date} onChange={(e) => setForm({ ...form, issue_date: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Expiry / Validity Date</label>
              <input type="date" required className={inputClass} value={form.expiry_date} onChange={(e) => setForm({ ...form, expiry_date: e.target.value })} />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Notes (optional)</label>
            <textarea rows={2} className={inputClass} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Upload Licence Document (PDF / JPG / PNG)
            </label>
            <input
              type="file"
              accept=".pdf,image/jpeg,image/png,image/webp"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-[#E8F5EF] file:px-3 file:py-2 file:font-semibold file:text-[#066347]"
            />
            {editing?.document_path ? (
              <label className="mt-2 flex items-center gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={removeDoc}
                  onChange={(e) => setRemoveDoc(e.target.checked)}
                />
                Remove existing document
              </label>
            ) : null}
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => modalRef.current?.close()}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-[#087F5B] px-5 py-2 text-sm font-bold text-white hover:bg-[#066347] disabled:opacity-50 cursor-pointer"
            >
              {busy ? "Saving..." : "Save Licence"}
            </button>
          </div>
        </form>
      </dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.form_type || "licence"}?`}
        description={`This will permanently remove licence ${deleteTarget?.licence_number || ""} from the website and database.`}
        confirmLabel="Delete Licence"
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
