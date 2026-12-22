import React from "react";
import { cn } from "./cn";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: "none" | "sm" | "md" | "lg";
  interactive?: boolean;
}

const PADDING_MAP = {
  none: "",
  sm: "p-4",
  md: "p-5",
  lg: "p-6 sm:p-8",
};

export function Card({
  padding = "md",
  interactive = false,
  className,
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-xl border border-[#DFDAD0] bg-white",
        PADDING_MAP[padding],
        interactive &&
          "transition hover:-translate-y-0.5 hover:border-[#121417] hover:shadow-md",
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

export interface WorkspaceBannerProps {
  eyebrow: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

export function WorkspaceBanner({
  eyebrow,
  title,
  subtitle,
  actions,
  className,
}: WorkspaceBannerProps) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-start justify-between gap-4 rounded-xl border border-[#DFDAD0] bg-[#121417] p-6 text-[#F5F2EB]",
        className
      )}
    >
      <div>
        <div className="font-mono-tech flex items-center gap-1.5 text-xs uppercase tracking-widest text-[#F07B52]">
          {eyebrow}
        </div>
        <h1 className="font-display mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 text-xs text-[#A5AAB2] sm:text-sm">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap gap-2.5">{actions}</div>}
    </div>
  );
}

export interface StatCardProps {
  label: string;
  value: React.ReactNode;
  subtext?: string;
  tone?: "default" | "forest" | "signal";
  surface?: "light" | "dark";
}

export function StatCard({
  label,
  value,
  subtext,
  tone = "default",
  surface = "light",
}: StatCardProps) {
  const valueTone =
    surface === "dark"
      ? tone === "signal"
        ? "text-[#F07B52]"
        : tone === "forest"
          ? "text-[#34D399]"
          : "text-white"
      : tone === "signal"
        ? "text-[#B83B14]"
        : tone === "forest"
          ? "text-[#176B4E]"
          : "text-[#121417]";

  if (surface === "dark") {
    return (
      <div className="rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-center">
        <p className="font-mono-tech text-[10px] uppercase text-[#A5AAB2]">
          {label}
        </p>
        <p className={cn("font-display text-xl font-bold", valueTone)}>
          {value}
        </p>
      </div>
    );
  }

  return (
    <Card padding="sm">
      <p className="font-mono-tech text-[11px] uppercase text-[#5A606A]">
        {label}
      </p>
      <p className={cn("font-display mt-1 text-2xl font-bold", valueTone)}>
        {value}
      </p>
      {subtext && (
        <p
          className={cn(
            "font-mono-tech text-[11px]",
            tone === "forest" ? "text-[#176B4E]" : "text-[#5A606A]"
          )}
        >
          {subtext}
        </p>
      )}
    </Card>
  );
}
