import React from "react";
import { AlertCircle, CheckCircle2, Info, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

type AlertVariant = "success" | "warning" | "danger" | "info";

interface AlertProps {
  variant?: AlertVariant;
  title?: string;
  description: string;
  className?: string;
  onDismiss?: () => void;
}

const styles: Record<AlertVariant, { bg: string; icon: React.ReactNode }> = {
  success: {
    bg: "border-green-200 bg-green-50 text-green-900",
    icon: <CheckCircle2 className="h-5 w-5 text-[#16A34A] shrink-0" />,
  },
  warning: {
    bg: "border-amber-200 bg-amber-50 text-amber-900",
    icon: <AlertTriangle className="h-5 w-5 text-[#F59E0B] shrink-0" />,
  },
  danger: {
    bg: "border-red-200 bg-red-50 text-red-900",
    icon: <AlertCircle className="h-5 w-5 text-[#DC2626] shrink-0" />,
  },
  info: {
    bg: "border-sky-200 bg-sky-50 text-sky-900",
    icon: <Info className="h-5 w-5 text-sky-600 shrink-0" />,
  },
};

export function Alert({
  variant = "info",
  title,
  description,
  className,
  onDismiss,
}: AlertProps) {
  const s = styles[variant];
  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-3 rounded-xl border p-4 text-sm",
        s.bg,
        className
      )}
    >
      {s.icon}
      <div className="flex-1">
        {title && <p className="font-semibold mb-0.5">{title}</p>}
        <p className="opacity-90">{description}</p>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="text-xs font-medium underline opacity-70 hover:opacity-100 cursor-pointer"
        >
          Dismiss
        </button>
      )}
    </div>
  );
}
