import React from "react";
import { InventoryClient } from "@/components/admin/InventoryClient";
import { getAllAdminMedicines, getStoreSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function AdminMedicinesPage() {
  const [settings, items] = await Promise.all([
    getStoreSettings(),
    getAllAdminMedicines(),
  ]);
  return (
    <InventoryClient
      initialItems={items}
      globalThreshold={settings.low_stock_threshold}
    />
  );
}
