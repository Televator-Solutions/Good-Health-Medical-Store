"use client";

import React from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Package,
  XCircle,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { StockBadge } from "@/components/StockBadge";
import { formatCurrency, formatDate } from "@/lib/validation";
import type { DashboardMetrics } from "@/lib/types";

export function DashboardClient({ metrics }: { metrics: DashboardMetrics }) {
  const pieData = [
    { name: "In Stock", value: metrics.inStock, color: "#087F5B" },
    { name: "Low Stock", value: metrics.lowStock, color: "#D97706" },
    { name: "Out of Stock", value: metrics.outOfStock, color: "#E11D48" },
  ].filter((d) => d.value > 0);

  const barData = metrics.categoryBreakdown.slice(0, 7).map((c) => ({
    name: c.category.length > 14 ? `${c.category.slice(0, 12)}…` : c.category,
    "In Stock": c.inStock,
    "Low Stock": c.lowStock,
    "Out of Stock": c.outOfStock,
  }));

  const cards = [
    {
      label: "Total Medicines",
      value: metrics.total,
      sub: `${metrics.publicCount} public · ${metrics.hiddenCount} hidden`,
      icon: Package,
      accent: "bg-[#0B2545] text-white",
      ring: "border-slate-200",
    },
    {
      label: "In Stock",
      value: metrics.inStock,
      sub: `Qty > ${metrics.lowStockThreshold} threshold`,
      icon: CheckCircle2,
      accent: "bg-[#E8F5EF] text-[#087F5B]",
      ring: "border-[#C4E5D5]",
    },
    {
      label: "Low Stock",
      value: metrics.lowStock,
      sub: `Qty 1–${metrics.lowStockThreshold}`,
      icon: AlertTriangle,
      accent: "bg-amber-50 text-amber-700",
      ring: "border-amber-200",
    },
    {
      label: "Out of Stock",
      value: metrics.outOfStock,
      sub: "Needs restocking",
      icon: XCircle,
      accent: "bg-rose-50 text-rose-600",
      ring: "border-rose-200",
    },
  ];

  return (
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0B2545] sm:text-3xl">
            Pharmacy Overview
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Live metrics calculated dynamically from your inventory database.
          </p>
        </div>
        <Link
          href="/admin/medicines"
          className="inline-flex items-center gap-2 rounded-xl bg-[#087F5B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#066347] transition w-fit"
        >
          Manage Inventory
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`rounded-2xl border bg-white p-5 card-elevated ${card.ring}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    {card.label}
                  </p>
                  <p className="mt-2 text-3xl font-extrabold text-[#0B2545]">
                    {card.value}
                  </p>
                </div>
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-xl ${card.accent}`}
                  aria-hidden="true"
                >
                  <Icon className="h-5 w-5" />
                </span>
              </div>
              <p className="mt-3 text-xs text-slate-500">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 card-elevated">
          <h2 className="text-base font-bold text-[#0B2545]">
            Inventory Status Distribution
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time breakdown across all inventory records
          </p>
          <div className="mt-4 h-64">
            {pieData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                No medicines in database yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={88}
                    paddingAngle={3}
                  >
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 card-elevated">
          <h2 className="text-base font-bold text-[#0B2545]">
            Stock Status by Category
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Top medicine categories by inventory count
          </p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#475569" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#475569" }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="In Stock" stackId="a" fill="#087F5B" radius={[0, 0, 0, 0]} />
                <Bar dataKey="Low Stock" stackId="a" fill="#D97706" />
                <Bar dataKey="Out of Stock" stackId="a" fill="#E11D48" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Lists */}
      <div className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden card-elevated">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <h2 className="text-base font-bold text-[#0B2545]">Recently Updated Stock</h2>
            <Link href="/admin/medicines" className="text-xs font-semibold text-[#087F5B] hover:underline">
              View All
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {metrics.recentlyUpdated.map((m) => (
              <div key={m.id} className="flex items-center justify-between gap-3 px-6 py-3.5 text-sm">
                <div className="min-w-0">
                  <p className="font-bold text-[#0B2545] truncate">{m.name}</p>
                  <p className="text-xs text-slate-500 truncate">
                    {m.manufacturer} · Qty: {m.quantity} · {formatCurrency(m.mrp)}
                  </p>
                </div>
                <StockBadge status={m.stock_status} />
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden card-elevated">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <h2 className="text-base font-bold text-[#0B2545]">Recently Added Medicines</h2>
            <Link href="/admin/medicines" className="text-xs font-semibold text-[#087F5B] hover:underline">
              Add New
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {metrics.recentlyAdded.map((m) => (
              <div key={m.id} className="flex items-center justify-between gap-3 px-6 py-3.5 text-sm">
                <div className="min-w-0">
                  <p className="font-bold text-[#0B2545] truncate">{m.name}</p>
                  <p className="text-xs text-slate-500 truncate">
                    {m.generic_name} · Added {formatDate(m.created_at)}
                  </p>
                </div>
                <span className="text-xs font-bold text-[#0B2545] whitespace-nowrap">
                  {formatCurrency(m.mrp)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Admin Activities */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden card-elevated">
        <div className="flex items-center gap-2 border-b border-slate-100 px-6 py-4">
          <Activity className="h-4.5 w-4.5 text-[#087F5B]" aria-hidden="true" />
          <h2 className="text-base font-bold text-[#0B2545]">Recent Admin Activity</h2>
        </div>
        <div className="divide-y divide-slate-100">
          {metrics.recentActivities.map((log) => (
            <div key={log.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-6 py-3 text-sm">
              <div className="min-w-0">
                <span className="inline-block rounded bg-[#E8F5EF] px-2 py-0.5 text-[10px] font-bold uppercase text-[#066347] mr-2">
                  {log.action.replaceAll("_", " ")}
                </span>
                <span className="text-slate-700">{log.details}</span>
              </div>
              <span className="text-xs text-slate-400 shrink-0">
                {log.user_name} · {formatDate(log.created_at)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
