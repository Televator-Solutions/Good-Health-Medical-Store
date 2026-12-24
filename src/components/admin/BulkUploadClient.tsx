"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  XCircle,
} from "lucide-react";
import { useAdmin } from "./AdminShell";
import { formatCurrency } from "@/lib/validation";

interface PreviewRow {
  rowNumber: number;
  status: "valid" | "duplicate" | "invalid";
  errors: string[];
  existingId?: number;
  data: {
    sku: string | null;
    name: string;
    generic_name: string;
    manufacturer: string;
    category: string;
    pack_size: string | null;
    mrp: number;
    ptr: number | null;
    ptc: number | null;
    quantity: number;
    is_prescription_required: boolean;
    is_featured: boolean;
    is_public: boolean;
    description: string | null;
  };
}

interface PreviewResponse {
  filename: string;
  summary: { total: number; valid: number; duplicates: number; invalid: number };
  rows: PreviewRow[];
}

interface CommitResult {
  inserted: number;
  updated: number;
  skipped: number;
  failed: number;
  errors: { rowNumber: number; message: string }[];
}

export function BulkUploadClient() {
  const { apiFetch } = useAdmin();
  const router = useRouter();
  const [preview, setPreview] = useState<PreviewResponse | null>(null);
  const [overwriteDuplicates, setOverwriteDuplicates] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CommitResult | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setResult(null);
    setPreview(null);
    setOverwriteDuplicates(false);
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await apiFetch("/api/admin/bulk-upload/preview", {
        method: "POST",
        body: fd,
      });
      const json = (await res.json()) as PreviewResponse & { error?: string };
      if (!res.ok) {
        setError(json.error || "File validation failed.");
        return;
      }
      setPreview(json);
    } catch {
      setError("Network error while reading file.");
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  };

  const handleCommit = async () => {
    if (!preview) return;
    const importable = preview.rows.filter(
      (r) => r.status === "valid" || (r.status === "duplicate" && overwriteDuplicates)
    );
    if (importable.length === 0) {
      setError("No eligible rows to import. Enable duplicate overwrite or upload valid rows.");
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch("/api/admin/bulk-upload/commit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          overwriteDuplicates,
          rows: importable.map((r) => ({
            rowNumber: r.rowNumber,
            existingId: r.existingId,
            data: r.data,
          })),
        }),
      });
      const json = (await res.json()) as CommitResult & { error?: string };
      if (!res.ok) {
        setError(json.error || "Import failed.");
        return;
      }
      setResult(json);
      setPreview(null);
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0B2545] sm:text-3xl">
            Bulk Inventory Upload
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Import or preview Excel (<code>.xlsx</code>) and <code>.csv</code> medicine spreadsheets with column validation and duplicate checks.
          </p>
        </div>
        <a
          href="/api/admin/bulk-upload/template"
          className="inline-flex items-center gap-2 rounded-xl border border-[#087F5B]/40 bg-[#E8F5EF] px-4 py-2.5 text-sm font-bold text-[#066347] hover:bg-[#087F5B] hover:text-white transition"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Download Sample Excel Template
        </a>
      </div>

      {/* Upload Box */}
      <div className="rounded-2xl border-2 border-dashed border-[#087F5B]/35 bg-white p-8 text-center card-elevated">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8F5EF] text-[#087F5B]">
          <FileSpreadsheet className="h-7 w-7" aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-lg font-bold text-[#0B2545]">
          Upload Medicine Inventory File
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Required columns: <code>name</code>, <code>generic_name</code>, <code>manufacturer</code>, <code>mrp</code>, <code>quantity</code> (max 1,000 rows, 5 MB).
        </p>
        <label className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#087F5B] px-6 py-3 text-sm font-bold text-white hover:bg-[#066347] transition">
          <Upload className="h-4 w-4" aria-hidden="true" />
          {busy ? "Validating..." : "Select .xlsx or .csv File"}
          <input
            type="file"
            accept=".xlsx,.csv"
            disabled={busy}
            onChange={handleFileChange}
            className="sr-only"
          />
        </label>
      </div>

      {error ? (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
          {error}
        </div>
      ) : null}

      {result ? (
        <div className="rounded-2xl border border-[#C4E5D5] bg-[#E8F5EF] p-6 space-y-3">
          <div className="flex items-center gap-2 text-[#066347] font-bold text-lg">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            Import Completed
          </div>
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="rounded-xl bg-white p-3 text-center border border-[#C4E5D5]">
              <p className="text-2xl font-extrabold text-[#087F5B]">{result.inserted}</p>
              <p className="text-xs font-semibold text-slate-600">Inserted</p>
            </div>
            <div className="rounded-xl bg-white p-3 text-center border border-[#C4E5D5]">
              <p className="text-2xl font-extrabold text-[#0B2545]">{result.updated}</p>
              <p className="text-xs font-semibold text-slate-600">Updated</p>
            </div>
            <div className="rounded-xl bg-white p-3 text-center border border-amber-200">
              <p className="text-2xl font-extrabold text-amber-700">{result.skipped}</p>
              <p className="text-xs font-semibold text-slate-600">Skipped</p>
            </div>
            <div className="rounded-xl bg-white p-3 text-center border border-rose-200">
              <p className="text-2xl font-extrabold text-rose-600">{result.failed}</p>
              <p className="text-xs font-semibold text-slate-600">Failed</p>
            </div>
          </div>
          {result.errors.length > 0 ? (
            <ul className="text-xs text-rose-700 list-disc pl-5">
              {result.errors.map((err, i) => (
                <li key={i}>Row {err.rowNumber}: {err.message}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      {/* Validation Preview */}
      {preview ? (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="rounded-2xl bg-white border border-slate-200 p-4 text-center card-elevated">
              <p className="text-2xl font-extrabold text-[#0B2545]">{preview.summary.total}</p>
              <p className="text-xs font-bold uppercase text-slate-500">Total Rows</p>
            </div>
            <div className="rounded-2xl bg-[#E8F5EF] border border-[#C4E5D5] p-4 text-center">
              <p className="text-2xl font-extrabold text-[#066347]">{preview.summary.valid}</p>
              <p className="text-xs font-bold uppercase text-[#066347]">Valid New</p>
            </div>
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-center">
              <p className="text-2xl font-extrabold text-amber-800">{preview.summary.duplicates}</p>
              <p className="text-xs font-bold uppercase text-amber-700">Duplicates</p>
            </div>
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-center">
              <p className="text-2xl font-extrabold text-rose-700">{preview.summary.invalid}</p>
              <p className="text-xs font-bold uppercase text-rose-700">Invalid</p>
            </div>
          </div>

          {preview.summary.duplicates > 0 ? (
            <label className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 cursor-pointer">
              <input
                type="checkbox"
                checked={overwriteDuplicates}
                onChange={(e) => setOverwriteDuplicates(e.target.checked)}
                className="mt-1 h-4 w-4 accent-amber-700"
              />
              <span>
                <strong>Confirm overwriting {preview.summary.duplicates} existing duplicate medicine(s).</strong>
                <br />
                <span className="text-xs">
                  When unchecked, duplicate records are safely skipped and will not be overwritten.
                </span>
              </span>
            </label>
          ) : null}

          <div className="responsive-table-wrap rounded-2xl border border-slate-200 bg-white card-elevated max-h-[420px]">
            <table>
              <thead className="bg-[#0B2545] text-white text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3 text-left">Row</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-left">Name / Generic</th>
                  <th className="px-4 py-3 text-left">Manufacturer</th>
                  <th className="px-4 py-3 text-right">MRP</th>
                  <th className="px-4 py-3 text-right">Qty</th>
                  <th className="px-4 py-3 text-left">Validation Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {preview.rows.map((r) => (
                  <tr
                    key={r.rowNumber}
                    className={
                      r.status === "invalid"
                        ? "bg-rose-50/60"
                        : r.status === "duplicate"
                        ? "bg-amber-50/60"
                        : ""
                    }
                  >
                    <td className="px-4 py-3 font-mono font-bold">#{r.rowNumber}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {r.status === "valid" ? (
                        <span className="inline-flex items-center gap-1 font-bold text-[#066347]">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Valid
                        </span>
                      ) : r.status === "duplicate" ? (
                        <span className="inline-flex items-center gap-1 font-bold text-amber-800">
                          <AlertTriangle className="h-3.5 w-3.5" /> Duplicate
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-bold text-rose-700">
                          <XCircle className="h-3.5 w-3.5" /> Invalid
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-[#0B2545]">{r.data.name || "—"}</div>
                      <div className="text-slate-500">{r.data.generic_name || "—"}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{r.data.manufacturer || "—"}</td>
                    <td className="px-4 py-3 text-right font-semibold">{formatCurrency(r.data.mrp)}</td>
                    <td className="px-4 py-3 text-right font-semibold">{r.data.quantity}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {r.errors.length > 0
                        ? r.errors.join(" ")
                        : r.status === "duplicate"
                        ? overwriteDuplicates
                          ? "Will update existing record"
                          : "Matches existing record (will skip)"
                        : "Ready to import"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              onClick={() => setPreview(null)}
              className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 cursor-pointer"
            >
              Cancel Preview
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleCommit}
              className="rounded-xl bg-[#087F5B] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#066347] disabled:opacity-50 cursor-pointer"
            >
              {busy
                ? "Importing..."
                : `Import ${
                    preview.summary.valid +
                    (overwriteDuplicates ? preview.summary.duplicates : 0)
                  } Record(s)`}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
