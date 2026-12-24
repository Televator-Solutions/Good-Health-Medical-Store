"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, MessageCircle, Phone, X } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { sanitizePhoneForLink, sanitizeWhatsApp } from "@/lib/validation";

interface SiteHeaderProps {
  storeName: string;
  logoPath: string | null;
  phone: string;
  whatsappNumber: string;
  operatingHours: string;
}

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Store" },
  { href: "/pharmacist", label: "Pharmacist" },
  { href: "/medicines", label: "Medicine Stock" },
];

export function SiteHeader({
  storeName,
  logoPath,
  phone,
  whatsappNumber,
  operatingHours,
}: SiteHeaderProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const telHref = `tel:${sanitizePhoneForLink(phone)}`;
  const waHref = `https://wa.me/${sanitizeWhatsApp(whatsappNumber)}?text=${encodeURIComponent(
    `Hello ${storeName}, I would like to confirm medicine availability.`
  )}`;

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      {/* Subtle Top Verification Strip */}
      <div className="bg-[#0B2545] text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-xs sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <span className="inline-block h-2 w-2 rounded-full bg-[#12B886]" aria-hidden="true" />
            <span className="font-medium text-slate-100">{operatingHours}</span>
          </div>
          <a
            href={telHref}
            className="inline-flex items-center gap-1.5 font-semibold text-[#E8F5EF] hover:text-white transition"
          >
            <Phone className="h-3.5 w-3.5 text-[#D4A94D]" aria-hidden="true" />
            <span>{phone}</span>
          </a>
        </div>
      </div>

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <Link href="/" className="shrink-0 focus-visible:rounded-lg">
          <BrandLogo storeName={storeName} logoPath={logoPath} subtitle="Licensed Pharmacy" />
        </Link>

        {/* Desktop Navigation */}
        <nav aria-label="Primary" className="hidden lg:flex items-center gap-1">
          {NAV_LINKS.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`relative rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                  active
                    ? "bg-[#E8F5EF] text-[#066347] after:absolute after:bottom-0 after:left-3 after:right-3 after:h-0.5 after:rounded-full after:bg-[#087F5B]"
                    : "text-[#0B2545]/80 hover:bg-[#F5F7F8] hover:text-[#0B2545]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          <a
            href={telHref}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-[#F5F7F8] px-3.5 py-2 text-sm font-semibold text-[#0B2545] transition hover:border-[#087F5B]/40 hover:bg-[#E8F5EF]"
          >
            <Phone className="h-4 w-4 text-[#087F5B]" aria-hidden="true" />
            <span className="hidden xl:inline">{phone}</span>
            <span className="xl:hidden">Call</span>
          </a>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-[#087F5B] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#066347]"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            WhatsApp
          </a>
        </div>

        {/* Mobile Menu Trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-site-menu"
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-[#0B2545] hover:bg-[#F5F7F8] lg:hidden cursor-pointer"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen ? (
        <div
          id="mobile-site-menu"
          className="border-t border-slate-200 bg-white px-4 pb-5 pt-3 shadow-lg lg:hidden"
        >
          <nav aria-label="Mobile Primary" className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center justify-between rounded-xl px-4 py-3 text-base font-semibold transition ${
                    active
                      ? "bg-[#E8F5EF] text-[#066347] border-l-4 border-[#087F5B]"
                      : "text-[#0B2545] hover:bg-[#F5F7F8]"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <a
              href={telHref}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-[#0B2545]"
            >
              <Phone className="h-4 w-4 text-[#087F5B]" aria-hidden="true" />
              Call Store
            </a>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#087F5B] px-4 py-3 text-sm font-semibold text-white"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              WhatsApp
            </a>
          </div>
        </div>
      ) : null}
    </header>
  );
}
