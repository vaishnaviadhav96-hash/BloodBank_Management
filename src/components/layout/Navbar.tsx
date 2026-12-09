"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";

const navLinks = [
  { label: "Home", href: "/" },
  { label: "About", href: "/#about" },
  { label: "Find Blood", href: "/find-blood" },
  { label: "Blood Banks", href: "/#blood-banks" },
];

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:h-22 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center group shrink-0">
          <Image
            src="/images/vitaldrop-navbar-logo.png"
            alt="VitalDrop AI - Emergency Blood Network"
            width={360}
            height={100}
            priority
            className="h-14 w-auto object-contain transition-transform group-hover:scale-[1.02] sm:h-18"
          />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1.5">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-lg px-3.5 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-red-50 text-[#C62828]"
                    : "text-slate-600 hover:bg-slate-100 hover:text-[#1E293B]"
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Auth & Emergency Actions */}
        <div className="hidden lg:flex items-center gap-2.5">
          <Link href="/login">
            <Button variant="ghost" size="sm">
              Login
            </Button>
          </Link>
          <Link href="/register">
            <Button variant="outline" size="sm">
              Register
            </Button>
          </Link>
          <Link href="/emergency-request">
            <Button variant="primary" size="sm">
              Emergency Request
            </Button>
          </Link>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex items-center justify-center rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
          <div className="flex flex-col space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                {link.label}
              </Link>
            ))}
            <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100">
              <Link href="/login" onClick={() => setMobileOpen(false)}>
                <Button variant="outline" className="w-full" size="sm">
                  Login
                </Button>
              </Link>
              <Link href="/register" onClick={() => setMobileOpen(false)}>
                <Button variant="secondary" className="w-full" size="sm">
                  Register
                </Button>
              </Link>
            </div>
            <Link
              href="/emergency-request"
              onClick={() => setMobileOpen(false)}
              className="pt-2"
            >
              <Button variant="primary" className="w-full" size="md">
                Emergency Blood Request
              </Button>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
