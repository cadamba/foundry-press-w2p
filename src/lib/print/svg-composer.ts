import { getProductZoneGeometry } from "@/lib/domain/constraints";
import {
  fitTextToPlaceholder,
  resolveCsvFieldValue,
} from "@/lib/domain/fitting";
import { escapeXml } from "@/lib/domain/security";
import {
  CsvMergeRow,
  DesignDocument,
  DesignElement,
  ProductDefinition,
  SupportedFontFamily,
} from "@/lib/domain/types";

const PT_TO_MM = 0.352778;

const SVG_FONT_STACK: Record<SupportedFontFamily, string> = {
  "Space Grotesk": "'Space Grotesk', 'Segoe UI', Arial, Helvetica, sans-serif",
  "Plus Jakarta Sans": "'Plus Jakarta Sans', 'Segoe UI', Arial, Helvetica, sans-serif",
  "IBM Plex Mono": "'IBM Plex Mono', Consolas, 'Courier New', monospace",
  "Bebas Neue": "'Bebas Neue', Impact, 'Arial Narrow', Arial, sans-serif",
  "Playfair Display": "'Playfair Display', Georgia, 'Times New Roman', serif",
};

export interface ComposeSvgOptions {
  product: ProductDefinition;
  design: DesignDocument;
  csvRow?: CsvMergeRow | null;
  includeBleedCanvas?: boolean;
  includeProofGuides?: boolean;
}

function renderElementSvg(
  el: DesignElement,
  offsetXMm: number,
  offsetYMm: number,
  csvRow?: CsvMergeRow | null
): string {
  const x = el.xMm + offsetXMm;
  const y = el.yMm + offsetYMm;
  const cx = x + el.widthMm / 2;
  const cy = y + el.heightMm / 2;
  const transformAttr =
    el.rotationDeg !== 0
      ? ` transform="rotate(${el.rotationDeg} ${cx.toFixed(2)} ${cy.toFixed(2)})"`
      : "";

  if (el.type === "shape") {
    const rx = el.shapeKind === "pill" ? Math.min(el.widthMm, el.heightMm) / 2 : 0.8;
    const fill = el.fillColor === "transparent" ? "none" : escapeXml(el.fillColor);
    const stroke = el.strokeWidthMm > 0 ? escapeXml(el.strokeColor) : "none";
    return `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${el.widthMm.toFixed(2)}" height="${el.heightMm.toFixed(2)}" rx="${rx.toFixed(2)}" fill="${fill}" stroke="${stroke}" stroke-width="${el.strokeWidthMm.toFixed(2)}" opacity="${el.opacity}"${transformAttr} />`;
  }

  if (el.type === "image") {
    if (!el.srcDataUrl) return "";
    // Only allow safe image data URIs inside composed SVG
    if (!/^data:image\/(png|jpeg|jpg|svg\+xml|webp);base64,/i.test(el.srcDataUrl)) {
      return "";
    }
    return `<image href="${escapeXml(el.srcDataUrl)}" x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${el.widthMm.toFixed(2)}" height="${el.heightMm.toFixed(2)}" preserveAspectRatio="xMidYMid meet" opacity="${el.opacity}"${transformAttr} />`;
  }

  const effectiveText = resolveCsvFieldValue(el.text, el.csvColumn, csvRow);
  const fitted = fitTextToPlaceholder({
    text: effectiveText,
    boxWidthMm: el.widthMm,
    boxHeightMm: el.heightMm,
    fontFamily: el.fontFamily,
    desiredFontSizePt: el.fontSizePt,
    minFontSizePt: el.minFontSizePt,
    maxFontSizePt: el.maxFontSizePt,
    minTrackingEm: el.minTrackingEm,
    maxTrackingEm: el.maxTrackingEm,
    shrinkToFit: el.shrinkToFit,
    uppercase: el.uppercase,
  });

  const fontSizeMm = fitted.fontSizePt * PT_TO_MM;
  const totalBlockHeightMm = fitted.lines.length * fitted.lineHeightMm;
  const startY = y + Math.max(0, (el.heightMm - totalBlockHeightMm) / 2) + fontSizeMm * 0.85;

  const anchor =
    el.align === "left" ? "start" : el.align === "right" ? "end" : "middle";
  const anchorX =
    el.align === "left" ? x + 0.5 : el.align === "right" ? x + el.widthMm - 0.5 : cx;

  const fontStack = SVG_FONT_STACK[el.fontFamily] ?? SVG_FONT_STACK["Space Grotesk"];
  const letterSpacingMm = fitted.trackingEm * fontSizeMm;

  const tspans = fitted.lines
    .map((line, idx) => {
      const lineY = startY + idx * fitted.lineHeightMm;
      return `<tspan x="${anchorX.toFixed(2)}" y="${lineY.toFixed(2)}">${escapeXml(line)}</tspan>`;
    })
    .join("");

  const scaleTransform =
    fitted.scaleX < 1
      ? ` translate(${anchorX.toFixed(2)} 0) scale(${fitted.scaleX.toFixed(3)} 1) translate(${(-anchorX).toFixed(2)} 0)`
      : "";

  const combinedTransform =
    el.rotationDeg !== 0 || fitted.scaleX < 1
      ? ` transform="${el.rotationDeg !== 0 ? `rotate(${el.rotationDeg} ${cx.toFixed(2)} ${cy.toFixed(2)})` : ""}${scaleTransform}"`
      : "";

  return `<text font-family="${escapeXml(fontStack)}" font-size="${fontSizeMm.toFixed(2)}" font-weight="${el.fontWeight}" fill="${escapeXml(el.color)}" text-anchor="${anchor}" letter-spacing="${letterSpacingMm.toFixed(3)}" opacity="${el.opacity}"${combinedTransform}>${tspans}</text>`;
}

