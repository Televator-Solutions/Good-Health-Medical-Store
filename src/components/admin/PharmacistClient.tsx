"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Save, Upload } from "lucide-react";
import { useAdmin } from "./AdminShell";
import { DocumentViewer } from "@/components/DocumentViewer";
import { safeImageSrc } from "@/lib/validation";
import type { Pharmacist } from "@/lib/types";

export function PharmacistClient({ initial }: { initial: Pharmacist | null }) {
  const { apiFetch } = useAdmin();
  const router = useRouter();
  const [form, setForm] = useState({
    full_name: initial?.full_name || "",
    qualification: initial?.qualification || "D.Pharm",
    registration_number: initial?.registration_number || "",
    registration_body: initial?.registration_body || "Uttar Pradesh Pharmacy Council (UPPC)",
    registration_date: initial?.registration_date || "2020-01-01",
    registration_valid_upto: initial?.registration_valid_upto || "",
    appointment_details: initial?.appointment_details || "",
    experience_years: initial?.experience_years ?? 0,
    bio: initial?.bio || "",
  });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [certFile, setCertFile] = useState<File | null>(null);
  const [removeCert, setRemoveCert] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(
    safeImageSrc(initial?.photo_path) || "/images/pharmacist-portrait.jpg"
  );
  const [certPath, setCertPath] = useState<string | null>(initial?.certificate_path ?? null);
  const [certName, setCertName] = useState<string | null>(initial?.certificate_original_name ?? null);
  const [certMime, setCertMime] = useState<string | null>(initial?.certificate_mime ?? null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
      if (photoFile) fd.append("photo", photoFile);
      if (certFile) fd.append("certificate", certFile);
      if (removeCert) fd.append("remove_certificate", "1");

      const res = await apiFetch("/api/admin/pharmacist", { method: "PUT", body: fd });
      const json = (await res.json()) as { pharmacist?: Pharmacist; error?: string };
      if (!res.ok) {
        setMsg({ type: "err", text: json.error || "Failed to save pharmacist profile." });
        return;
      }
      if (json.pharmacist) {
        setPhotoPreview(safeImageSrc(json.pharmacist.photo_path) || "/images/pharmacist-portrait.jpg");
        setCertPath(json.pharmacist.certificate_path);
        setCertName(json.pharmacist.certificate_original_name);
        setCertMime(json.pharmacist.certificate_mime);
      }
      setPhotoFile(null);
      setCertFile(null);
      setRemoveCert(false);
      setMsg({ type: "ok", text: "Pharmacist profile saved and live on website." });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B2545] focus:border-[#087F5B] focus:outline-none focus:ring-2 focus:ring-[#087F5B]/20";
  const labelClass = "block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5";

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0B2545] sm:text-3xl">
          Pharmacist Management
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Update the registered pharmacist profile, photograph, UPPC details, and certificate PDF.
        </p>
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

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 card-elevated">
          <h2 className="text-base font-bold text-[#0B2545] mb-4">Photograph &amp; Identity</h2>
          <div className="flex flex-col sm:flex-row gap-6 items-start">
            <div className="w-32 shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-[#E8F5EF]/50">
              {photoPreview ? (
                <img
                  src={photoPreview}
                  alt="Pharmacist preview"
                  className="aspect-[3/4] w-full object-cover object-top"
                />
              ) : null}
            </div>
            <div className="flex-1 space-y-4 w-full">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#087F5B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#066347]">
                <Upload className="h-4 w-4" aria-hidden="true" />
                {photoFile ? photoFile.name : "Upload New Photo (JPG/PNG/WEBP)"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0] || null;
                    setPhotoFile(f);
                    if (f) setPhotoPreview(URL.createObjectURL(f));
                  }}
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="ph-name" className={labelClass}>Full Name</label>
                  <input id="ph-name" required className={inputClass} value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
                </div>
                <div>
                  <label htmlFor="ph-qual" className={labelClass}>Qualification</label>
                  <input id="ph-qual" required className={inputClass} value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 card-elevated space-y-4">
          <h2 className="text-base font-bold text-[#0B2545] border-b border-slate-100 pb-3">
            UPPC Registration &amp; Appointment
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ph-reg" className={labelClass}>UPPC Registration Number</label>
              <input id="ph-reg" required className={inputClass} value={form.registration_number} onChange={(e) => setForm({ ...form, registration_number: e.target.value })} />
            </div>
            <div>
              <label htmlFor="ph-body" className={labelClass}>Registering Body</label>
              <input id="ph-body" required className={inputClass} value={form.registration_body} onChange={(e) => setForm({ ...form, registration_body: e.target.value })} />
            </div>
            <div>
              <label htmlFor="ph-date" className={labelClass}>Registration Date</label>
              <input id="ph-date" type="date" required className={inputClass} value={form.registration_date} onChange={(e) => setForm({ ...form, registration_date: e.target.value })} />
            </div>
            <div>
              <label htmlFor="ph-valid" className={labelClass}>Valid Upto (optional)</label>
              <input id="ph-valid" type="date" className={inputClass} value={form.registration_valid_upto} onChange={(e) => setForm({ ...form, registration_valid_upto: e.target.value })} />
            </div>
            <div>
              <label htmlFor="ph-exp" className={labelClass}>Experience (Years)</label>
              <input id="ph-exp" type="number" min={0} max={80} className={inputClass} value={form.experience_years} onChange={(e) => setForm({ ...form, experience_years: Number(e.target.value) })} />
            </div>
          </div>

          <div>
            <label htmlFor="ph-appt" className={labelClass}>Appointment Details</label>
            <textarea id="ph-appt" rows={2} required className={inputClass} value={form.appointment_details} onChange={(e) => setForm({ ...form, appointment_details: e.target.value })} />
          </div>

          <div>
            <label htmlFor="ph-bio" className={labelClass}>Professional Profile Description</label>
            <textarea id="ph-bio" rows={4} required className={inputClass} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 card-elevated space-y-4">
          <h2 className="text-base font-bold text-[#0B2545]">Registration Certificate</h2>
          {certPath ? (
            <DocumentViewer
              title={`UPPC Certificate — ${form.full_name}`}
              subtitle={form.registration_number}
              documentUrl={certPath}
              originalName={certName}
              mime={certMime}
              viewLabel="Preview Certificate"
              downloadLabel="Download PDF"
            />
          ) : (
            <p className="text-xs text-slate-500">No certificate uploaded yet.</p>
          )}
          <input
            type="file"
            accept=".pdf,image/jpeg,image/png,image/webp"
            onChange={(e) => setCertFile(e.target.files?.[0] || null)}
            className="w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-[#E8F5EF] file:px-3 file:py-2 file:font-semibold file:text-[#066347]"
          />
          {certPath ? (
            <label className="flex items-center gap-2 text-xs text-slate-600">
              <input
                type="checkbox"
                checked={removeCert}
                onChange={(e) => setRemoveCert(e.target.checked)}
              />
              Remove existing certificate on save
            </label>
          ) : null}
        </div>

        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-xl bg-[#087F5B] px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#066347] disabled:opacity-50 cursor-pointer"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          {busy ? "Saving..." : "Save Pharmacist Profile"}
        </button>
      </form>
    </div>
  );
}
