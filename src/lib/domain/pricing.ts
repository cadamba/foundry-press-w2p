import {
  PricingBreakdown,
  ProductConfig,
  ProductDefinition,
} from "./types";

const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;
const round4 = (n: number): number => Math.round((n + Number.EPSILON) * 10000) / 10000;

export function getDefaultVatRate(): number {
  const parsed = Number(process.env.DEFAULT_VAT_RATE ?? "0.20");
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= 0.5 ? parsed : 0.2;
}

export function normalizeConfig(
  product: ProductDefinition,
  raw: Partial<ProductConfig>
): ProductConfig {
  const rawW = Number(raw.widthMm ?? product.defaultWidthMm);
  const rawH = Number(raw.heightMm ?? product.defaultHeightMm);

  const clampedW = Math.min(
    product.maxWidthMm,
    Math.max(product.minWidthMm, Number.isFinite(rawW) ? rawW : product.defaultWidthMm)
  );
  const clampedH = Math.min(
    product.maxHeightMm,
    Math.max(product.minHeightMm, Number.isFinite(rawH) ? rawH : product.defaultHeightMm)
  );

  const orientation =
    product.allowOrientationFlip && raw.orientation === "portrait"
      ? "portrait"
      : "landscape";

  const material =
    product.materials.find((m) => m.id === raw.materialId) ?? product.materials[0];
  const finish =
    product.finishes.find((f) => f.id === raw.finishId) ?? product.finishes[0];

  const rawQty = Math.round(Number(raw.quantity ?? product.minQty));
  const quantity = Math.min(
    product.maxQty,
    Math.max(product.minQty, Number.isFinite(rawQty) ? rawQty : product.minQty)
  );

  return {
    widthMm: Math.round(clampedW),
    heightMm: Math.round(clampedH),
    orientation,
    materialId: material.id,
    finishId: finish.id,
    quantity,
  };
}

export function calculatePricing(
  product: ProductDefinition,
  rawConfig: Partial<ProductConfig>,
  vatRate = getDefaultVatRate()
): PricingBreakdown {
  const config = normalizeConfig(product, rawConfig);
  const material =
    product.materials.find((m) => m.id === config.materialId) ?? product.materials[0];
  const finish =
    product.finishes.find((f) => f.id === config.finishId) ?? product.finishes[0];

  const effectiveWidthMm =
    config.orientation === "portrait"
      ? Math.min(config.widthMm, config.heightMm)
      : Math.max(config.widthMm, config.heightMm);
  const effectiveHeightMm =
    config.orientation === "portrait"
      ? Math.max(config.widthMm, config.heightMm)
      : Math.min(config.widthMm, config.heightMm);

  const areaCm2 = round2((effectiveWidthMm * effectiveHeightMm) / 100);

  const rawUnitPrice =
    (product.baseUnitCost + areaCm2 * product.areaRatePerCm2) *
      material.priceMultiplier +
    finish.unitAddon;
  const baseUnitPriceExVat = round4(rawUnitPrice);

  const sortedTiers = [...product.volumeTiers].sort((a, b) => a.minQty - b.minQty);
  let activeTier = sortedTiers[0] ?? {
    minQty: 1,
    discountPercent: 0,
    label: "Standard",
  };
  for (const tier of sortedTiers) {
    if (config.quantity >= tier.minQty) {
      activeTier = tier;
    }
  }

  const nextTier = sortedTiers.find((t) => t.minQty > config.quantity) ?? null;

  const discountedUnitPriceExVat = round4(
    baseUnitPriceExVat * (1 - activeTier.discountPercent / 100)
  );
  const setupFeeExVat = round2(product.baseSetupFee + finish.setupAddon);
  const subtotalExVat = round2(
    discountedUnitPriceExVat * config.quantity + setupFeeExVat
  );
  const vatAmount = round2(subtotalExVat * vatRate);
  const totalIncVat = round2(subtotalExVat + vatAmount);
  const effectiveUnitIncVat = round2(totalIncVat / config.quantity);

  return {
    effectiveWidthMm,
    effectiveHeightMm,
    areaCm2,
    quantity: config.quantity,
    materialName: material.name,
    finishName: finish.name,
    baseUnitPriceExVat,
    discountPercent: activeTier.discountPercent,
    tierLabel: activeTier.label,
    discountedUnitPriceExVat,
    setupFeeExVat,
    subtotalExVat,
    vatRate,
    vatAmount,
    totalIncVat,
    effectiveUnitIncVat,
    currency: "GBP",
    nextTierHint: nextTier
      ? { minQty: nextTier.minQty, discountPercent: nextTier.discountPercent }
      : null,
  };
}