/**
 * Generates an exact-millimeter SVG representation of the design.
 * Shared across real-time proof previews and server-side high-res PNG/PDF output.
 */
export function composeDesignSvg({
  product,
  design,
  csvRow,
  includeBleedCanvas = true,
  includeProofGuides = false,
}: ComposeSvgOptions): string {
  const geom = getProductZoneGeometry(product, design.widthMm, design.heightMm);
  const offset = includeBleedCanvas ? geom.bleedMm : 0;
  const totalW = includeBleedCanvas ? geom.totalWithBleedWidthMm : geom.trimWidthMm;
  const totalH = includeBleedCanvas ? geom.totalWithBleedHeightMm : geom.trimHeightMm;

  const uploadedArtworkLayer =
    design.uploadedArtwork?.previewDataUrl &&
    /^data:image\/(png|jpeg|jpg|svg\+xml|webp);base64,/i.test(
      design.uploadedArtwork.previewDataUrl
    )
      ? `<image href="${escapeXml(design.uploadedArtwork.previewDataUrl)}" x="${offset.toFixed(2)}" y="${offset.toFixed(2)}" width="${geom.trimWidthMm.toFixed(2)}" height="${geom.trimHeightMm.toFixed(2)}" preserveAspectRatio="xMidYMid meet" />`
      : "";

  const elementsSvg = design.elements
    .map((el) => renderElementSvg(el, offset, offset, csvRow))
    .join("\n  ");

  const holesSvg = geom.holeMarkers
    .map(
      (h) =>
        `<circle cx="${(h.xMm + offset).toFixed(2)}" cy="${(h.yMm + offset).toFixed(2)}" r="${h.radiusMm.toFixed(2)}" fill="#F5F2EB" stroke="#9AA0A6" stroke-width="0.35" />`
    )
    .join("\n  ");

  const guidesSvg = includeProofGuides
    ? `
  <rect x="${offset.toFixed(2)}" y="${offset.toFixed(2)}" width="${geom.trimWidthMm.toFixed(2)}" height="${geom.trimHeightMm.toFixed(2)}" fill="none" stroke="#121417" stroke-width="0.3" stroke-dasharray="1.5 1" />
  <rect x="${(offset + geom.safeZone.xMm).toFixed(2)}" y="${(offset + geom.safeZone.yMm).toFixed(2)}" width="${geom.safeZone.widthMm.toFixed(2)}" height="${geom.safeZone.heightMm.toFixed(2)}" fill="none" stroke="#176B4E" stroke-width="0.35" stroke-dasharray="2 1.2" />`
    : "";

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}mm" height="${totalH}mm" viewBox="0 0 ${totalW.toFixed(2)} ${totalH.toFixed(2)}">
  <rect x="0" y="0" width="${totalW.toFixed(2)}" height="${totalH.toFixed(2)}" fill="${escapeXml(design.backgroundColor || "#FFFFFF")}" />
  ${uploadedArtworkLayer}
  ${elementsSvg}
  ${holesSvg}
  ${guidesSvg}
</svg>`;
}
