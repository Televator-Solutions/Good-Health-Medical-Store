import type { Metadata } from "next";
import { MedicineCatalogClient } from "@/components/MedicineCatalogClient";
import { getStoreSettings, queryPublicMedicines } from "@/lib/queries";
import { safeHttpUrl } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getStoreSettings();
  const base = (safeHttpUrl(settings.production_domain) || "http://localhost:3000").replace(
    /\/+$/,
    ""
  );
  return {
    title: "Medicine Stock Availability",
    description: `Search real-time medicine stock availability at ${settings.store_name} by medicine name, generic salt composition, or manufacturer.`,
    alternates: { canonical: `${base}/medicines` },
  };
}

export default async function MedicinesPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string }>;
}) {
  const sp = await searchParams;
  const initialSearch = typeof sp.search === "string" ? sp.search : "";
  const [settings, initialData] = await Promise.all([
    getStoreSettings(),
    queryPublicMedicines({
      search: initialSearch,
      page: 1,
      pageSize: 12,
    }),
  ]);

  return (
    <div className="bg-[#F5F7F8] min-h-[calc(100vh-140px)]">
      <section className="bg-[#E8F5EF]/60 border-b border-[#C4E5D5]/60">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-widest text-[#087F5B]">
            Live Pharmacy Inventory
          </p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-[#0B2545] sm:text-5xl">
            Medicine Stock
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Check current medicine availability by brand name, salt / generic name, or
            manufacturer. Exact stock quantities are kept internal; status updates automatically.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <MedicineCatalogClient
          initialData={initialData}
          initialSearch={initialSearch}
          storeName={settings.store_name}
          whatsappNumber={settings.whatsapp_number}
        />
      </section>
    </div>
  );
}
