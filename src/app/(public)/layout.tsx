import React from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ensureSamplesOnce, getLicences, getStoreSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await ensureSamplesOnce();
  const [settings, licences] = await Promise.all([
    getStoreSettings(),
    getLicences(),
  ]);

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader
        storeName={settings.store_name}
        logoPath={settings.logo_path}
        phone={settings.phone}
        whatsappNumber={settings.whatsapp_number}
        operatingHours={settings.operating_hours}
      />
      <main className="flex-1">{children}</main>
      <SiteFooter settings={settings} licences={licences} />
    </div>
  );
}
