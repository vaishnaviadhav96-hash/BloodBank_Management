"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  HeartHandshake,
  Building2,
  ShieldCheck,
  BrainCircuit,
  Search,
  AlertCircle,
  Home,
  Menu,
  X,
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface DashboardShellProps {
  title: string;
  subtitle?: string;
  roleLabel: string;
  children: React.ReactNode;
  headerAction?: React.ReactNode;
}

const sidebarItems = [
  { label: "Hospital Dashboard", href: "/hospital-dashboard", icon: LayoutDashboard },
  { label: "Blood Bank Inventory", href: "/blood-bank-dashboard", icon: Building2 },
  { label: "Admin Panel", href: "/admin-dashboard", icon: ShieldCheck },
  { label: "AI Demand Prediction", href: "/ai-prediction", icon: BrainCircuit },
];

const quickLinks = [
  { label: "Find Blood", href: "/find-blood", icon: Search },
  { label: "Emergency Request", href: "/emergency-request", icon: AlertCircle },
  { label: "Back to Home", href: "/", icon: Home },
];

export function DashboardShell({
  title,
  subtitle,
  roleLabel,
  children,
  headerAction,
}: DashboardShellProps) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-white border-r border-slate-200 px-4 py-5">
      <div>
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5 px-2 pb-5 border-b border-slate-100">
          <Image
            src="/images/vitaldrop-logo.jpg"
            alt="VitalDrop AI Logo"
            width={36}
            height={36}
            className="h-9 w-9 rounded-xl object-cover shadow-sm"
          />
          <div>
            <span className="block text-base font-bold text-[#1E293B]">
              VitalDrop <span className="text-[#C62828]">AI</span>
            </span>
            <span className="block text-[11px] font-medium text-slate-400">{roleLabel}</span>
          </div>
        </Link>

        {/* Dashboards */}
        <div className="mt-5">
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Dashboards
          </p>
          <nav className="mt-2 space-y-1">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-red-50 text-[#C62828]"
                      : "text-slate-600 hover:bg-slate-100 hover:text-[#1E293B]"
                  )}
                >
                  <Icon className={cn("h-4.5 w-4.5", isActive ? "text-[#C62828]" : "text-slate-400")} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Quick Actions */}
        <div className="mt-6">
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Quick Navigation
          </p>
          <nav className="mt-2 space-y-1">
            {quickLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#1E293B]"
                >
                  <Icon className="h-4 w-4 text-slate-400" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="space-y-3">
        <Link
          href="/login"
          className="flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-[#C62828] transition-colors hover:bg-red-50"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </Link>
        <div className="rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-3.5">
          <p className="text-xs font-semibold text-[#1E293B]">Demo Environment</p>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
            Displaying sample demonstration records for UI evaluation.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0">
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative z-10 w-68 max-w-xs h-full">
            <SidebarContent />
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
              aria-label="Close sidebar"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
          <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer"
                aria-label="Open sidebar"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-lg font-bold text-[#1E293B] sm:text-xl">{title}</h1>
                {subtitle && (
                  <p className="hidden truncate text-xs text-slate-500 sm:block">{subtitle}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">{headerAction}</div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
