import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, FileSpreadsheet, Layers } from "lucide-react";
import { WorkGallery } from "@/components/storefront/WorkGallery";
import {
  getCachedActiveProducts,
  getCachedDivisions,
  getCachedGalleryItems,
} from "@/lib/data/catalog-cache";
import { SEED_DIVISIONS } from "@/lib/domain/seed-catalog";

export const revalidate = 60;

export function generateStaticParams() {
  return SEED_DIVISIONS.map((d) => ({ slug: d.slug }));
}

export default async function DivisionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [divisions, products, galleryItems] = await Promise.all([
    getCachedDivisions(),
    getCachedActiveProducts(),
    getCachedGalleryItems(slug),
  ]);

  const division = divisions.find((d) => d.slug === slug);
  if (!division) {
    notFound();
  }

  const divProducts = products.filter((p) => p.divisionSlug === slug);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5A606A] hover:text-[#121417]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to All Products
      </Link>

      <div className="mt-6 rounded-xl border border-[#DFDAD0] bg-[#121417] p-6 text-[#F5F2EB] sm:p-8">
        <span className="font-mono-tech rounded bg-[#176B4E] px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-white">
          {division.badge}
        </span>
        <h1 className="font-display mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
          {division.name}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#B6BCC6] sm:text-base">
          {division.description}
        </p>
      </div>

      <h2 className="font-display mt-10 text-xl font-bold">
        Configurable Products
      </h2>
      <div className="mt-4 grid gap-5 md:grid-cols-2">
        {divProducts.map((p) => (
          <div
            key={p.id}
            className="flex flex-col justify-between rounded-xl border border-[#DFDAD0] bg-white p-6"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-xl font-bold text-[#121417]">
                  {p.name}
                </h3>
                <span className="font-mono-tech rounded bg-[#F5F2EB] px-2 py-1 text-xs font-semibold text-[#121417]">
                  {p.dpi} DPI
                </span>
              </div>
              <p className="mt-2 text-sm text-[#5A606A]">{p.summary}</p>

              <div className="font-mono-tech mt-4 grid grid-cols-2 gap-2 rounded-lg border border-[#DFDAD0] bg-[#F5F2EB]/60 p-3 text-xs">
                <div>
                  SIZE RANGE: {p.minWidthMm}–{p.maxWidthMm} × {p.minHeightMm}–
                  {p.maxHeightMm} mm
                </div>
                <div>
                  BLEED / SAFE: {p.bleedMm}mm / {p.safeMarginMm}mm
                </div>
                <div>
                  MIN QTY: {p.minQty} units
                </div>
                <div className="flex items-center gap-1">
                  {p.supportsCsvMerge ? (
                    <>
                      <FileSpreadsheet className="h-3.5 w-3.5 text-[#176B4E]" />
                      CSV MERGE SUPPORTED
                    </>
                  ) : (
                    <>
                      <Layers className="h-3.5 w-3.5 text-[#5A606A]" />
                      SINGLE / BULK ARTWORK
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-[#DFDAD0] pt-4">
              <div className="text-xs text-[#5A606A]">
                {p.materials.length} materials · {p.finishes.length} finishes
              </div>
              <Link
                href={`/configure/${p.slug}`}
                className="inline-flex items-center gap-2 rounded-lg bg-[#B83B14] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#9D3110]"
              >
                Configure & Design
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        ))}
      </div>

      {galleryItems.length > 0 && (
        <div className="mt-14">
          <h2 className="font-display mb-5 text-xl font-bold">
            Recent Production Runs in {division.name}
          </h2>
          <WorkGallery divisions={[division]} items={galleryItems} />
        </div>
      )}
    </div>
  );
}
