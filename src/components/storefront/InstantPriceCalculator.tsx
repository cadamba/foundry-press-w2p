"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Calculator, Sparkles, Tag } from "lucide-react";
import {
  AlertBanner,
  Badge,
  Button,
  ButtonLink,
  Card,
  FormField,
  SelectInput,
  TextInput,
} from "@/components/ui";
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
    <Card padding="none" className="shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-t-xl border-b border-[#DFDAD0] bg-[#121417] px-5 py-4 text-[#F5F2EB] sm:px-6">
        <div className="flex items-center gap-2.5">
          <Calculator className="h-5 w-5 text-[#F07B52]" aria-hidden="true" />
          <div>
            <h2 className="font-display text-lg font-bold tracking-tight">
              Instant Price Calculator
            </h2>
            <p className="text-xs text-[#A5AAB2]">
              Live per-unit pricing with automatic volume discounts and VAT totals.
            </p>
          </div>
        </div>
        <Badge className="bg-white/10 px-2.5 py-1 uppercase tracking-wider text-[#F5F2EB]">
          {product.dpi} DPI · {product.bleedMm}mm Bleed
        </Badge>
      </div>

      <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <FormField id="calc-product" label="1. Select Product" monoLabel>
            <SelectInput
              id="calc-product"
              value={product.id}
              onChange={(e) => selectProduct(e.target.value)}
              className="bg-[#F5F2EB]/60 px-3.5 py-2.5 font-semibold"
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
            </SelectInput>
          </FormField>

          <div className="grid gap-4 sm:grid-cols-3">
            <FormField
              id="calc-width"
              label={`Width (${product.minWidthMm}–${product.maxWidthMm} mm)`}
              monoLabel
            >
              <TextInput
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
                className="font-mono-tech font-medium"
              />
            </FormField>

            <FormField
              id="calc-height"
              label={`Height (${product.minHeightMm}–${product.maxHeightMm} mm)`}
              monoLabel
            >
              <TextInput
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
                className="font-mono-tech font-medium"
              />
            </FormField>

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
                className="flex rounded-lg border border-[#DFDAD0] bg-[#F5F2EB]/60 p-0.5"
              >
                {(["landscape", "portrait"] as const).map((o) => (
                  <Button
                    key={o}
                    variant={normalized.orientation === o ? "dark" : "ghost"}
                    size="xs"
                    disabled={!product.allowOrientationFlip && o === "portrait"}
                    onClick={() =>
                      setConfig((prev) => ({ ...prev, orientation: o }))
                    }
                    className="flex-1 py-1.5 capitalize"
                  >
                    {o}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="calc-material" label="Material Stock" monoLabel>
              <SelectInput
                id="calc-material"
                value={normalized.materialId}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, materialId: e.target.value }))
                }
                className="py-2.5 font-medium"
              >
                {product.materials.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} (×{m.priceMultiplier.toFixed(2)})
                  </option>
                ))}
              </SelectInput>
            </FormField>

            <FormField id="calc-finish" label="Finish / Hardware" monoLabel>
              <SelectInput
                id="calc-finish"
                value={normalized.finishId}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, finishId: e.target.value }))
                }
                className="py-2.5 font-medium"
              >
                {product.finishes.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} (+£{f.unitAddon.toFixed(2)}/ea)
                  </option>
                ))}
              </SelectInput>
            </FormField>
          </div>

          <FormField
            id="calc-quantity"
            label="Quantity & Volume Tiers"
            monoLabel
            labelRight={
              <span className="font-mono-tech text-xs font-semibold text-[#176B4E]">
                {pricing.tierLabel} · -{pricing.discountPercent}%
              </span>
            }
          >
            <div className="flex flex-wrap items-center gap-2">
              <TextInput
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
                className="font-mono-tech w-28 font-bold"
              />
              {[25, 50, 100, 250, 500].map((qtyPreset) => (
                <Button
                  key={qtyPreset}
                  variant={
                    normalized.quantity === qtyPreset ? "secondary" : "subtle"
                  }
                  size="sm"
                  onClick={() =>
                    setConfig((prev) => ({ ...prev, quantity: qtyPreset }))
                  }
                  className="font-mono-tech"
                >
                  {qtyPreset}
                </Button>
              ))}
            </div>
          </FormField>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-[#DFDAD0] bg-[#F5F2EB]/65 p-5 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between border-b border-[#DFDAD0] pb-3">
              <span className="font-mono-tech text-xs uppercase tracking-wider text-[#5A606A]">
                Live Quote Summary
              </span>
              <Badge tone="forest" className="text-xs">
                {pricing.effectiveWidthMm}×{pricing.effectiveHeightMm} mm
              </Badge>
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
              <AlertBanner tone="success" className="mt-4 px-3 py-2 text-xs">
                <span className="inline-flex items-center gap-1.5">
                  <Tag className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    Order <strong>{pricing.nextTierHint.minQty}+</strong> units to
                    unlock{" "}
                    <strong>{pricing.nextTierHint.discountPercent}% off</strong>{" "}
                    unit rate.
                  </span>
                </span>
              </AlertBanner>
            )}
          </div>

          <div className="mt-6 space-y-2">
            <ButtonLink href={designerHref} variant="primary" size="lg" fullWidth>
              <Sparkles className="h-4 w-4" />
              Open in Print Designer
              <ArrowRight className="h-4 w-4" />
            </ButtonLink>
            <p className="text-center text-[11px] text-[#5A606A]">
              Dispatches in ~{product.leadTimeDays} business days after proof
              approval.
            </p>
          </div>
        </div>
      </div>
    </Card>
  );
}
