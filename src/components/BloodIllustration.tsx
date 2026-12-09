import React from "react";
import Image from "next/image";

export function HeroBloodIllustration() {
  return (
    <div className="relative mx-auto w-full max-w-lg">
      <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xl shadow-slate-200/60">
        {/* Top bar of illustrative healthcare network card */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-50 text-[#C62828]">
              <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
                <path d="M12 2.5C12 2.5 5 10.2 5 15a7 7 0 0 0 14 0c0-4.8-7-12.5-7-12.5Zm0 17a4.5 4.5 0 0 1-4.5-4.5c0-1.9 2.2-5.3 4.5-8.2 2.3 2.9 4.5 6.3 4.5 8.2A4.5 4.5 0 0 1 12 19.5Z" />
              </svg>
            </span>
            <div>
              <p className="text-sm font-semibold text-[#1E293B]">AI Emergency Dispatch</p>
              <p className="text-xs text-slate-500">Live Network Visualization (Demo)</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-[#16A34A]">
            <span className="h-2 w-2 rounded-full bg-[#16A34A]" />
            Network Active
          </span>
        </div>

        {/* Generated Healthcare Illustration */}
        <div className="my-5 overflow-hidden rounded-2xl bg-[#F8FAFC] border border-slate-100">
          <Image
            src="/images/hero-blood-network.jpg"
            alt="Healthcare professional and blood donor connected to hospital and AI demand analytics network"
            width={640}
            height={400}
            priority
            className="h-auto w-full object-cover"
          />
        </div>

        {/* Bottom mini-metrics */}
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl bg-[#F8FAFC] p-3 border border-slate-100">
            <p className="text-[11px] font-medium text-slate-500">Avg. Match Time</p>
            <p className="mt-0.5 text-base font-bold text-[#1E293B]">4.2 min</p>
          </div>
          <div className="rounded-xl bg-[#F8FAFC] p-3 border border-slate-100">
            <p className="text-[11px] font-medium text-slate-500">Priority Group</p>
            <p className="mt-0.5 text-base font-bold text-[#C62828]">O- Negative</p>
          </div>
          <div className="rounded-xl bg-[#F8FAFC] p-3 border border-slate-100">
            <p className="text-[11px] font-medium text-slate-500">AI Forecast</p>
            <p className="mt-0.5 text-base font-bold text-[#16A34A]">Active</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AuthSplitIllustration() {
  return (
    <div className="w-full max-w-md rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-xs">
      <svg
        viewBox="0 0 360 180"
        className="w-full h-auto"
        role="img"
        aria-label="Blood donation heart and pulse illustration"
      >
        {/* Pulse line */}
        <path
          d="M20 95 H95 L115 55 L138 135 L160 72 L178 95 H230"
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          opacity="0.9"
        />
        {/* Blood drop badge */}
        <circle cx="285" cy="90" r="46" fill="#FFFFFF" fillOpacity="0.16" />
        <circle cx="285" cy="90" r="34" fill="#FFFFFF" />
        <path
          d="M285 68 C285 68 271 83.5 271 93 A14 14 0 0 0 299 93 C299 83.5 285 68 285 68 Z"
          fill="#C62828"
        />
        <path
          d="M285 87 V97 M280 92 H290"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
