import React from "react";
import { cn } from "@/lib/utils";

interface SelectOption {
  label: string;
  value: string;
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: SelectOption[];
  placeholder?: string;
}

export function Select({
  label,
  error,
  options,
  placeholder,
  className,
  id,
  ...props
}: SelectProps) {
  const selectId = id || props.name;
  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={selectId}
          className="mb-1.5 block text-sm font-medium text-[#1E293B]"
        >
          {label}
          {props.required && <span className="ml-1 text-[#C62828]">*</span>}
        </label>
      )}
      <select
        id={selectId}
        className={cn(
          "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#1E293B] transition-colors focus:border-[#C62828] focus:outline-none focus:ring-2 focus:ring-[#C62828]/15 disabled:bg-slate-50 disabled:text-slate-500",
          error ? "border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/15" : "",
          className
        )}
        {...props}
      >
        {placeholder && (
          <option value="">{placeholder}</option>
        )}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && <p className="mt-1.5 text-xs font-medium text-[#DC2626]">{error}</p>}
    </div>
  );
}
