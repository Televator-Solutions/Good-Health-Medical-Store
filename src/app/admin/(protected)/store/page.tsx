import React from "react";
import { StoreSettingsClient } from "@/components/admin/StoreSettingsClient";
import { getStoreSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function AdminStorePage() {
  const settings = await getStoreSettings();
  return <StoreSettingsClient initial={settings} />;
}
