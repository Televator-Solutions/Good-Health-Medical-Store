"use client";

import React, { useState } from "react";
import { Download, ExternalLink, FileText, QrCode, RefreshCw } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

interface QrCodeClientProps {
  storeName: string;
  logoPath: string | null;
  productionDomain: string;
  operatingHours: string;
}

export function QrCodeClient({
  storeName,
  logoPath,
  productionDomain,
  operatingHours,
}: QrCodeClientProps) {
  const [domain, setDomain] = useState(productionDomain);
  const [nonce, setNonce] = useState(1);

  const cleanDomain = domain.trim().replace(/\/+$/, "");
  const targetUrl = `${cleanDomain}/medicines`;
  const encodedDomain = encodeURIComponent(cleanDomain);
  const previewSrc = `/api/admin/qr?format=preview&domain=${encodedDomain}&v=${nonce}`;
  const pngHref = `/api/admin/qr?format=png&domain=${encodedDomain}`;
  const pdfHref = `/api/admin/qr?format=pdf&domain=${encodedDomain}`;

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0B2545] sm:text-3xl">
          QR Code Generator
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Generate a scannable counter QR code pointing directly to your public Medicine Stock page.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12 items-start">
        {/* Controls */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 card-elevated space-y-5">
          <div className="flex items-center gap-2 text-[#0B2545]">
            <QrCode className="h-5 w-5 text-[#087F5B]" aria-hidden="true" />
            <h2 className="text-base font-bold">QR Configuration</h2>
          </div>

          <div>
            <label htmlFor="qr-domain" className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Production Domain
            </label>
            <input
              id="qr-domain"
              type="url"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              placeholder="https://your-pharmacy-domain.com"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#0B2545] focus:border-[#087F5B] focus:outline-none"
            />
            <p className="mt-1.5 text-xs text-slate-500">
              Update permanently inside <strong>Store Profile → Production Domain</strong>.
            </p>
          </div>

          <div className="rounded-xl bg-[#F5F7F8] p-3.5 border border-slate-200/80">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Encoded Target URL
            </span>
            <a
              href={targetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex items-center gap-1.5 break-all font-mono text-xs font-semibold text-[#087F5B] hover:underline"
            >
              {targetUrl}
              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </a>
          </div>

          <button
            type="button"
            onClick={() => setNonce((n) => n + 1)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#0B2545] hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className="h-4 w-4 text-[#087F5B]" aria-hidden="true" />
            Regenerate Preview
          </button>

          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <a
              href={pngHref}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#087F5B] px-5 py-3 text-sm font-bold text-white hover:bg-[#066347] transition"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download QR Code (PNG)
            </a>
            <a
              href={pdfHref}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B2545] px-5 py-3 text-sm font-bold text-white hover:bg-[#16365E] transition"
            >
              <FileText className="h-4 w-4 text-[#D4A94D]" aria-hidden="true" />
              Download Printable Poster (PDF)
            </a>
          </div>
        </div>

        {/* Printable Standee Preview */}
        <div className="lg:col-span-7 flex justify-center">
          <div className="w-full max-w-md overflow-hidden rounded-3xl border-[3px] border-[#087F5B] bg-white shadow-xl">
            <div className="bg-[#0B2545] px-6 py-6 text-center border-b-4 border-[#D4A94D]">
              <div className="flex justify-center">
                <BrandLogo
                  storeName={storeName}
                  logoPath={logoPath}
                  dark
                  size="lg"
                />
              </div>
              <p className="mt-2 text-xs font-medium text-[#C4E5D5]">
                {operatingHours}
              </p>
            </div>
            <div className="p-7 text-center">
              <h3 className="text-xl font-extrabold text-[#087F5B]">
                Scan to Check Medicine Stock
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                Search by medicine name, generic salt, or manufacturer
              </p>
              <div className="mx-auto mt-5 w-fit rounded-2xl border border-[#087F5B]/30 bg-[#E8F5EF]/60 p-4">
                <img
                  key={previewSrc}
                  src={previewSrc}
                  alt={`QR Code linking to ${targetUrl}`}
                  className="h-56 w-56 rounded-lg bg-white p-1"
                />
              </div>
              <p className="mt-4 font-mono text-[11px] font-semibold text-[#0B2545] break-all">
                {targetUrl}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
