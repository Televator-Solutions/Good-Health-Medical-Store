"use client";

import React, { useId, useRef, useState } from "react";
import { Download, Eye, ExternalLink, FileText, X } from "lucide-react";

interface DocumentViewerProps {
  title: string;
  subtitle?: string;
  documentUrl: string;
  originalName?: string | null;
  mime?: string | null;
  viewLabel?: string;
  downloadLabel?: string;
  compact?: boolean;
}

export function DocumentViewer({
  title,
  subtitle,
  documentUrl,
  originalName,
  mime,
  viewLabel = "View Document",
  downloadLabel = "Download PDF",
  compact = false,
}: DocumentViewerProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [open, setOpen] = useState(false);

  const isPdf =
    mime === "application/pdf" || documentUrl.toLowerCase().endsWith(".pdf");
  const isLocalApi = documentUrl.startsWith("/api/files/");
  const downloadHref = isLocalApi
    ? `${documentUrl}?download=1${
        originalName ? `&name=${encodeURIComponent(originalName)}` : ""
      }`
    : documentUrl;

  const handleOpen = () => {
    setOpen(true);
    ref.current?.showModal();
  };

  const handleClose = () => {
    ref.current?.close();
    setOpen(false);
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={handleOpen}
          className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[#087F5B] font-semibold text-white transition hover:bg-[#066347] cursor-pointer ${
            compact ? "px-3.5 py-2 text-xs" : "px-4 py-2.5 text-sm"
          }`}
        >
          <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
          {viewLabel}
        </button>
        <a
          href={downloadHref}
          className={`inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white font-semibold text-[#0B2545] transition hover:border-[#087F5B] hover:text-[#087F5B] ${
            compact ? "px-3.5 py-2 text-xs" : "px-4 py-2.5 text-sm"
          }`}
        >
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
          {isPdf ? downloadLabel : "Download File"}
        </a>
      </div>

      <dialog
        ref={ref}
        aria-labelledby={titleId}
        onClose={() => setOpen(false)}
        className="w-[min(94vw,56rem)] rounded-2xl bg-white p-0 shadow-2xl border border-slate-200 overflow-hidden"
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 bg-[#F5F7F8] px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E8F5EF] text-[#087F5B]">
              <FileText className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 id={titleId} className="truncate text-base font-bold text-[#0B2545]">
                {title}
              </h2>
              {subtitle ? (
                <p className="truncate text-xs text-slate-600">{subtitle}</p>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={documentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              New Tab
            </a>
            <a
              href={downloadHref}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#087F5B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#066347]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download
            </a>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close document preview"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-800 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="bg-slate-100 p-4 h-[min(72dvh,640px)] flex items-center justify-center">
          {open ? (
            isPdf ? (
              <iframe
                src={documentUrl}
                title={title}
                className="h-full w-full rounded-lg border border-slate-300 bg-white"
              />
            ) : (
              <img
                src={documentUrl}
                alt={title}
                className="max-h-full max-w-full rounded-lg object-contain shadow-sm bg-white"
              />
            )
          ) : null}
        </div>
      </dialog>
    </>
  );
}
