import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { getDashboardMetrics } from "@/lib/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireApiAuth(req, { checkCsrf: false });
  if (!auth.ok) return auth.response;

  const metrics = await getDashboardMetrics();
  return NextResponse.json(metrics, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}
