import React from "react";
import { PharmacistClient } from "@/components/admin/PharmacistClient";
import { ensureSamplesOnce, getPrimaryPharmacist } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function AdminPharmacistPage() {
  await ensureSamplesOnce();
  const pharmacist = await getPrimaryPharmacist();
  return <PharmacistClient initial={pharmacist} />;
}
