"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-24 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-100 text-red-700">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h2 className="font-display mt-4 text-2xl font-bold">
        Something went wrong
      </h2>
      <p className="mt-2 text-sm text-[#5A606A]">
        {error.message || "An unexpected error occurred while rendering this page."}
      </p>
      <Button type="button" onClick={reset} variant="dark" size="md" className="mt-6 px-5">
        <RotateCcw className="h-4 w-4" />
        Try Again
      </Button>
    </div>
  );
}
