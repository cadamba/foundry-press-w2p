"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Calculator, Sparkles, Tag } from "lucide-react";
import { calculatePricing, normalizeConfig } from "@/lib/domain/pricing";
import { Division, ProductConfig, ProductDefinition } from "@/lib/domain/types";

interface InstantPriceCalculatorProps {
  divisions: Division[];
  products: ProductDefinition[];
}

export function InstantPriceCalculator({
  divisions,
  products,
}: InstantPriceCalculatorProps) {
  const [selectedProductId, setSelectedProductId] = useState(
    products[0]?.id ?? ""
  );

  const product =
    products.find((p) => p.id === selectedProductId) ?? products[0];

  const [config, setConfig] = useState<ProductConfig>(() =>
    normalizeConfig(product, {})
  );

  function selectProduct(nextId: string) {
    const next = products.find((p) => p.id === nextId);
    if (!next) return;
    setSelectedProductId(nextId);
    setConfig(normalizeConfig(next, {}));
  }

  const normalized = useMemo(
    () => normalizeConfig(product, config),
    [product, config]
  );

  const pricing = useMemo(
    () => calculatePricing(product, normalized),
    [product, normalized]
  );

  const designerHref = `/configure/${product.slug}?w=${normalized.widthMm}&h=${normalized.heightMm}&orient=${normalized.orientation}&mat=${normalized.materialId}&fin=${normalized.finishId}&qty=${normalized.quantity}`;

  return (
    <div className="rounded-xl border border-[#DFDAD0] bg-white shadow-sm">
      <div className="border-b border-[#DFDAD0] bg-[#121417] px-5 py-4 text-[#F5F2EB] sm:px-6 rounded-t-xl flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Calculator className="h-5 w-5 text-[#F07B52]" />
          <div>
            <h2 className="font-display text-lg font-bold tracking-tight">
              Instant Price Calculator
            </h2>
            <p className="text-xs text-[#A5AAB2]">
              Live per-unit pricing with automatic volume discounts and VAT totals.
            </p>
          </div>
        </div>
        <span className="font-mono-tech rounded bg-white/10 px-2.5 py-1 text-[11px] uppercase tracking-wider text-[#F5F2EB]">
          {product.dpi} DPI · {product.bleedMm}mm Bleed
        </span>
      </div>

      <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-12">
        {/* Left: Parameters */}
        <div className="space-y-5 lg:col-span-7">
          <div>
            <label
              htmlFor="calc-product"
              className="font-mono-tech mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#5A606A]"
            >
              1. Select Product
            </label>
            <select
              id="calc-product"
              value={product.id}
              onChange={(e) => selectProduct(e.target.value)}
              className="w-full rounded-lg border border-[#DFDAD0] bg-[#F5F2EB]/60 px-3.5 py-2.5 text-sm font-semibold text-[#121417] focus:border-[#176B4E] focus:outline-none"
            >
              {divisions.map((div) => {
                const divProds = products.filter(
                  (p) => p.divisionSlug === div.slug
                );
                if (divProds.length === 0) return null;
                return (
                  <optgroup key={div.slug} label={div.name}>
                    {divProds.map((p) => (
                      <option key={p.id} value={p.id}>
                        {div.name} — {p.name}
                      </option>
                    ))}
                  </optgroup>
                );
              })}
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="calc-width"
                className="font-mono-tech mb-1 block text-xs uppercase tracking-wider text-[#5A606A]"
              >
                Width ({product.minWidthMm}–{product.maxWidthMm} mm)
              </label>
              <input
                id="calc-width"
                type="number"
                min={product.minWidthMm}
                max={product.maxWidthMm}
                value={config.widthMm}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    widthMm: Number(e.target.value) || product.minWidthMm,
                  }))
                }
                className="font-mono-tech w-full rounded-lg border border-[#DFDAD0] px-3 py-2 text-sm font-medium focus:border-[#176B4E] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="calc-height"
                className="font-mono-tech mb-1 block text-xs uppercase tracking-wider text-[#5A606A]"
              >
                Height ({product.minHeightMm}–{product.maxHeightMm} mm)
              </label>
              <input
                id="calc-height"
                type="number"
                min={product.minHeightMm}
                max={product.maxHeightMm}
                value={config.heightMm}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    heightMm: Number(e.target.value) || product.minHeightMm,
                  }))
                }
                className="font-mono-tech w-full rounded-lg border border-[#DFDAD0] px-3 py-2 text-sm font-medium focus:border-[#176B4E] focus:outline-none"
              />
            </div>

            <div>
              <span
                id="calc-orientation-label"
                className="font-mono-tech mb-1 block text-xs uppercase tracking-wider text-[#5A606A]"
              >
                Orientation
              </span>
              <div
                role="group"
                aria-labelledby="calc-orientation-label"
                className="flex rounded-lg border border-[#DFDAD0] p-0.5 bg-[#F5F2EB]/60"
              >
                {(["landscape", "portrait"] as const).map((o) => (
                  <button
                    key={o}
                    type="button"
                    disabled={!product.allowOrientationFlip && o === "portrait"}
                    onClick={() =>
                      setConfig((prev) => ({ ...prev, orientation: o }))
                    }
                    className={`flex-1 rounded-md py-1.5 text-xs font-semibold capitalize transition ${
                      normalized.orientation === o
                        ? "bg-[#121417] text-white"
                        : "text-[#5A606A] hover:text-[#121417] disabled:opacity-40"
                    }`}
                  >
                    {o}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="calc-material"
                className="font-mono-tech mb-1.5 block text-xs uppercase tracking-wider text-[#5A606A]"
              >
                Material Stock
              </label>
              <select
                id="calc-material"
                value={normalized.materialId}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, materialId: e.target.value }))
                }
                className="w-full rounded-lg border border-[#DFDAD0] bg-white px-3 py-2.5 text-sm font-medium focus:border-[#176B4E] focus:outline-none"
              >
                {product.materials.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} (×{m.priceMultiplier.toFixed(2)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="calc-finish"
                className="font-mono-tech mb-1.5 block text-xs uppercase tracking-wider text-[#5A606A]"
              >
                Finish / Hardware
              </label>
              <select
                id="calc-finish"
                value={normalized.finishId}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, finishId: e.target.value }))
                }
                className="w-full rounded-lg border border-[#DFDAD0] bg-white px-3 py-2.5 text-sm font-medium focus:border-[#176B4E] focus:outline-none"
              >
                {product.finishes.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} (+£{f.unitAddon.toFixed(2)}/ea)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="calc-quantity"
                className="font-mono-tech text-xs uppercase tracking-wider text-[#5A606A]"
              >
                Quantity & Volume Tiers
              </label>
              <span className="font-mono-tech text-xs font-semibold text-[#176B4E]">
                {pricing.tierLabel} · -{pricing.discountPercent}%
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                id="calc-quantity"
                type="number"
                min={product.minQty}
                max={product.maxQty}
                value={config.quantity}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    quantity: Number(e.target.value) || product.minQty,
                  }))
                }
                className="font-mono-tech w-28 rounded-lg border border-[#DFDAD0] px-3 py-2 text-sm font-bold focus:border-[#176B4E] focus:outline-none"
              />
              {[25, 50, 100, 250, 500].map((qtyPreset) => (
                <button
                  key={qtyPreset}
                  type="button"
                  onClick={() =>
                    setConfig((prev) => ({ ...prev, quantity: qtyPreset }))
                  }
                  className={`font-mono-tech rounded-md border px-3 py-1.5 text-xs font-semibold transition ${
                    normalized.quantity === qtyPreset
                      ? "border-[#176B4E] bg-[#176B4E] text-white"
                      : "border-[#DFDAD0] bg-[#F5F2EB]/60 text-[#121417] hover:border-[#121417]"
                  }`}
                >
                  {qtyPreset}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Live Breakdown */}
        <div className="flex flex-col justify-between rounded-xl border border-[#DFDAD0] bg-[#F5F2EB]/65 p-5 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between border-b border-[#DFDAD0] pb-3">
              <span className="font-mono-tech text-xs uppercase tracking-wider text-[#5A606A]">
                Live Quote Summary
              </span>
              <span className="font-mono-tech rounded bg-[#176B4E]/15 px-2 py-0.5 text-xs font-semibold text-[#176B4E]">
                {pricing.effectiveWidthMm}×{pricing.effectiveHeightMm} mm
              </span>
            </div>

            <div className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-[#5A606A]">Discounted Unit (Ex-VAT)</span>
                <span className="font-mono-tech font-semibold">
                  £{pricing.discountedUnitPriceExVat.toFixed(2)} / unit
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5A606A]">Pre-press Setup Fee</span>
                <span className="font-mono-tech font-medium">
                  £{pricing.setupFeeExVat.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5A606A]">Subtotal (Ex-VAT)</span>
                <span className="font-mono-tech font-medium">
                  £{pricing.subtotalExVat.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5A606A]">
                  VAT ({Math.round(pricing.vatRate * 100)}%)
                </span>
                <span className="font-mono-tech font-medium">
                  £{pricing.vatAmount.toFixed(2)}
                </span>
              </div>
              <div className="flex items-baseline justify-between border-t border-[#DFDAD0] pt-3">
                <span className="font-display text-base font-bold">
                  Total Inc. VAT
                </span>
                <span className="font-mono-tech text-2xl font-bold text-[#121417]">
                  £{pricing.totalIncVat.toFixed(2)}
                </span>
              </div>
              <p className="font-mono-tech text-right text-[11px] text-[#5A606A]">
                Effective £{pricing.effectiveUnitIncVat.toFixed(2)} / unit inc. VAT
              </p>
            </div>

            {pricing.nextTierHint && (
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-[#176B4E]/30 bg-[#176B4E]/10 px-3 py-2 text-xs text-[#176B4E]">
                <Tag className="h-3.5 w-3.5 shrink-0" />
                <span>
                  Order <strong>{pricing.nextTierHint.minQty}+</strong> units to
                  unlock{" "}
                  <strong>{pricing.nextTierHint.discountPercent}% off</strong>{" "}
                  unit rate.
                </span>
              </div>
            )}
          </div>

          <div className="mt-6 space-y-2">
            <Link
              href={designerHref}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#B83B14] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#9D3110]"
            >
              <Sparkles className="h-4 w-4" />
              Open in Print Designer
              <ArrowRight className="h-4 w-4" />
            </Link>
            <p className="text-center text-[11px] text-[#5A606A]">
              Dispatches in ~{product.leadTimeDays} business days after proof
              approval.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
