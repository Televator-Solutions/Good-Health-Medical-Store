import React from "react";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { getSession } from "@/lib/auth";
import { ensureSamplesOnce, getStoreSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/admin/login");
  }
  await ensureSamplesOnce();
  const settings = await getStoreSettings();

  return (
    <AdminShell
      user={session.user}
      csrfToken={session.csrfToken}
      storeName={settings.store_name}
      logoPath={settings.logo_path}
    >
      {children}
    </AdminShell>
  );
}
