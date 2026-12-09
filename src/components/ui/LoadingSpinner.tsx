import React from "react";

export function LoadingSpinner({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 gap-3">
      <div className="h-8 w-8 animate-spin rounded-full border-3 border-slate-200 border-t-[#C62828]" />
      <p className="text-sm font-medium text-slate-500">{label}</p>
    </div>
  );
}
