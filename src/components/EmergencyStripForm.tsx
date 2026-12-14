"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, ShieldPlus, UserPlus } from "lucide-react";

export function EmergencyStripForm() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Link
        href="/register"
        className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#C62828] px-6 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#B71C1C]"
      >
        <UserPlus className="h-4 w-4" />
        <span>Register Now</span>
        <ArrowRight className="h-4 w-4" />
      </Link>
      <Link
        href="/login"
        className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-6 text-sm font-semibold text-[#1E293B] shadow-sm transition-colors hover:bg-slate-50"
      >
        <ShieldPlus className="h-4 w-4 text-[#C62828]" />
        <span>Portal Login</span>
      </Link>
    </div>
  );
}
