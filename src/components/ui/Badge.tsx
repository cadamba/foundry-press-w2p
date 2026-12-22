import React from "react";
import { cn } from "./cn";

export type BadgeTone =
  | "neutral"
  | "bone"
  | "forest"
  | "signal"
  | "dark"
  | "warning"
  | "danger";

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "border border-[#DFDAD0] bg-white text-[#121417]",
  bone: "bg-[#F5F2EB] text-[#176B4E]",
  forest: "bg-[#176B4E]/15 text-[#176B4E]",
  signal: "bg-[#B83B14]/15 text-[#B83B14]",
  dark: "bg-[#121417] text-[#F5F2EB]",
  warning: "bg-amber-100 text-amber-800",
  danger: "bg-red-100 text-red-700",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

export function Badge({
  tone = "bone",
  className,
  children,
  ...rest
}: BadgeProps) {
  return (
    <span
      className={cn(
        "font-mono-tech inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold",
        TONE_CLASSES[tone],
        className
      )}
      {...rest}
    >
      {children}
    </span>
  );
}
