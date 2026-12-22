import type { LucideIcon } from "lucide-react";
import React from "react";
import { Card } from "./Card";
import { cn } from "./cn";

export interface TabOption<T extends string> {
  id: T;
  label: string;
  icon?: LucideIcon;
}

interface TabGroupProps<T extends string> {
  tabs: TabOption<T>[];
  activeId: T;
  onChange: (id: T) => void;
  variant?: "underline" | "segmented";
  className?: string;
}

export function TabGroup<T extends string>({
  tabs,
  activeId,
  onChange,
  variant = "underline",
  className,
}: TabGroupProps<T>) {
  if (variant === "segmented") {
    return (
      <div
        role="tablist"
        className={cn(
          "grid rounded-t-xl border-b border-[#DFDAD0] bg-[#F5F2EB]/60 p-1",
          tabs.length === 3 ? "grid-cols-3" : "grid-cols-2",
          className
        )}
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = tab.id === activeId;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(tab.id)}
              className={cn(
                "flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-[#176B4E]",
                active
                  ? "bg-white text-[#121417] shadow-xs"
                  : "text-[#5A606A] hover:text-[#121417]"
              )}
            >
              {Icon && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
              {tab.label}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="tablist"
      className={cn(
        "flex flex-wrap gap-2 border-b border-[#DFDAD0] pb-3",
        className
      )}
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const active = tab.id === activeId;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-[#176B4E]",
              active
                ? "bg-[#121417] text-white"
                : "border border-[#DFDAD0] bg-white text-[#5A606A] hover:text-[#121417]"
            )}
          >
            {Icon && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <Card padding="lg" className={cn("p-10 text-center", className)}>
      <p className="font-display text-lg font-bold text-[#121417]">{title}</p>
      {description && (
        <p className="mt-1 text-sm text-[#5A606A]">{description}</p>
      )}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </Card>
  );
}
