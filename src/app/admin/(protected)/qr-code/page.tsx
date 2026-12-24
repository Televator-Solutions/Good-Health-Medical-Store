import React from "react";
import { QrCodeClient } from "@/components/admin/QrCodeClient";
import { getStoreSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function AdminQrCodePage() {
  const settings = await getStoreSettings();
  return (
    <QrCodeClient
      storeName={settings.store_name}
      logoPath={settings.logo_path}
      productionDomain={settings.production_domain}
      operatingHours={settings.operating_hours}
    />
  );
}
