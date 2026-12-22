import {
  DesignDocument,
  DesignElement,
  ProductConfig,
  ProductDefinition,
} from "./types";
import { normalizeConfig } from "./pricing";

export interface ZoneRectMm {
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
}

export interface ProductZoneGeometry {
  trimWidthMm: number;
  trimHeightMm: number;
  bleedMm: number;
  totalWithBleedWidthMm: number;
  totalWithBleedHeightMm: number;
  safeZone: ZoneRectMm;
  holeMarkers: Array<{ xMm: number; yMm: number; radiusMm: number }>;
}

export function getEffectiveTrimDimensions(
  product: ProductDefinition,
  rawConfig: Partial<ProductConfig>
): { widthMm: number; heightMm: number } {
  const cfg = normalizeConfig(product, rawConfig);
  const widthMm =
    cfg.orientation === "portrait"
      ? Math.min(cfg.widthMm, cfg.heightMm)
      : Math.max(cfg.widthMm, cfg.heightMm);
  const heightMm =
    cfg.orientation === "portrait"
      ? Math.max(cfg.widthMm, cfg.heightMm)
      : Math.min(cfg.widthMm, cfg.heightMm);
  return { widthMm, heightMm };
}

export function getProductZoneGeometry(
  product: ProductDefinition,
  trimWidthMm: number,
  trimHeightMm: number
): ProductZoneGeometry {
  const safeMargin = Math.min(
    product.safeMarginMm,
    Math.min(trimWidthMm, trimHeightMm) * 0.25
  );
  const safeZone: ZoneRectMm = {
    xMm: safeMargin,
    yMm: safeMargin,
    widthMm: Math.max(8, trimWidthMm - safeMargin * 2),
    heightMm: Math.max(8, trimHeightMm - safeMargin * 2),
  };

  const holeMarkers = (product.defaultTemplate.holeMarkers ?? []).map((h) => ({
    xMm: h.xRatio * trimWidthMm,
    yMm: h.yRatio * trimHeightMm,
    radiusMm: h.radiusMm,
  }));

  return {
    trimWidthMm,
    trimHeightMm,
    bleedMm: product.bleedMm,
    totalWithBleedWidthMm: trimWidthMm + product.bleedMm * 2,
    totalWithBleedHeightMm: trimHeightMm + product.bleedMm * 2,
    safeZone,
    holeMarkers,
  };
}

/**
 * Computes the axis-aligned bounding box extents of a rotated element around its center
 * and clamps position/size strictly inside the printable safeZone (§ 06).
 */
export function clampElementToSafeZone<T extends DesignElement>(
  element: T,
  safeZone: ZoneRectMm
): T {
  const minW = Math.min(6, safeZone.widthMm);
  const minH = Math.min(4, safeZone.heightMm);

  let widthMm = Math.max(minW, Math.min(safeZone.widthMm, element.widthMm));
  let heightMm = Math.max(minH, Math.min(safeZone.heightMm, element.heightMm));

  const rad = ((element.rotationDeg % 360) * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));

  let rotW = widthMm * cos + heightMm * sin;
  let rotH = widthMm * sin + heightMm * cos;

  // If rotated box exceeds safeZone, scale down uniformly to keep inside printable area
  if (rotW > safeZone.widthMm || rotH > safeZone.heightMm) {
    const scale = Math.min(
      safeZone.widthMm / Math.max(0.01, rotW),
      safeZone.heightMm / Math.max(0.01, rotH)
    );
    widthMm = Math.max(minW, Math.round(widthMm * scale * 100) / 100);
    heightMm = Math.max(minH, Math.round(heightMm * scale * 100) / 100);
    rotW = widthMm * cos + heightMm * sin;
    rotH = widthMm * sin + heightMm * cos;
  }

  // Convert center-based overhang between axis-aligned dims and rotated dims
  const padX = (rotW - widthMm) / 2;
  const padY = (rotH - heightMm) / 2;

  const minX = safeZone.xMm + padX;
  const maxX = safeZone.xMm + safeZone.widthMm - widthMm - padX;
  const minY = safeZone.yMm + padY;
  const maxY = safeZone.yMm + safeZone.heightMm - heightMm - padY;

  const xMm =
    maxX < minX
      ? (minX + maxX) / 2
      : Math.min(maxX, Math.max(minX, element.xMm));
  const yMm =
    maxY < minY
      ? (minY + maxY) / 2
      : Math.min(maxY, Math.max(minY, element.yMm));

  return {
    ...element,
    xMm: Math.round(xMm * 100) / 100,
    yMm: Math.round(yMm * 100) / 100,
    widthMm: Math.round(widthMm * 100) / 100,
    heightMm: Math.round(heightMm * 100) / 100,
  };
}

