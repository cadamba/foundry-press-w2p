import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center justify-center px-4 py-24 text-center sm:px-6">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#121417] text-[#F5F2EB]">
        <Printer className="h-6 w-6 text-[#D65127]" />
      </div>
      <p className="font-mono-tech mt-5 text-xs font-semibold uppercase tracking-widest text-[#176B4E]">
        404 · Route Not Found
      </p>
      <h1 className="font-display mt-2 text-3xl font-bold tracking-tight">
        This print job doesn&apos;t exist.
      </h1>
      <p className="mt-2 max-w-md text-sm text-[#5A606A]">
        The product or workspace you requested may have moved or been archived.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-lg bg-[#B83B14] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#9D3110]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Storefront
        </Link>
        <Link
          href="/dashboard"
          className="rounded-lg border border-[#DFDAD0] bg-white px-5 py-2.5 text-sm font-semibold text-[#121417] hover:border-[#121417]"
        >
          Customer Dashboard
        </Link>
      </div>
    </div>
  );
}
