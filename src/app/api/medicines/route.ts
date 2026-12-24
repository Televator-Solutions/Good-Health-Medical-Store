import { NextResponse } from "next/server";
import { queryPublicMedicines } from "@/lib/queries";
import type { StockStatus } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const search = url.searchParams.get("search") || "";
  const manufacturer = url.searchParams.get("manufacturer") || "";
  const category = url.searchParams.get("category") || "";
  const rawAvail = url.searchParams.get("availability") || "";
  const availability: StockStatus | "" =
    rawAvail === "In Stock" || rawAvail === "Low Stock" || rawAvail === "Out of Stock"
      ? rawAvail
      : "";
  const page = Number(url.searchParams.get("page") || "1");
  const pageSize = Number(url.searchParams.get("pageSize") || "12");

  const result = await queryPublicMedicines({
    search,
    manufacturer,
    category,
    availability,
    page,
    pageSize,
  });

  return NextResponse.json(result, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}
