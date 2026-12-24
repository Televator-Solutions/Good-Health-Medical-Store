"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  MessageCircle,
  Pill,
  Search,
  X,
} from "lucide-react";
import { StockBadge } from "./StockBadge";
import { formatCurrency, formatDate, safeImageSrc, sanitizeWhatsApp } from "@/lib/validation";
import type { MedicinePublic, StockStatus } from "@/lib/types";

interface InitialData {
  items: MedicinePublic[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  manufacturers: string[];
  categories: string[];
  showPtr: boolean;
  showPtc: boolean;
}

interface MedicineCatalogClientProps {
  initialData: InitialData;
  initialSearch?: string;
  storeName: string;
  whatsappNumber: string;
}

export function MedicineCatalogClient({
  initialData,
  initialSearch = "",
  storeName,
  whatsappNumber,
}: MedicineCatalogClientProps) {
  const [data, setData] = useState<InitialData>(initialData);
  const [search, setSearch] = useState(initialSearch);
  const [manufacturer, setManufacturer] = useState("");
  const [category, setCategory] = useState("");
  const [availability, setAvailability] = useState<StockStatus | "">("");
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState<"grid" | "table">("table");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set("search", search.trim());
        if (manufacturer) params.set("manufacturer", manufacturer);
        if (category) params.set("category", category);
        if (availability) params.set("availability", availability);
        params.set("page", String(page));
        params.set("pageSize", "12");

        const res = await fetch(`/api/medicines?${params.toString()}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!res.ok) throw new Error("Unable to load medicine inventory.");
        const json = (await res.json()) as InitialData;
        setData(json);
      } catch (err: unknown) {
        if ((err as { name?: string }).name !== "AbortError") {
          setError("Could not refresh stock list. Please try again.");
        }
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, manufacturer, category, availability, page, hydrated]);

  const hasFilters = Boolean(search.trim() || manufacturer || category || availability);

  const clearFilters = () => {
    setSearch("");
    setManufacturer("");
    setCategory("");
    setAvailability("");
    setPage(1);
  };

  const makeWaLink = (medName: string) =>
    `https://wa.me/${sanitizeWhatsApp(whatsappNumber)}?text=${encodeURIComponent(
      `Hello ${storeName}, please confirm current availability for: ${medName}`
    )}`;

  return (
    <div className="space-y-6">
      {/* Search & Filters Panel */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 card-elevated">
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <label htmlFor="med-search" className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Search Medicines
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="med-search"
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by medicine name, salt/generic, or manufacturer..."
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-[#0B2545] placeholder:text-slate-400 focus:border-[#087F5B] focus:outline-none focus:ring-2 focus:ring-[#087F5B]/20"
              />
            </div>
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="med-manufacturer" className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Manufacturer
            </label>
            <select
              id="med-manufacturer"
              value={manufacturer}
              onChange={(e) => {
                setManufacturer(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B2545] focus:border-[#087F5B] focus:outline-none focus:ring-2 focus:ring-[#087F5B]/20"
            >
              <option value="">All Manufacturers</option>
              {data.manufacturers.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="med-category" className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Category
            </label>
            <select
              id="med-category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B2545] focus:border-[#087F5B] focus:outline-none focus:ring-2 focus:ring-[#087F5B]/20"
            >
              <option value="">All Categories</option>
              {data.categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="med-availability" className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Availability
            </label>
            <select
              id="med-availability"
              value={availability}
              onChange={(e) => {
                setAvailability(e.target.value as StockStatus | "");
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B2545] focus:border-[#087F5B] focus:outline-none focus:ring-2 focus:ring-[#087F5B]/20"
            >
              <option value="">All Status</option>
              <option value="In Stock">In Stock</option>
              <option value="Low Stock">Low Stock</option>
              <option value="Out of Stock">Out of Stock</option>
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm text-slate-600" aria-live="polite">
              Showing{" "}
              <span className="font-bold text-[#0B2545]">{data.items.length}</span> of{" "}
              <span className="font-bold text-[#0B2545]">{data.total}</span> medicines
              {loading ? <span className="ml-2 text-xs text-[#087F5B]">Updating...</span> : null}
            </p>
            {hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Clear filters
              </button>
            ) : null}
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 bg-[#F5F7F8] p-1">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              aria-pressed={viewMode === "table"}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                viewMode === "table"
                  ? "bg-white text-[#0B2545] shadow-sm"
                  : "text-slate-600 hover:text-[#0B2545]"
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-pressed={viewMode === "grid"}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                viewMode === "grid"
                  ? "bg-white text-[#0B2545] shadow-sm"
                  : "text-slate-600 hover:text-[#0B2545]"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              Cards
            </button>
          </div>
        </div>
      </div>

      {error ? (
        <div className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      {/* Empty State */}
      {data.items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8F5EF] text-[#087F5B]">
            <Pill className="h-7 w-7" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-[#0B2545]">
            No matching medicines found
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Try clearing filters or searching by generic salt composition.
          </p>
          {hasFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-5 rounded-xl bg-[#087F5B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#066347] cursor-pointer"
            >
              Reset All Filters
            </button>
          ) : null}
        </div>
      ) : viewMode === "table" ? (
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="medicine-stock-table-caption"
          className="responsive-table-wrap responsive-table-stacked rounded-2xl border border-slate-200 bg-white card-elevated"
        >
          <table>
            <caption id="medicine-stock-table-caption" className="sr-only">
              Medicine stock availability directory
            </caption>
            <thead className="bg-[#0B2545] text-white text-xs uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3.5 text-left font-semibold">Medicine Name</th>
                <th className="px-4 py-3.5 text-left font-semibold">Salt / Generic</th>
                <th className="px-4 py-3.5 text-left font-semibold">Manufacturer</th>
                <th className="px-4 py-3.5 text-right font-semibold">MRP</th>
                {data.showPtr ? (
                  <th className="px-4 py-3.5 text-right font-semibold">PTR</th>
                ) : null}
                {data.showPtc ? (
                  <th className="px-4 py-3.5 text-right font-semibold">PTC</th>
                ) : null}
                <th className="px-4 py-3.5 text-left font-semibold">Availability</th>
                <th className="px-4 py-3.5 text-left font-semibold">Last Updated</th>
                <th className="px-4 py-3.5 text-right font-semibold">Enquiry</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {data.items.map((med) => (
                <tr key={med.id} className="hover:bg-[#E8F5EF]/30 transition">
                  <td data-label="Medicine" className="px-5 py-4 text-left font-bold text-[#0B2545]">
                    <div className="flex flex-col">
                      <span className="inline-flex items-center gap-2">
                        {med.name}
                        {med.is_prescription_required ? (
                          <span
                            title="Prescription required"
                            className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-[#0B2545] ring-1 ring-slate-200"
                          >
                            Rx
                          </span>
                        ) : null}
                      </span>
                      {med.pack_size ? (
                        <span className="text-xs font-normal text-slate-500">
                          {med.pack_size}
                        </span>
                      ) : null}
                    </div>
                  </td>
                  <td data-label="Salt / Generic" className="px-4 py-4 text-slate-700">
                    {med.generic_name}
                  </td>
                  <td data-label="Manufacturer" className="px-4 py-4 text-slate-600">
                    {med.manufacturer}
                  </td>
                  <td data-label="MRP" className="px-4 py-4 font-bold text-[#0B2545] text-right whitespace-nowrap">
                    {formatCurrency(med.mrp)}
                  </td>
                  {data.showPtr ? (
                    <td data-label="PTR" className="px-4 py-4 text-slate-600 text-right whitespace-nowrap">
                      {formatCurrency(med.ptr)}
                    </td>
                  ) : null}
                  {data.showPtc ? (
                    <td data-label="PTC" className="px-4 py-4 text-slate-600 text-right whitespace-nowrap">
                      {formatCurrency(med.ptc)}
                    </td>
                  ) : null}
                  <td data-label="Availability" className="px-4 py-4">
                    <StockBadge status={med.stock_status} />
                  </td>
                  <td data-label="Last Updated" className="px-4 py-4 text-xs text-slate-500 whitespace-nowrap">
                    {formatDate(med.updated_at)}
                  </td>
                  <td data-label="Enquiry" className="px-4 py-4 text-right">
                    <a
                      href={makeWaLink(med.name)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#087F5B]/30 bg-[#E8F5EF] px-3 py-1.5 text-xs font-semibold text-[#066347] hover:bg-[#087F5B] hover:text-white transition whitespace-nowrap"
                    >
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      Confirm
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {data.items.map((med) => {
            const imgSrc = safeImageSrc(med.image_path);
            return (
              <article
                key={med.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white card-elevated card-elevated-hover"
              >
                <div className="relative aspect-[16/9] bg-[#E8F5EF]/50 overflow-hidden">
                  {imgSrc ? (
                    <img
                      src={imgSrc}
                      alt={med.name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[#087F5B]/40">
                      <Pill className="h-12 w-12" aria-hidden="true" />
                    </div>
                  )}
                  <div className="absolute right-3 top-3">
                    <StockBadge status={med.stock_status} />
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#087F5B]">
                      {med.category}
                    </span>
                    {med.is_prescription_required ? (
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-[#0B2545] ring-1 ring-slate-200">
                        Rx Required
                      </span>
                    ) : null}
                  </div>
                  <h2 className="mt-1.5 text-lg font-bold text-[#0B2545]">{med.name}</h2>
                  <p className="mt-1 text-xs font-medium text-slate-700">
                    Salt: {med.generic_name}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {med.manufacturer}
                    {med.pack_size ? ` · ${med.pack_size}` : ""}
                  </p>

                  <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-[#F5F7F8] p-3 text-xs">
                    <div>
                      <span className="text-slate-500 block">MRP</span>
                      <span className="text-base font-extrabold text-[#0B2545]">
                        {formatCurrency(med.mrp)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-slate-500 block">Updated</span>
                      <span className="font-semibold text-slate-700">
                        {formatDate(med.updated_at)}
                      </span>
                    </div>
                    {data.showPtr ? (
                      <div>
                        <span className="text-slate-500 block">PTR</span>
                        <span className="font-semibold text-[#0B2545]">
                          {formatCurrency(med.ptr)}
                        </span>
                      </div>
                    ) : null}
                    {data.showPtc ? (
                      <div className="text-right">
                        <span className="text-slate-500 block">PTC</span>
                        <span className="font-semibold text-[#0B2545]">
                          {formatCurrency(med.ptc)}
                        </span>
                      </div>
                    ) : null}
                  </div>

                  <a
                    href={makeWaLink(med.name)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-auto pt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#087F5B] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#066347] transition"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    Confirm on WhatsApp
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {data.totalPages > 1 ? (
        <nav aria-label="Medicine inventory pagination" className="flex items-center justify-between gap-4 pt-2">
          <button
            type="button"
            disabled={data.page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-[#0B2545] disabled:opacity-40 hover:border-[#087F5B] cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Previous
          </button>
          <span className="text-sm font-medium text-slate-600">
            Page <strong className="text-[#0B2545]">{data.page}</strong> of{" "}
            <strong className="text-[#0B2545]">{data.totalPages}</strong>
          </span>
          <button
            type="button"
            disabled={data.page >= data.totalPages}
            onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-[#0B2545] disabled:opacity-40 hover:border-[#087F5B] cursor-pointer"
          >
            Next
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </nav>
      ) : null}

      {/* Mandatory Pharmacy & Prescription Disclaimer */}
      <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 text-xs leading-relaxed text-amber-950">
        <p className="font-bold uppercase tracking-wider text-amber-900">
          Important Availability &amp; Prescription Disclaimer
        </p>
        <ul className="mt-2 list-disc pl-5 space-y-1">
          <li>
            Stock availability status is indicative and may change between updates. Please confirm
            with our pharmacy counter by phone or WhatsApp before visiting for urgent requirements.
          </li>
          <li>
            Medicines marked <strong>Rx</strong> are prescription-only and will not be sold or
            guaranteed without a valid prescription from a registered medical practitioner.
          </li>
          <li>
            This page is an inventory availability directory only and does not provide medical
            advice, dosage guidance, or prescription recommendations.
          </li>
        </ul>
      </div>
    </div>
  );
}
