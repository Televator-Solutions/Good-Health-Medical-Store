import React from "react";
import { LicencesClient } from "@/components/admin/LicencesClient";
import { ensureSamplesOnce, getLicences } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function AdminLicencesPage() {
  await ensureSamplesOnce();
  const licences = await getLicences();
  return <LicencesClient initial={licences} />;
}
