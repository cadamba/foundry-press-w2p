"use client";

import { Button, FormField, SelectInput, TextInput } from "@/components/ui";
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
        <FormField
          id="specs-width"
          label={`Width (${product.minWidthMm}–${product.maxWidthMm} mm)`}
          monoLabel
        >
          <TextInput
            id="specs-width"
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
            className="font-mono-tech font-semibold"
          />
        </FormField>

        <FormField
          id="specs-height"
          label={`Height (${product.minHeightMm}–${product.maxHeightMm} mm)`}
          monoLabel
        >
          <TextInput
            id="specs-height"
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
            className="font-mono-tech font-semibold"
          />
        </FormField>
      </div>

      {product.allowOrientationFlip && (
        <div>
          <span
            id="specs-orientation-label"
            className="font-mono-tech mb-1 block text-[11px] uppercase text-[#5A606A]"
          >
            Orientation
          </span>
          <div
            role="group"
            aria-labelledby="specs-orientation-label"
            className="flex rounded-lg border border-[#DFDAD0] bg-[#F5F2EB] p-0.5"
          >
            {(["landscape", "portrait"] as const).map((o) => (
              <Button
                key={o}
                variant={normalizedConfig.orientation === o ? "dark" : "ghost"}
                size="xs"
                onClick={() =>
                  onApplyConfigDimensions(
                    normalizeConfig(product, { ...config, orientation: o })
                  )
                }
                className="flex-1 py-1.5 capitalize"
              >
                {o}
              </Button>
            ))}
          </div>
        </div>
      )}

      <FormField id="specs-material" label="Material" monoLabel>
        <SelectInput
          id="specs-material"
          value={normalizedConfig.materialId}
          onChange={(e) =>
            onChangeConfig((prev) => ({ ...prev, materialId: e.target.value }))
          }
          className="font-medium"
        >
          {product.materials.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name} — {m.description}
            </option>
          ))}
        </SelectInput>
      </FormField>

      <FormField id="specs-finish" label="Finish / Mounting" monoLabel>
        <SelectInput
          id="specs-finish"
          value={normalizedConfig.finishId}
          onChange={(e) =>
            onChangeConfig((prev) => ({ ...prev, finishId: e.target.value }))
          }
          className="font-medium"
        >
          {product.finishes.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name} (+£{f.unitAddon.toFixed(2)}/ea)
            </option>
          ))}
        </SelectInput>
      </FormField>

      <FormField
        id="specs-qty"
        label={`Quantity (${pricing.tierLabel} · -${pricing.discountPercent}%)`}
        monoLabel
      >
        <div className="flex flex-wrap gap-2">
          <TextInput
            id="specs-qty"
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
            className="font-mono-tech w-24 py-1.5 font-bold"
          />
          {[25, 100, 250, 500].map((q) => (
            <Button
              key={q}
              variant={normalizedConfig.quantity === q ? "secondary" : "subtle"}
              size="xs"
              onClick={() => onChangeConfig((prev) => ({ ...prev, quantity: q }))}
              className="font-mono-tech"
            >
              {q}
            </Button>
          ))}
        </div>
      </FormField>
    </div>
  );
}
