"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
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
  UserPlus,
  Settings,
  ChevronUp,
  Droplet,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getSupabaseClient } from "@/lib/supabase";
import { DashboardChatWidget } from "@/components/layout/DashboardChatWidget";

interface DashboardShellProps {
  title: string;
  subtitle?: string;
  roleLabel: string;
  children: React.ReactNode;
  headerAction?: React.ReactNode;
}

const adminSidebarItems = [
  { label: "Admin Dashboard", href: "/admin-dashboard", icon: LayoutDashboard },
  { label: "Hospital Verification", href: "/admin-dashboard?tab=hospitals", icon: ShieldCheck },
  { label: "Blood Bank Verification", href: "/admin-dashboard?tab=blood-banks", icon: Building2 },
  { label: "Add Admin", href: "/admin-dashboard?tab=add-admin", icon: UserPlus },
  { label: "AI Demand Prediction", href: "/ai-prediction", icon: BrainCircuit },
];

const hospitalSidebarItems = [
  { label: "Hospital Dashboard", href: "/hospital-dashboard", icon: LayoutDashboard },
  { label: "Blood Inventory", href: "/hospital-dashboard?tab=inventory", icon: Droplet },
  { label: "Donor", href: "/hospital-dashboard?tab=donors", icon: HeartHandshake },
  { label: "Request to Blood", href: "/hospital-dashboard?tab=requests", icon: AlertCircle },
  { label: "AI Demand Prediction", href: "/ai-prediction", icon: BrainCircuit },
];

const bloodBankSidebarItems = [
  { label: "Blood Bank Dashboard", href: "/blood-bank-dashboard", icon: LayoutDashboard },
  { label: "Blood Inventory", href: "/blood-bank-dashboard?tab=inventory", icon: Droplet },
  { label: "Hospital Request", href: "/blood-bank-dashboard?tab=requests", icon: AlertCircle },
  { label: "Donor Request", href: "/blood-bank-dashboard?tab=donations", icon: HeartHandshake },
  { label: "AI Demand Prediction", href: "/ai-prediction", icon: BrainCircuit },
];

const quickLinks = [
  { label: "Find Blood", href: "/find-blood", icon: Search },
  { label: "Emergency Request", href: "/emergency-request", icon: AlertCircle },
  { label: "Back to Home", href: "/", icon: Home },
];

function SidebarNavLinks({
  items,
  pathname,
  onNavigate,
}: {
  items: typeof adminSidebarItems;
  pathname: string;
  onNavigate: () => void;
}) {
  const searchParams = useSearchParams();
  const currentTab = searchParams.get("tab");
  const currentHref = currentTab ? `${pathname}?tab=${currentTab}` : pathname;

  return (
    <>
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = currentHref === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
              isActive
                ? "bg-red-50 text-[#C62828]"
                : "text-slate-600 hover:bg-slate-100 hover:text-[#1E293B]"
            )}
          >
            <Icon
              className={cn("h-4 w-4", isActive ? "text-[#C62828]" : "text-slate-400")}
            />
            {item.label}
          </Link>
        );
      })}
    </>
  );
}

export function DashboardShell({
  title,
  subtitle,
  roleLabel,
  children,
  headerAction,
}: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const isHospitalView =
    pathname.startsWith("/hospital-dashboard") ||
    pathname.startsWith("/dashboard") ||
    roleLabel.toLowerCase().includes("hospital");
  const isBloodBankView =
    pathname.startsWith("/blood-bank") ||
    roleLabel.toLowerCase().includes("blood bank");
  const isAdminDashboard =
    pathname.startsWith("/admin-dashboard") ||
    pathname.startsWith("/admin") ||
    roleLabel.toLowerCase().includes("administrator");
  const showChatIcon = isAdminDashboard || isHospitalView || isBloodBankView;
  const sidebarItems = isHospitalView
    ? hospitalSidebarItems
    : isBloodBankView
      ? bloodBankSidebarItems
      : adminSidebarItems;

  const handleLogout = async () => {
    try {
      const supabase = getSupabaseClient();
      await supabase.auth.signOut();
    } catch {
      // Ignore if Supabase is not configured
    }
    router.push("/login");
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between border-r border-slate-200 bg-white px-4 py-6">
      <div>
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

        <div className="mt-5">
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Dashboards
          </p>
          <nav className="mt-2 space-y-1">
            <Suspense fallback={null}>
              <SidebarNavLinks
                items={sidebarItems}
                pathname={pathname}
                onNavigate={() => setSidebarOpen(false)}
              />
            </Suspense>
          </nav>
        </div>

        <div className="mt-6">
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Quick Navigation
          </p>
          <nav className="mt-2 space-y-1">
            {quickLinks
              .filter((item) =>
                isHospitalView
                  ? item.href !== "/emergency-request"
                  : item.href !== "/emergency-request" && item.href !== "/find-blood"
              )
              .map((item) => {
                const Icon = item.icon;
                const href =
                  isHospitalView && item.href === "/find-blood"
                    ? "/hospital-dashboard?tab=find-blood"
                    : item.href;
                return (
                  <Link
                    key={item.href}
                    href={href}
                    onClick={() => setSidebarOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#1E293B]"
                  >
                    <Icon className="h-4 w-4 text-slate-400" />
                    {item.label}
                  </Link>
                );
              })}
          </nav>
        </div>
      </div>

      <div className="relative space-y-3">
        {menuOpen && (
          <div className="absolute bottom-full left-0 right-0 mb-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                router.push(
                  isHospitalView
                    ? "/hospital-dashboard?tab=profile"
                    : isBloodBankView
                      ? "/blood-bank-dashboard?tab=profile"
                      : "/admin-dashboard?tab=settings"
                );
              }}
              className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-sm font-medium text-[#1E293B] hover:bg-slate-50 cursor-pointer"
            >
              <Settings className="h-4 w-4 text-slate-500" />
              Settings
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-2.5 border-t border-slate-100 px-3.5 py-2.5 text-sm font-semibold text-[#C62828] hover:bg-red-50 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-[#1E293B] transition-colors hover:bg-slate-50 cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            <Image
              src="/images/vitaldrop-logo.jpg"
              alt="VitalDrop AI"
              width={28}
              height={28}
              className="h-7 w-7 rounded-lg object-cover"
            />
            <span>VitalDrop AI</span>
          </span>
          <ChevronUp
            className={cn(
              "h-4 w-4 text-slate-400 transition-transform",
              menuOpen ? "rotate-180" : ""
            )}
          />
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      <aside className="hidden lg:block lg:w-64 lg:shrink-0">
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative z-10 w-68 max-w-xs h-full">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              aria-label="Close sidebar"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent />
          </div>
        </div>
      )}

      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-4 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-xl font-bold text-[#1E293B] sm:text-2xl">{title}</h1>
              {subtitle && <p className="text-xs sm:text-sm text-slate-500">{subtitle}</p>}
            </div>
          </div>
          {headerAction && <div>{headerAction}</div>}
        </header>

        <main className="flex-1 p-4 sm:p-8">{children}</main>
      </div>

      {showChatIcon && <DashboardChatWidget roleLabel={roleLabel} />}
    </div>
  );
}
