"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Droplet, Search, Send, ArrowRight } from "lucide-react";
import { BLOOD_GROUPS } from "@/lib/utils";
import { BloodGroup } from "@/types";

export function EmergencyStripForm() {
  const router = useRouter();
  const [bloodGroup, setBloodGroup] = useState<BloodGroup | "">("");
  const [location, setLocation] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (bloodGroup) params.set("group", bloodGroup);
    if (location.trim()) params.set("city", location.trim());
    const qs = params.toString();
    router.push(qs ? `/emergency-request?${qs}` : "/emergency-request");
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-md space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {/* Blood Group Select */}
        <div className="relative flex items-center">
          <Droplet className="pointer-events-none absolute left-3.5 h-4 w-4 fill-[#C62828] text-[#C62828]" />
          <select
            aria-label="Select Blood Group"
            value={bloodGroup}
            onChange={(e) => setBloodGroup(e.target.value as BloodGroup | "")}
            className="h-11 w-full rounded-2xl border border-rose-100 bg-white pl-9 pr-3 text-sm font-medium text-[#1E293B] shadow-sm transition-colors focus:border-[#C62828] focus:outline-none focus:ring-2 focus:ring-[#C62828]/15"
          >
            <option value="">Select Blood Group</option>
            {BLOOD_GROUPS.map((bg) => (
              <option key={bg} value={bg}>
                {bg}
              </option>
            ))}
          </select>
        </div>

        {/* Hospital / Location Input */}
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            aria-label="Hospital or Location"
            placeholder="Hospital / Location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="h-11 w-full rounded-2xl border border-rose-100 bg-white pl-9 pr-3 text-sm text-[#1E293B] placeholder:text-slate-400 shadow-sm transition-colors focus:border-[#C62828] focus:outline-none focus:ring-2 focus:ring-[#C62828]/15"
          />
        </div>
      </div>

      {/* Request Blood Button */}
      <button
        type="submit"
        className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#C62828] px-6 text-sm font-semibold text-white shadow-md shadow-red-900/15 transition-all hover:-translate-y-0.5 hover:bg-[#B71C1C] cursor-pointer"
      >
        <Send className="h-4 w-4" />
        Request Blood
        <ArrowRight className="h-4 w-4" />
      </button>
    </form>
  );
}
