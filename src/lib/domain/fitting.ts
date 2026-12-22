import { CsvMergeRow, SupportedFontFamily } from "./types";

/**
 * Resolves a placeholder's text from a CSV merge row by case-insensitive column name,
 * falling back to the template text when absent or empty.
 */
export function resolveCsvFieldValue(
  fallbackText: string,
  csvColumn: string | undefined,
  csvRow: CsvMergeRow | null | undefined
): string {
  if (!csvRow || !csvColumn) return fallbackText;
  const matchedKey = Object.keys(csvRow).find(
    (k) => k.trim().toLowerCase() === csvColumn.trim().toLowerCase()
  );
  if (matchedKey && csvRow[matchedKey]?.trim()) {
    return csvRow[matchedKey].trim();
  }
  return fallbackText;
}

const FONT_AVG_WIDTH_FACTOR: Record<SupportedFontFamily, number> = {
  "Space Grotesk": 0.56,
  "Plus Jakarta Sans": 0.54,
  "IBM Plex Mono": 0.6,
  "Bebas Neue": 0.43,
  "Playfair Display": 0.55,
};

const NARROW_CHARS = new Set(["i", "l", "I", "1", ".", ",", ":", ";", "!", "|", " "]);
const WIDE_CHARS = new Set(["W", "M", "w", "m", "@", "%", "&"]);

export interface FitTextInput {
  text: string;
  boxWidthMm: number;
  boxHeightMm: number;
  fontFamily: SupportedFontFamily;
  desiredFontSizePt: number;
  minFontSizePt: number;
  maxFontSizePt: number;
  minTrackingEm: number;
  maxTrackingEm: number;
  shrinkToFit: boolean;
  uppercase?: boolean;
}

export interface FitTextResult {
  displayText: string;
  fontSizePt: number;
  trackingEm: number;
  scaleX: number;
  lines: string[];
  lineHeightMm: number;
  didClampToMin: boolean;
}

const PT_TO_MM = 0.352778;

function estimateStringWidthMm(
  str: string,
  fontSizePt: number,
  trackingEm: number,
  fontFamily: SupportedFontFamily
): number {
  if (!str.length) return 0;
  const fontSizeMm = fontSizePt * PT_TO_MM;
  const baseFactor = FONT_AVG_WIDTH_FACTOR[fontFamily] ?? 0.55;
  let units = 0;
  for (const ch of str) {
    if (NARROW_CHARS.has(ch)) units += baseFactor * 0.58;
    else if (WIDE_CHARS.has(ch)) units += baseFactor * 1.28;
    else if (ch >= "A" && ch <= "Z") units += baseFactor * 1.12;
    else units += baseFactor;
  }
  const trackingMm = Math.max(0, str.length - 1) * trackingEm * fontSizeMm;
  return units * fontSizeMm + trackingMm;
}

/**
 * Shared Per-Placeholder Fitting Engine (§ 04 & § 07).
 * Applies shrink-to-fit font sizing, horizontal tracking adjustments, and min/max bounds
 * deterministically across browser SVG proof preview and server-side PDF/PNG output.
 */
export function fitTextToPlaceholder(input: FitTextInput): FitTextResult {
  const raw = (input.text ?? "").trim();
  const displayText = input.uppercase ? raw.toUpperCase() : raw;

  const minPt = Math.max(4, Math.min(input.minFontSizePt, input.maxFontSizePt));
  const maxPt = Math.max(minPt, input.maxFontSizePt);
  let fontSizePt = Math.min(maxPt, Math.max(minPt, input.desiredFontSizePt));

  const safeW = Math.max(2, input.boxWidthMm - 1.2);
  const safeH = Math.max(2, input.boxHeightMm - 0.8);

  const explicitLines = displayText.split(/\r?\n/).filter((l, i, arr) => l.length > 0 || arr.length === 1);
  const lines = explicitLines.length > 0 ? explicitLines : [""];

  if (!input.shrinkToFit) {
    const lhMm = fontSizePt * PT_TO_MM * 1.18;
    return {
      displayText,
      fontSizePt,
      trackingEm: Math.min(input.maxTrackingEm, Math.max(input.minTrackingEm, 0)),
      scaleX: 1,
      lines,
      lineHeightMm: lhMm,
      didClampToMin: false,
    };
  }

  // Clamp height first so multi-line text never overflows boxHeightMm
  const maxAllowedByHeightPt = safeH / (lines.length * 1.18 * PT_TO_MM);
  if (fontSizePt > maxAllowedByHeightPt) {
    fontSizePt = Math.max(minPt, Math.floor(maxAllowedByHeightPt * 10) / 10);
  }

  let trackingEm = Math.min(input.maxTrackingEm, Math.max(input.minTrackingEm, 0));

  const longestLineWidth = (pt: number, tr: number): number =>
    Math.max(
      ...lines.map((line) =>
        estimateStringWidthMm(line, pt, tr, input.fontFamily)
      )
    );

  // Step 1: Shrink font size smoothly down to minFontSizePt until width fits
  while (
    fontSizePt > minPt &&
    longestLineWidth(fontSizePt, trackingEm) > safeW
  ) {
    fontSizePt = Math.max(minPt, Math.round((fontSizePt - 0.5) * 10) / 10);
  }

  // Step 2: Tighten horizontal tracking down to minTrackingEm if still wider than safeW
  while (
    trackingEm > input.minTrackingEm &&
    longestLineWidth(fontSizePt, trackingEm) > safeW
  ) {
    trackingEm = Math.max(
      input.minTrackingEm,
      Math.round((trackingEm - 0.01) * 1000) / 1000
    );
  }

  // Step 3: Subtle horizontal scale fallback if extreme string hits minPt & minTracking
  const finalWidth = longestLineWidth(fontSizePt, trackingEm);
  const scaleX =
    finalWidth > safeW && finalWidth > 0
      ? Math.max(0.62, Math.round((safeW / finalWidth) * 1000) / 1000)
      : 1;

  return {
    displayText,
    fontSizePt,
    trackingEm,
    scaleX,
    lines,
    lineHeightMm: fontSizePt * PT_TO_MM * 1.18,
    didClampToMin: fontSizePt <= minPt && finalWidth > safeW,
  };
}
