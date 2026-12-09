import React from "react";
import { cn } from "@/lib/utils";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  rightElement?: React.ReactNode;
}

export function Input({
  label,
  error,
  hint,
  leftIcon,
  rightElement,
  className,
  id,
  ...props
}: InputProps) {
  const inputId = id || props.name;
  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="mb-1.5 block text-sm font-medium text-[#1E293B]"
        >
          {label}
          {props.required && <span className="ml-1 text-[#C62828]">*</span>}
        </label>
      )}
      <div className="relative flex items-center">
        {leftIcon && (
          <div className="pointer-events-none absolute left-3.5 text-slate-400">
            {leftIcon}
          </div>
        )}
        <input
          id={inputId}
          className={cn(
            "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#1E293B] placeholder:text-slate-400 transition-colors focus:border-[#C62828] focus:outline-none focus:ring-2 focus:ring-[#C62828]/15 disabled:bg-slate-50 disabled:text-slate-500",
            leftIcon ? "pl-10" : "",
            rightElement ? "pr-10" : "",
            error ? "border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/15" : "",
            className
          )}
          {...props}
        />
        {rightElement && (
          <div className="absolute right-3 flex items-center">{rightElement}</div>
        )}
      </div>
      {error && <p className="mt-1.5 text-xs font-medium text-[#DC2626]">{error}</p>}
      {hint && !error && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
