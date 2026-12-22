"use client";

import { normalizeConfig } from "@/lib/domain/pricing";
import {
  PricingBreakdown,
  ProductConfig,
  ProductDefinition,
} from "@/lib/domain/types";

interface DesignerSpecsPanelProps {
  product: ProductDefinition;
  config: ProductConfig;
  normalizedConfig: ProductConfig;
  pricing: PricingBreakdown;
  onApplyConfigDimensions: (nextCfg: ProductConfig) => void;
  onChangeConfig: (updater: (prev: ProductConfig) => ProductConfig) => void;
}

export function DesignerSpecsPanel({
  product,
  config,
  normalizedConfig,
  pricing,
  onApplyConfigDimensions,
  onChangeConfig,
}: DesignerSpecsPanelProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="font-mono-tech mb-1 block text-[11px] uppercase text-[#5A606A]">
            Width ({product.minWidthMm}–{product.maxWidthMm} mm)
          </label>
          <input
            type="number"
            min={product.minWidthMm}
            max={product.maxWidthMm}
            value={config.widthMm}
            onChange={(e) =>
              onApplyConfigDimensions(
                normalizeConfig(product, {
                  ...config,
                  widthMm: Number(e.target.value) || product.minWidthMm,
                })
              )
            }
            className="font-mono-tech w-full rounded-md border border-[#DFDAD0] px-3 py-2 text-sm font-semibold"
          />
        </div>
        <div>
          <label className="font-mono-tech mb-1 block text-[11px] uppercase text-[#5A606A]">
            Height ({product.minHeightMm}–{product.maxHeightMm} mm)
          </label>
          <input
            type="number"
            min={product.minHeightMm}
            max={product.maxHeightMm}
            value={config.heightMm}
            onChange={(e) =>
              onApplyConfigDimensions(
                normalizeConfig(product, {
                  ...config,
                  heightMm: Number(e.target.value) || product.minHeightMm,
                })
              )
            }
            className="font-mono-tech w-full rounded-md border border-[#DFDAD0] px-3 py-2 text-sm font-semibold"
          />
        </div>
      </div>

      {product.allowOrientationFlip && (
        <div>
          <label className="font-mono-tech mb-1 block text-[11px] uppercase text-[#5A606A]">
            Orientation
          </label>
          <div className="flex rounded-lg border border-[#DFDAD0] bg-[#F5F2EB] p-0.5">
            {(["landscape", "portrait"] as const).map((o) => (
              <button
                key={o}
                type="button"
                onClick={() =>
                  onApplyConfigDimensions(
                    normalizeConfig(product, { ...config, orientation: o })
                  )
                }
                className={`flex-1 rounded-md py-1.5 text-xs font-semibold capitalize ${
                  normalizedConfig.orientation === o
                    ? "bg-[#121417] text-white"
                    : "text-[#5A606A]"
                }`}
              >
                {o}
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <label className="font-mono-tech mb-1 block text-[11px] uppercase text-[#5A606A]">
          Material
        </label>
        <select
          value={normalizedConfig.materialId}
          onChange={(e) =>
            onChangeConfig((prev) => ({ ...prev, materialId: e.target.value }))
          }
          className="w-full rounded-md border border-[#DFDAD0] px-3 py-2 text-sm font-medium"
        >
          {product.materials.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name} — {m.description}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="font-mono-tech mb-1 block text-[11px] uppercase text-[#5A606A]">
          Finish / Mounting
        </label>
        <select
          value={normalizedConfig.finishId}
          onChange={(e) =>
            onChangeConfig((prev) => ({ ...prev, finishId: e.target.value }))
          }
          className="w-full rounded-md border border-[#DFDAD0] px-3 py-2 text-sm font-medium"
        >
          {product.finishes.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name} (+£{f.unitAddon.toFixed(2)}/ea)
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="font-mono-tech mb-1 block text-[11px] uppercase text-[#5A606A]">
          Quantity ({pricing.tierLabel} · -{pricing.discountPercent}%)
        </label>
        <div className="flex flex-wrap gap-2">
          <input
            type="number"
            min={product.minQty}
            max={product.maxQty}
            value={config.quantity}
            onChange={(e) =>
              onChangeConfig((prev) => ({
                ...prev,
                quantity: Number(e.target.value) || product.minQty,
              }))
            }
            className="font-mono-tech w-24 rounded-md border border-[#DFDAD0] px-2.5 py-1.5 text-sm font-bold"
          />
          {[25, 100, 250, 500].map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => onChangeConfig((prev) => ({ ...prev, quantity: q }))}
              className={`font-mono-tech rounded border px-2.5 py-1 text-xs font-semibold ${
                normalizedConfig.quantity === q
                  ? "border-[#176B4E] bg-[#176B4E] text-white"
                  : "border-[#DFDAD0] bg-[#F5F2EB]"
              }`}
            >
              {q}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