export function sanitizeDesignToPrintZones(
  product: ProductDefinition,
  design: DesignDocument
): DesignDocument {
  const geometry = getProductZoneGeometry(
    product,
    design.widthMm,
    design.heightMm
  );
  return {
    ...design,
    bleedMm: product.bleedMm,
    safeMarginMm: product.safeMarginMm,
    elements: design.elements.map((el) =>
      clampElementToSafeZone(el, geometry.safeZone)
    ),
  };
}

export function validateDesignInsidePrintZones(
  product: ProductDefinition,
  design: DesignDocument
): { valid: boolean; violations: string[] } {
  const geometry = getProductZoneGeometry(
    product,
    design.widthMm,
    design.heightMm
  );
  const violations: string[] = [];
  const tol = 0.25;

  for (const el of design.elements) {
    const rad = ((el.rotationDeg % 360) * Math.PI) / 180;
    const cos = Math.abs(Math.cos(rad));
    const sin = Math.abs(Math.sin(rad));
    const rotW = el.widthMm * cos + el.heightMm * sin;
    const rotH = el.widthMm * sin + el.heightMm * cos;
    const cx = el.xMm + el.widthMm / 2;
    const cy = el.yMm + el.heightMm / 2;

    const left = cx - rotW / 2;
    const right = cx + rotW / 2;
    const top = cy - rotH / 2;
    const bottom = cy + rotH / 2;

    if (
      left < geometry.safeZone.xMm - tol ||
      right > geometry.safeZone.xMm + geometry.safeZone.widthMm + tol ||
      top < geometry.safeZone.yMm - tol ||
      bottom > geometry.safeZone.yMm + geometry.safeZone.heightMm + tol
    ) {
      violations.push(
        `Element "${el.label}" exceeds safe printable area (${geometry.safeZone.widthMm}x${geometry.safeZone.heightMm}mm)`
      );
    }
  }

  return { valid: violations.length === 0, violations };
}

export function buildDefaultDesignForProduct(
  product: ProductDefinition,
  rawConfig: Partial<ProductConfig>
): DesignDocument {
  const { widthMm, heightMm } = getEffectiveTrimDimensions(product, rawConfig);
  const geometry = getProductZoneGeometry(product, widthMm, heightMm);
  const scaleX = widthMm / product.defaultWidthMm;
  const scaleY = heightMm / product.defaultHeightMm;

  const elements: DesignElement[] = product.defaultTemplate.elements.map(
    (el) => {
      const scaled = {
        ...el,
        zoneId: "primary",
        xMm: el.xMm * scaleX,
        yMm: el.yMm * scaleY,
        widthMm: el.widthMm * scaleX,
        heightMm: el.heightMm * scaleY,
      } as DesignElement;
      return clampElementToSafeZone(scaled, geometry.safeZone);
    }
  );

  return {
    productId: product.id,
    widthMm,
    heightMm,
    bleedMm: product.bleedMm,
    safeMarginMm: product.safeMarginMm,
    backgroundColor: product.defaultTemplate.backgroundColor,
    elements,
  };
}
