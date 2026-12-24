"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Database,
  Lock,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import { useAdmin } from "./AdminShell";
import { BrandLogo } from "@/components/BrandLogo";
import type { StoreSettings } from "@/lib/types";

export function StoreSettingsClient({ initial }: { initial: StoreSettings }) {
  const { apiFetch } = useAdmin();
  const router = useRouter();
  const [form, setForm] = useState({
    store_name: initial.store_name,
    tagline: initial.tagline,
    about_intro: initial.about_intro,
    about_history: initial.about_history,
    proprietor_name: initial.proprietor_name,
    proprietor_qualification: initial.proprietor_qualification,
    proprietor_bio: initial.proprietor_bio,
    address_line1: initial.address_line1,
    address_line2: initial.address_line2 || "",
    city: initial.city,
    state: initial.state,
    postal_code: initial.postal_code,
    phone: initial.phone,
    whatsapp_number: initial.whatsapp_number,
    email: initial.email,
    operating_hours: initial.operating_hours,
    opening_note: initial.opening_note || "",
    google_maps_embed_url: initial.google_maps_embed_url || "",
    google_maps_link: initial.google_maps_link || "",
    facebook_url: initial.facebook_url || "",
    instagram_url: initial.instagram_url || "",
    twitter_url: initial.twitter_url || "",
    show_ptr_public: initial.show_ptr_public === 1,
    show_ptc_public: initial.show_ptc_public === 1,
    low_stock_threshold: initial.low_stock_threshold,
    production_domain: initial.production_domain,
  });
  const [logoPath, setLogoPath] = useState<string | null>(initial.logo_path);
  const [busy, setBusy] = useState(false);
  const [logoBusy, setLogoBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [pwForm, setPwForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [pwMsg, setPwMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [pwBusy, setPwBusy] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await apiFetch("/api/admin/store", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setMsg({ type: "err", text: json.error || "Failed to update store profile." });
        return;
      }
      setMsg({ type: "ok", text: "Store profile saved and live on public website." });
      router.refresh();
    } catch {
      setMsg({ type: "err", text: "Network error while saving settings." });
    } finally {
      setBusy(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoBusy(true);
    setMsg(null);
    try {
      const fd = new FormData();
      fd.append("logo", file);
      const res = await apiFetch("/api/admin/store/logo", { method: "POST", body: fd });
      const json = (await res.json()) as { logo_path?: string; error?: string };
      if (!res.ok) {
        setMsg({ type: "err", text: json.error || "Logo upload failed." });
        return;
      }
      setLogoPath(json.logo_path ?? null);
      setMsg({ type: "ok", text: "Pharmacy logo updated successfully." });
      router.refresh();
    } finally {
      setLogoBusy(false);
      e.target.value = "";
    }
  };

  const handleLogoRemove = async () => {
    setLogoBusy(true);
    try {
      const res = await apiFetch("/api/admin/store/logo", { method: "DELETE" });
      if (res.ok) {
        setLogoPath(null);
        setMsg({ type: "ok", text: "Logo reset to default medical cross icon." });
        router.refresh();
      }
    } finally {
      setLogoBusy(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwMsg({ type: "err", text: "New passwords do not match." });
      return;
    }
    setPwBusy(true);
    try {
      const res = await apiFetch("/api/admin/users/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: pwForm.currentPassword,
          newPassword: pwForm.newPassword,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setPwMsg({ type: "err", text: json.error || "Password update failed." });
        return;
      }
      setPwMsg({ type: "ok", text: "Admin password updated successfully." });
      setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } finally {
      setPwBusy(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B2545] focus:border-[#087F5B] focus:outline-none focus:ring-2 focus:ring-[#087F5B]/20";
  const labelClass = "block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5";

  return (
    <div className="space-y-8 max-w-5xl">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0B2545] sm:text-3xl">
          Store Profile Management
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Updates here reflect immediately across the public homepage, About page, footer, SEO metadata, and QR code.
        </p>
      </div>

      {msg ? (
        <div
          role={msg.type === "err" ? "alert" : "status"}
          className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium ${
            msg.type === "ok"
              ? "border-[#C4E5D5] bg-[#E8F5EF] text-[#066347]"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{msg.text}</span>
        </div>
      ) : null}

      {/* Logo Upload Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 card-elevated">
        <h2 className="text-base font-bold text-[#0B2545]">Pharmacy Logo</h2>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <BrandLogo storeName={form.store_name} logoPath={logoPath} size="lg" />
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#087F5B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#066347] transition">
              <Upload className="h-4 w-4" aria-hidden="true" />
              {logoBusy ? "Uploading..." : "Upload Logo"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleLogoUpload}
                className="sr-only"
                disabled={logoBusy}
              />
            </label>
            {logoPath ? (
              <button
                type="button"
                disabled={logoBusy}
                onClick={handleLogoRemove}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Reset to Default
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Main Profile Form */}
      <form onSubmit={handleSave} className="space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 card-elevated space-y-5">
          <h2 className="text-base font-bold text-[#0B2545] border-b border-slate-100 pb-3">
            Identity &amp; Story
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="s-name" className={labelClass}>Store Name</label>
              <input id="s-name" required className={inputClass} value={form.store_name} onChange={(e) => setForm({ ...form, store_name: e.target.value })} />
            </div>
            <div>
              <label htmlFor="s-tag" className={labelClass}>Tagline</label>
              <input id="s-tag" required className={inputClass} value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
            </div>
          </div>
          <div>
            <label htmlFor="s-intro" className={labelClass}>Short Introduction</label>
            <textarea id="s-intro" rows={3} required className={inputClass} value={form.about_intro} onChange={(e) => setForm({ ...form, about_intro: e.target.value })} />
          </div>
          <div>
            <label htmlFor="s-hist" className={labelClass}>Store History (About Page)</label>
            <textarea id="s-hist" rows={4} required className={inputClass} value={form.about_history} onChange={(e) => setForm({ ...form, about_history: e.target.value })} />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 card-elevated space-y-5">
          <h2 className="text-base font-bold text-[#0B2545] border-b border-slate-100 pb-3">
            Proprietor Details
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="p-name" className={labelClass}>Proprietor Name</label>
              <input id="p-name" required className={inputClass} value={form.proprietor_name} onChange={(e) => setForm({ ...form, proprietor_name: e.target.value })} />
            </div>
            <div>
              <label htmlFor="p-qual" className={labelClass}>Role / Title</label>
              <input id="p-qual" className={inputClass} value={form.proprietor_qualification} onChange={(e) => setForm({ ...form, proprietor_qualification: e.target.value })} />
            </div>
          </div>
          <div>
            <label htmlFor="p-bio" className={labelClass}>Proprietor Note</label>
            <textarea id="p-bio" rows={2} className={inputClass} value={form.proprietor_bio} onChange={(e) => setForm({ ...form, proprietor_bio: e.target.value })} />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 card-elevated space-y-5">
          <h2 className="text-base font-bold text-[#0B2545] border-b border-slate-100 pb-3">
            Address, Contact &amp; Maps
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="a-1" className={labelClass}>Address Line 1</label>
              <input id="a-1" required className={inputClass} value={form.address_line1} onChange={(e) => setForm({ ...form, address_line1: e.target.value })} />
            </div>
            <div>
              <label htmlFor="a-2" className={labelClass}>Address Line 2</label>
              <input id="a-2" className={inputClass} value={form.address_line2} onChange={(e) => setForm({ ...form, address_line2: e.target.value })} />
            </div>
            <div>
              <label htmlFor="a-city" className={labelClass}>City</label>
              <input id="a-city" required className={inputClass} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="a-state" className={labelClass}>State</label>
                <input id="a-state" required className={inputClass} value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
              </div>
              <div>
                <label htmlFor="a-pin" className={labelClass}>PIN Code</label>
                <input id="a-pin" required className={inputClass} value={form.postal_code} onChange={(e) => setForm({ ...form, postal_code: e.target.value })} />
              </div>
            </div>
            <div>
              <label htmlFor="c-phone" className={labelClass}>Phone Number</label>
              <input id="c-phone" required className={inputClass} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div>
              <label htmlFor="c-wa" className={labelClass}>WhatsApp Number (with country code)</label>
              <input id="c-wa" required className={inputClass} value={form.whatsapp_number} onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })} />
            </div>
            <div>
              <label htmlFor="c-email" className={labelClass}>Email</label>
              <input id="c-email" type="email" required className={inputClass} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <label htmlFor="c-hours" className={labelClass}>Operating Hours</label>
              <input id="c-hours" required className={inputClass} value={form.operating_hours} onChange={(e) => setForm({ ...form, operating_hours: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="c-note" className={labelClass}>Timings Note</label>
              <input id="c-note" className={inputClass} value={form.opening_note} onChange={(e) => setForm({ ...form, opening_note: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="m-embed" className={labelClass}>Google Maps Embed URL</label>
              <input id="m-embed" type="url" className={inputClass} value={form.google_maps_embed_url} onChange={(e) => setForm({ ...form, google_maps_embed_url: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="m-link" className={labelClass}>Google Maps Directions Link</label>
              <input id="m-link" type="url" className={inputClass} value={form.google_maps_link} onChange={(e) => setForm({ ...form, google_maps_link: e.target.value })} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 card-elevated space-y-5">
          <h2 className="text-base font-bold text-[#0B2545] border-b border-slate-100 pb-3">
            Inventory Display, Thresholds &amp; Domain
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="i-thresh" className={labelClass}>Global Low-Stock Threshold (Qty)</label>
              <input
                id="i-thresh"
                type="number"
                min={1}
                max={10000}
                required
                className={inputClass}
                value={form.low_stock_threshold}
                onChange={(e) => setForm({ ...form, low_stock_threshold: Number(e.target.value) })}
              />
              <p className="mt-1 text-xs text-slate-500">
                Items with qty ≤ threshold (and &gt; 0) are automatically flagged Low Stock.
              </p>
            </div>
            <div>
              <label htmlFor="i-domain" className={labelClass}>Production Domain (QR &amp; SEO)</label>
              <input
                id="i-domain"
                type="url"
                required
                className={inputClass}
                value={form.production_domain}
                onChange={(e) => setForm({ ...form, production_domain: e.target.value })}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 pt-2">
            <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-[#F5F7F8] p-4 cursor-pointer">
              <input
                type="checkbox"
                checked={form.show_ptr_public}
                onChange={(e) => setForm({ ...form, show_ptr_public: e.target.checked })}
                className="mt-1 h-4 w-4 accent-[#087F5B]"
              />
              <span>
                <span className="block text-sm font-bold text-[#0B2545]">Show PTR on Public Page</span>
                <span className="block text-xs text-slate-600">When off, PTR is hidden from public visitors.</span>
              </span>
            </label>

            <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-[#F5F7F8] p-4 cursor-pointer">
              <input
                type="checkbox"
                checked={form.show_ptc_public}
                onChange={(e) => setForm({ ...form, show_ptc_public: e.target.checked })}
                className="mt-1 h-4 w-4 accent-[#087F5B]"
              />
              <span>
                <span className="block text-sm font-bold text-[#0B2545]">Show PTC on Public Page</span>
                <span className="block text-xs text-slate-600">When off, PTC is hidden from public visitors.</span>
              </span>
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-3 pt-2">
            <div>
              <label htmlFor="soc-fb" className={labelClass}>Facebook URL</label>
              <input id="soc-fb" type="url" placeholder="https://..." className={inputClass} value={form.facebook_url} onChange={(e) => setForm({ ...form, facebook_url: e.target.value })} />
            </div>
            <div>
              <label htmlFor="soc-ig" className={labelClass}>Instagram URL</label>
              <input id="soc-ig" type="url" placeholder="https://..." className={inputClass} value={form.instagram_url} onChange={(e) => setForm({ ...form, instagram_url: e.target.value })} />
            </div>
            <div>
              <label htmlFor="soc-tw" className={labelClass}>X / Twitter URL</label>
              <input id="soc-tw" type="url" placeholder="https://..." className={inputClass} value={form.twitter_url} onChange={(e) => setForm({ ...form, twitter_url: e.target.value })} />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-xl bg-[#087F5B] px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#066347] disabled:opacity-50 cursor-pointer"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          {busy ? "Saving..." : "Save Store Settings"}
        </button>
      </form>

      {/* Security & Backup Section */}
      <div id="security" className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 card-elevated">
          <div className="flex items-center gap-2 text-[#0B2545]">
            <Database className="h-5 w-5 text-[#087F5B]" aria-hidden="true" />
            <h2 className="text-base font-bold">Database Backup</h2>
          </div>
          <p className="mt-2 text-sm text-slate-600">
            Download a full JSON snapshot of your store settings, licences, pharmacist profile, medicines, and activity logs from PostgreSQL.
          </p>
          <a
            href="/api/admin/backup"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0B2545] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#16365E] transition"
          >
            <Database className="h-4 w-4 text-[#D4A94D]" aria-hidden="true" />
            Download Backup (.json)
          </a>
        </div>

        <form onSubmit={handlePasswordChange} className="rounded-2xl border border-slate-200 bg-white p-6 card-elevated space-y-4">
          <div className="flex items-center gap-2 text-[#0B2545]">
            <Lock className="h-5 w-5 text-[#087F5B]" aria-hidden="true" />
            <h2 className="text-base font-bold">Change Admin Password</h2>
          </div>
          {pwMsg ? (
            <p className={`text-xs font-semibold ${pwMsg.type === "ok" ? "text-[#087F5B]" : "text-rose-600"}`}>
              {pwMsg.text}
            </p>
          ) : null}
          <input
            type="password"
            required
            placeholder="Current password"
            className={inputClass}
            value={pwForm.currentPassword}
            onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
          />
          <input
            type="password"
            required
            minLength={10}
            placeholder="New password (min 10 chars)"
            className={inputClass}
            value={pwForm.newPassword}
            onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
          />
          <input
            type="password"
            required
            minLength={10}
            placeholder="Confirm new password"
            className={inputClass}
            value={pwForm.confirmPassword}
            onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
          />
          <button
            type="submit"
            disabled={pwBusy}
            className="rounded-xl bg-[#087F5B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#066347] disabled:opacity-50 cursor-pointer"
          >
            {pwBusy ? "Updating..." : "Update Password"}
          </button>
        </form>
      </div>
    </div>
  );
}
