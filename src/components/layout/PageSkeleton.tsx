interface PageSkeletonProps {
  variant: "storefront" | "division" | "designer" | "dashboard" | "admin";
}

function PulseBlock({ className }: { className: string }) {
  return <div className={`animate-pulse rounded-xl bg-[#EAE5DB] ${className}`} />;
}

/**
 * Consistent industrial route-transition skeleton matching Foundry Press layouts
 * so App Router navigation swaps cleanly on first frame instead of appearing frozen.
 */
export function PageSkeleton({ variant }: PageSkeletonProps) {
  if (variant === "designer") {
    return (
      <div
        className="mx-auto max-w-7xl px-4 py-8 sm:px-6"
        aria-busy="true"
        aria-label="Loading Print Designer"
      >
        <PulseBlock className="h-4 w-40 rounded-md" />
        <div className="mt-4 rounded-xl border border-[#DFDAD0] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-2">
              <PulseBlock className="h-4 w-32 rounded-md" />
              <PulseBlock className="h-8 w-72 rounded-lg" />
            </div>
            <PulseBlock className="h-10 w-44 rounded-lg" />
          </div>
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <PulseBlock className="h-[440px] lg:col-span-7" />
            <div className="space-y-4 lg:col-span-5">
              <PulseBlock className="h-11 w-full" />
              <PulseBlock className="h-52 w-full" />
              <PulseBlock className="h-36 w-full" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (variant === "division") {
    return (
      <div
        className="mx-auto max-w-7xl px-4 py-10 sm:px-6"
        aria-busy="true"
        aria-label="Loading Product Division"
      >
        <PulseBlock className="h-4 w-36 rounded-md" />
        <div className="mt-6 rounded-xl bg-[#121417]/90 p-6 sm:p-8">
          <div className="h-5 w-32 animate-pulse rounded bg-white/15" />
          <div className="mt-4 h-9 w-72 animate-pulse rounded-lg bg-white/20" />
          <div className="mt-3 h-4 w-full max-w-xl animate-pulse rounded bg-white/10" />
        </div>
        <PulseBlock className="mt-10 h-6 w-48 rounded-md" />
        <div className="mt-4 grid gap-5 md:grid-cols-2">
          <PulseBlock className="h-64 w-full border border-[#DFDAD0] bg-white/70" />
          <PulseBlock className="h-64 w-full border border-[#DFDAD0] bg-white/70" />
        </div>
      </div>
    );
  }

  if (variant === "dashboard" || variant === "admin") {
    return (
      <div
        className="mx-auto max-w-7xl px-4 py-10 sm:px-6"
        aria-busy="true"
        aria-label="Loading Portal"
      >
        <div className="rounded-xl bg-[#121417]/90 p-6 sm:p-8">
          <div className="h-4 w-36 animate-pulse rounded bg-white/15" />
          <div className="mt-3 h-8 w-80 animate-pulse rounded-lg bg-white/20" />
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-4">
          <PulseBlock className="h-24" />
          <PulseBlock className="h-24" />
          <PulseBlock className="h-24" />
          <PulseBlock className="h-24" />
        </div>
        <div className="mt-6 space-y-4">
          <PulseBlock className="h-44" />
          <PulseBlock className="h-44" />
        </div>
      </div>
    );
  }

  return (
    <div
      className="mx-auto max-w-7xl px-4 py-10 sm:px-6"
      aria-busy="true"
      aria-label="Loading Storefront"
    >
      <PulseBlock className="h-72 w-full" />
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <PulseBlock className="h-48" />
        <PulseBlock className="h-48" />
        <PulseBlock className="h-48" />
      </div>
    </div>
  );
}
