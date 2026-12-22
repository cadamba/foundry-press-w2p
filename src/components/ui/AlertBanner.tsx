import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import React from "react";
import { cn } from "./cn";

export type AlertTone = "success" | "error" | "info";

export interface AlertBannerProps {
  tone: AlertTone;
  children: React.ReactNode;
  className?: string;
}

const ALERT_STYLES: Record<AlertTone, string> = {
  success: "border-[#176B4E]/40 bg-[#176B4E]/10 text-[#176B4E]",
  error: "border-red-300 bg-red-50 text-red-800",
  info: "border-[#DFDAD0] bg-white text-[#121417]",
};

export function AlertBanner({ tone, children, className }: AlertBannerProps) {
  const Icon =
    tone === "success" ? CheckCircle2 : tone === "error" ? AlertCircle : Info;

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-center gap-2 rounded-lg border px-4 py-3 text-sm",
        ALERT_STYLES[tone],
        className
      )}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="flex-1">{children}</div>
    </div>
  );
}
