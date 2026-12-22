import Link, { LinkProps } from "next/link";
import React from "react";
import { cn } from "./cn";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "dark"
  | "outline"
  | "subtle"
  | "outline-signal"
  | "ghost"
  | "dark-outline"
  | "danger-ghost";

export type ButtonSize = "xs" | "sm" | "md" | "lg";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[#B83B14] text-white shadow-xs hover:bg-[#9D3110] border border-transparent",
  secondary:
    "bg-[#176B4E] text-white shadow-xs hover:bg-[#12563E] border border-transparent",
  dark: "bg-[#121417] text-white hover:bg-[#23272D] border border-transparent",
  outline:
    "border border-[#DFDAD0] bg-white text-[#121417] hover:border-[#121417]",
  subtle:
    "border border-[#DFDAD0] bg-[#F5F2EB] text-[#121417] hover:border-[#121417]",
  "outline-signal":
    "border border-[#B83B14] bg-white text-[#B83B14] hover:bg-[#B83B14]/10",
  ghost:
    "border border-transparent text-[#5A606A] hover:bg-[#EAE5DB] hover:text-[#121417]",
  "dark-outline":
    "border border-white/20 bg-white/5 text-[#F5F2EB] hover:bg-white/10",
  "danger-ghost":
    "border border-transparent text-[#5A606A] hover:bg-red-50 hover:text-red-700",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  xs: "rounded-md px-2.5 py-1 text-xs",
  sm: "rounded-lg px-3 py-1.5 text-xs",
  md: "rounded-lg px-4 py-2.5 text-sm",
  lg: "rounded-lg px-5 py-3 text-sm",
};

export function buttonClassName({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
} = {}): string {
  return cn(
    "inline-flex items-center justify-center gap-1.5 font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176B4E] disabled:pointer-events-none disabled:opacity-60 cursor-pointer",
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    fullWidth && "w-full",
    className
  );
}

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

export function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  type = "button",
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClassName({ variant, size, fullWidth, className })}
      {...rest}
    >
      {children}
    </button>
  );
}

export interface ButtonLinkProps extends LinkProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
  children: React.ReactNode;
  title?: string;
  "aria-label"?: string;
}

export function ButtonLink({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className,
  children,
  ...rest
}: ButtonLinkProps) {
  return (
    <Link
      className={buttonClassName({ variant, size, fullWidth, className })}
      {...rest}
    >
      {children}
    </Link>
  );
}
