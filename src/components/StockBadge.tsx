import React from "react";
import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import type { StockStatus } from "@/lib/types";

export function StockBadge({ status }: { status: StockStatus }) {
  if (status === "In Stock") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F5EF] px-2.5 py-1 text-xs font-semibold text-[#066347] ring-1 ring-inset ring-[#087F5B]/20 whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        In Stock
      </span>
    );
  }
  if (status === "Low Stock") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-inset ring-amber-600/20 whitespace-nowrap">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Low Stock
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 ring-1 ring-inset ring-rose-600/20 whitespace-nowrap">
      <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      Out of Stock
    </span>
  );
}
