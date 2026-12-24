import React from "react";
import { DashboardClient } from "@/components/admin/DashboardClient";
import { getDashboardMetrics } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const metrics = await getDashboardMetrics();
  return <DashboardClient metrics={metrics} />;
}
