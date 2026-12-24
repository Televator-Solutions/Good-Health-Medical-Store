import React from "react";
import Link from "next/link";
import { Clock, Mail, MapPin, MessageCircle, Phone, ShieldCheck } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import {
  safeHttpUrl,
  sanitizePhoneForLink,
  sanitizeWhatsApp,
} from "@/lib/validation";
import type { Licence, StoreSettings } from "@/lib/types";

interface SiteFooterProps {
  settings: StoreSettings;
  licences: Licence[];
}

export function SiteFooter({ settings, licences }: SiteFooterProps) {
  const year = new Date().getFullYear();
  const telHref = `tel:${sanitizePhoneForLink(settings.phone)}`;
  const waHref = `https://wa.me/${sanitizeWhatsApp(settings.whatsapp_number)}`;
  const fb = safeHttpUrl(settings.facebook_url);
  const ig = safeHttpUrl(settings.instagram_url);
  const tw = safeHttpUrl(settings.twitter_url);

  return (
    <footer className="bg-[#0B2545] text-slate-200 border-t-4 border-[#087F5B]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div className="lg:col-span-1">
            <Link href="/" className="inline-block">
              <BrandLogo
                storeName={settings.store_name}
                logoPath={settings.logo_path}
                dark
                subtitle="Trusted 24/7 Pharmacy"
              />
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-slate-300">
              {settings.about_intro.slice(0, 175)}
              {settings.about_intro.length > 175 ? "…" : ""}
            </p>
            {(fb || ig || tw) && (
              <div className="mt-5 flex items-center gap-3">
                {fb ? (
                  <a
                    href={fb}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#087F5B] transition"
                  >
                    Facebook
                  </a>
                ) : null}
                {ig ? (
                  <a
                    href={ig}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#087F5B] transition"
                  >
                    Instagram
                  </a>
                ) : null}
                {tw ? (
                  <a
                    href={tw}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#087F5B] transition"
                  >
                    X / Twitter
                  </a>
                ) : null}
              </div>
            )}
          </div>

          {/* Quick Navigation */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#D4A94D]">
              Quick Links
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/" className="text-slate-300 hover:text-white transition">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/about" className="text-slate-300 hover:text-white transition">
                  About Store &amp; Licences
                </Link>
              </li>
              <li>
                <Link href="/pharmacist" className="text-slate-300 hover:text-white transition">
                  Registered Pharmacist
                </Link>
              </li>
              <li>
                <Link href="/medicines" className="text-slate-300 hover:text-white transition">
                  Medicine Stock
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Column */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#D4A94D]">
              Contact &amp; Location
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#12B886]" aria-hidden="true" />
                <span>
                  {settings.address_line1}
                  {settings.address_line2 ? `, ${settings.address_line2}` : ""},{" "}
                  {settings.city}, {settings.state} – {settings.postal_code}
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#12B886]" aria-hidden="true" />
                <a href={telHref} className="hover:text-white transition">
                  {settings.phone}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#12B886]" aria-hidden="true" />
                <a href={`mailto:${settings.email}`} className="hover:text-white transition break-all">
                  {settings.email}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#12B886]" aria-hidden="true" />
                <span>{settings.operating_hours}</span>
              </li>
            </ul>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#087F5B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#066347] transition"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Message on WhatsApp
            </a>
          </div>

          {/* Licence Info */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#D4A94D]">
              Drug Licences
            </h3>
            <div className="mt-4 space-y-2.5">
              {licences.map((lic) => (
                <div
                  key={lic.id}
                  className="rounded-xl bg-white/5 px-3.5 py-2.5 border border-white/10"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#E8F5EF]">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#D4A94D]" aria-hidden="true" />
                      {lic.form_type}
                    </span>
                    <span className="rounded bg-[#087F5B]/40 px-1.5 py-0.5 text-[10px] font-semibold text-[#E8F5EF]">
                      {lic.status}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-xs text-slate-200">{lic.licence_number}</p>
                </div>
              ))}
              <Link
                href="/about#licences"
                className="inline-block pt-1 text-xs font-semibold text-[#E8F5EF] underline-offset-4 hover:underline"
              >
                View licence documents →
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>
            © {year} {settings.store_name}. All rights reserved.
          </p>
          <p className="text-center sm:text-right">
            Stock information is indicative only. Prescription medicines are dispensed strictly against a valid prescription.
          </p>
        </div>
      </div>
    </footer>
  );
}
