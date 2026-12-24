"use client";

import React, { createContext, useContext, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  ExternalLink,
  FileBadge2,
  LayoutDashboard,
  LogOut,
  Menu,
  Pill,
  QrCode,
  Shield,
  Stethoscope,
  Store,
  Upload,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import type { AdminUser } from "@/lib/types";

interface AdminContextValue {
  user: AdminUser;
  csrfToken: string;
  apiFetch: (input: string, init?: RequestInit) => Promise<Response>;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) {
    throw new Error("useAdmin must be used within AdminShell");
  }
  return ctx;
}

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/medicines", label: "Medicine Inventory", icon: Pill },
  { href: "/admin/bulk-upload", label: "Bulk Upload", icon: Upload },
  { href: "/admin/store", label: "Store Profile", icon: Store },
  { href: "/admin/licences", label: "Drug Licences", icon: FileBadge2 },
  { href: "/admin/pharmacist", label: "Pharmacist", icon: Stethoscope },
  { href: "/admin/qr-code", label: "QR Code Generator", icon: QrCode },
];

interface AdminShellProps {
  user: AdminUser;
  csrfToken: string;
  storeName: string;
  logoPath: string | null;
  children: React.ReactNode;
}

export function AdminShell({
  user,
  csrfToken,
  storeName,
  logoPath,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const apiFetch = (input: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers);
    const method = (init.method || "GET").toUpperCase();
    if (method !== "GET" && method !== "HEAD") {
      headers.set("X-CSRF-Token", csrfToken);
    }
    return fetch(input, { ...init, headers });
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/admin/login");
      router.refresh();
    }
  };

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  const renderSidebarLinks = (onNavigate?: () => void) => (
    <nav aria-label="Admin Navigation" className="flex-1 space-y-1 px-3 py-4">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = isActive(item.href, item.exact);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
              active
                ? "bg-[#087F5B] text-white shadow-sm"
                : "text-slate-300 hover:bg-white/10 hover:text-white"
            }`}
          >
            <Icon className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <AdminContext.Provider value={{ user, csrfToken, apiFetch }}>
      <div className="min-h-screen bg-[#F5F7F8] flex">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col bg-[#0B2545] text-white border-r border-slate-800">
          <div className="flex h-16 items-center px-4 border-b border-white/10">
            <Link href="/admin" className="truncate">
              <BrandLogo
                storeName={storeName}
                logoPath={logoPath}
                dark
                size="sm"
                subtitle="Admin Panel"
              />
            </Link>
          </div>
          {renderSidebarLinks()}
          <div className="border-t border-white/10 p-3 space-y-2">
            <Link
              href="/"
              target="_blank"
              className="flex items-center justify-between rounded-xl bg-white/5 px-3.5 py-2.5 text-xs font-semibold text-slate-200 hover:bg-white/10 transition"
            >
              <span>View Public Website</span>
              <ExternalLink className="h-3.5 w-3.5 text-[#D4A94D]" aria-hidden="true" />
            </Link>
            <button
              type="button"
              disabled={loggingOut}
              onClick={handleLogout}
              className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/20 hover:text-white transition cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              {loggingOut ? "Signing out..." : "Logout"}
            </button>
          </div>
        </aside>

        {/* Mobile Drawer Sidebar */}
        {sidebarOpen ? (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-[#0B2545]/60 backdrop-blur-sm"
              onClick={() => setSidebarOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-[#0B2545] text-white shadow-2xl">
              <div className="flex h-16 items-center justify-between px-4 border-b border-white/10">
                <BrandLogo
                  storeName={storeName}
                  logoPath={logoPath}
                  dark
                  size="sm"
                  subtitle="Admin Panel"
                />
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Close sidebar"
                  className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {renderSidebarLinks(() => setSidebarOpen(false))}
              <div className="border-t border-white/10 p-3 space-y-2">
                <Link
                  href="/"
                  target="_blank"
                  className="flex items-center justify-between rounded-xl bg-white/5 px-3.5 py-2.5 text-xs font-semibold text-slate-200"
                >
                  <span>View Public Website</span>
                  <ExternalLink className="h-3.5 w-3.5 text-[#D4A94D]" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  disabled={loggingOut}
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/20"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Logout
                </button>
              </div>
            </aside>
          </div>
        ) : null}

        {/* Main Content Column */}
        <div className="flex flex-1 flex-col min-w-0">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open admin menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-[#0B2545] lg:hidden cursor-pointer"
              >
                <Menu className="h-5 w-5" />
              </button>
              <span className="text-sm font-bold text-[#0B2545] hidden sm:inline">
                {NAV_ITEMS.find((n) => isActive(n.href, n.exact))?.label || "Admin Dashboard"}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <Link
                href="/"
                target="_blank"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F5F7F8] px-3 py-1.5 text-xs font-semibold text-[#0B2545] hover:border-[#087F5B]"
              >
                Public Site
                <ExternalLink className="h-3.5 w-3.5 text-[#087F5B]" aria-hidden="true" />
              </Link>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((p) => !p)}
                  aria-expanded={menuOpen}
                  className="inline-flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-left hover:bg-slate-50 cursor-pointer"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E8F5EF] text-[#087F5B]">
                    <Shield className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="hidden sm:block">
                    <span className="block text-xs font-bold text-[#0B2545] leading-tight">
                      {user.name}
                    </span>
                    <span className="block text-[10px] font-medium uppercase text-slate-500">
                      {user.role.replace("_", " ")}
                    </span>
                  </span>
                  <ChevronDown className="h-4 w-4 text-slate-400" aria-hidden="true" />
                </button>

                {menuOpen ? (
                  <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl z-50">
                    <div className="px-3 py-2 border-b border-slate-100">
                      <p className="text-xs font-bold text-[#0B2545] truncate">{user.name}</p>
                      <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                    </div>
                    <Link
                      href="/admin/store#security"
                      onClick={() => setMenuOpen(false)}
                      className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-[#F5F7F8]"
                    >
                      <Shield className="h-3.5 w-3.5 text-[#087F5B]" aria-hidden="true" />
                      Security &amp; Backup
                    </Link>
                    <button
                      type="button"
                      disabled={loggingOut}
                      onClick={handleLogout}
                      className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      {loggingOut ? "Signing out..." : "Sign Out"}
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
        </div>
      </div>
    </AdminContext.Provider>
  );
}
