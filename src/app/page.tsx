import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  FileSpreadsheet,
  Layers,
  Shield,
  Sliders,
} from "lucide-react";
import { InstantPriceCalculator } from "@/components/storefront/InstantPriceCalculator";
import { WorkGallery } from "@/components/storefront/WorkGallery";
import {
  getCachedActiveProducts,
  getCachedDivisions,
  getCachedGalleryItems,
} from "@/lib/data/catalog-cache";

export const revalidate = 60;

export default async function HomePage() {
  const [divisions, products, galleryItems] = await Promise.all([
    getCachedDivisions(),
    getCachedActiveProducts(),
    getCachedGalleryItems(),
  ]);

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-[#DFDAD0] bg-[#121417] text-[#F5F2EB]">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-20">
          <div className="lg:col-span-7">
            <span className="font-mono-tech inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs uppercase tracking-widest text-[#F07B52]">
              Custom Print · Instant Pricing · Fast Dispatch
            </span>
            <h1 className="font-display mt-5 text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
              Custom print, configured to the millimeter.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#B6BCC6] sm:text-lg">
              Design labels, event bibs, MTB boards, stamps, trophies, and
              laser-cut hardware directly in your browser — with instant volume
              discounts, live online proofing, and press-ready production.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#calculator"
                className="inline-flex items-center gap-2 rounded-lg bg-[#B83B14] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#9D3110]"
              >
                Calculate Instant Price
                <ArrowRight className="h-4 w-4" />
              </a>
              <Link
                href="/configure/tyvek-marathon-bibs"
                className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/5 px-5 py-3 text-sm font-semibold text-[#F5F2EB] transition hover:bg-white/10"
              >
                Open Design Studio
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5 lg:col-span-5">
            {[
              {
                label: "Product Ranges",
                val: "06",
                desc: "Labels, Bibs, MTB, Stamps, Trophies, Laser",
              },
              {
                label: "Print Resolution",
                val: "600 DPI",
                desc: "Crisp vector & full-bleed press quality",
              },
              {
                label: "Bulk Personalization",
                val: "CSV Sync",
                desc: "Auto-merge names & race numbers per unit",
              },
              {
                label: "Proof Approval",
                val: "Online",
                desc: "Review & sign off proofs before press",
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="flex flex-col justify-between rounded-xl border border-white/12 bg-white/5 p-4"
              >
                <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#98A0AB]">
                  {stat.label}
                </span>
                <span className="font-display mt-3 text-2xl font-bold text-white sm:text-3xl">
                  {stat.val}
                </span>
                <span className="mt-1.5 text-xs leading-snug text-[#B6BCC6]">
                  {stat.desc}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6-Division Equal-Weight Product Hub (§ 12 Required Surface) */}
      <section id="divisions" className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono-tech text-xs uppercase tracking-widest text-[#176B4E]">
              Custom Product Catalogue
            </p>
            <h2 className="font-display mt-1 text-3xl font-bold tracking-tight">
              Explore our six print studios.
            </h2>
          </div>
          <p className="max-w-md text-sm text-[#5A606A]">
            Configure exact dimensions, choose durable materials and finishes,
            and design artwork straight in your browser.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {divisions.map((div, index) => {
            const firstProd = products.find((p) => p.divisionSlug === div.slug);
            return (
              <Link
                key={div.slug}
                href={`/divisions/${div.slug}`}
                className="group flex flex-col justify-between rounded-xl border border-[#DFDAD0] bg-white p-5 transition hover:-translate-y-0.5 hover:border-[#121417] hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tech text-xs font-semibold text-[#5A606A]">
                      0{index + 1}
                    </span>
                    <span className="font-mono-tech rounded bg-[#F5F2EB] px-2.5 py-1 text-[11px] font-semibold text-[#176B4E]">
                      {div.badge}
                    </span>
                  </div>
                  <h3 className="font-display mt-4 text-xl font-bold text-[#121417] group-hover:text-[#B83B14] transition-colors">
                    {div.name}
                  </h3>
                  <p className="mt-1 text-sm font-medium text-[#121417]/80">
                    {div.tagline}
                  </p>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#5A606A]">
                    {div.description}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#DFDAD0] pt-3.5 text-xs font-semibold">
                  <span className="text-[#121417]">
                    {firstProd
                      ? `From £${firstProd.baseUnitCost.toFixed(2)}/unit base`
                      : "Explore range"}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#176B4E] group-hover:translate-x-0.5 transition-transform">
                    Configure & Design
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Instant Live Price Calculator (§ 05 & § 12 Required Surface) */}
      <section
        id="calculator"
        className="border-y border-[#DFDAD0] bg-[#EAE5DB]/55 py-14"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <InstantPriceCalculator divisions={divisions} products={products} />
        </div>
      </section>

      {/* Workflow Architecture Strip */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Sliders,
              title: "1. Dynamic Sizing",
              desc: "Set exact mm dimensions, stock, and hardware with live VAT-inclusive pricing.",
            },
            {
              icon: Layers,
              title: "2. Locked Print Zones",
              desc: "Edit text/logos strictly inside safe margins or upload pre-flighted PDF/SVG/AI/PNG.",
            },
            {
              icon: FileSpreadsheet,
              title: "3. Server CSV Merge",
              desc: "Upload athlete/rider CSVs for automatic shrink-to-fit variable output per row.",
            },
            {
              icon: FileCheck2,
              title: "4. Proof Gate to Press",
              desc: "Versioned proofs (v1, v2) lock production files until signed off by the customer.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-xl border border-[#DFDAD0] bg-white p-5"
              >
                <Icon className="h-5 w-5 text-[#176B4E]" />
                <h3 className="font-display mt-3 text-base font-bold">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#5A606A]">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Gallery of Real Work (§ 12 Required Surface) */}
      <section
        id="gallery"
        className="border-t border-[#DFDAD0] bg-white py-14"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono-tech text-xs uppercase tracking-widest text-[#B83B14]">
                Production Archive Showcase
              </p>
              <h2 className="font-display mt-1 text-3xl font-bold tracking-tight">
                Live examples of real print work.
              </h2>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#5A606A]">
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#176B4E]" />
                Bleed verified
              </span>
              <span className="inline-flex items-center gap-1">
                <Shield className="h-3.5 w-3.5 text-[#176B4E]" />
                One-click reorder ready
              </span>
            </div>
          </div>

          <WorkGallery divisions={divisions} items={galleryItems} />
        </div>
      </section>
    </div>
  );
}
