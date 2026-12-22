import React from "react";
import { cn } from "./cn";

const BASE_CONTROL_CLASSES =
  "w-full rounded-lg border border-[#DFDAD0] bg-white px-3 py-2 text-sm text-[#121417] focus:border-[#176B4E] focus:outline-none focus:ring-1 focus:ring-[#176B4E]/30";

export interface FormFieldProps {
  id: string;
  label: string;
  children: React.ReactNode;
  labelRight?: React.ReactNode;
  className?: string;
  monoLabel?: boolean;
}

export function FormField({
  id,
  label,
  children,
  labelRight,
  className,
  monoLabel = false,
}: FormFieldProps) {
  return (
    <div className={className}>
      <div className="mb-1 flex items-center justify-between gap-2">
        <label
          htmlFor={id}
          className={cn(
            "block font-semibold",
            monoLabel
              ? "font-mono-tech text-xs uppercase tracking-wider text-[#5A606A]"
              : "text-xs text-[#121417]"
          )}
        >
          {label}
        </label>
        {labelRight}
      </div>
      {children}
    </div>
  );
}

export function TextInput({
  className,
  ...rest
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(BASE_CONTROL_CLASSES, className)} {...rest} />;
}

export function SelectInput({
  className,
  children,
  ...rest
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(BASE_CONTROL_CLASSES, className)} {...rest}>
      {children}
    </select>
  );
}

export function TextArea({
  className,
  ...rest
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea className={cn(BASE_CONTROL_CLASSES, className)} {...rest} />
  );
}
