"use client";

import React from "react";
import { getProductZoneGeometry } from "@/lib/domain/constraints";
import {
  fitTextToPlaceholder,
  resolveCsvFieldValue,
} from "@/lib/domain/fitting";
import {
  CsvMergeRow,
  DesignDocument,
  DesignElement,
  ProductDefinition,
  SupportedFontFamily,
} from "@/lib/domain/types";

const PT_TO_MM = 0.352778;

const BROWSER_FONT_MAP: Record<SupportedFontFamily, string> = {
  "Space Grotesk": "var(--font-display), 'Space Grotesk', sans-serif",
  "Plus Jakarta Sans": "var(--font-sans), 'Plus Jakarta Sans', sans-serif",
  "IBM Plex Mono": "var(--font-mono), 'IBM Plex Mono', monospace",
  "Bebas Neue": "var(--font-bebas), 'Bebas Neue', Impact, sans-serif",
  "Playfair Display": "var(--font-playfair), 'Playfair Display', Georgia, serif",
};

interface ProofSvgPreviewProps {
  product: ProductDefinition;
  design: DesignDocument;
  csvRow?: CsvMergeRow | null;
  selectedId?: string | null;
  showGuides?: boolean;
  onSelectElement?: (id: string) => void;
  onPointerDownElement?: (
    e: React.PointerEvent<SVGGElement>,
    el: DesignElement
  ) => void;
  svgRef?: React.RefObject<SVGSVGElement | null>;
}

export function ProofSvgPreview({
  product,
  design,
  csvRow,
  selectedId,
  showGuides = true,
  onSelectElement,
  onPointerDownElement,
  svgRef,
}: ProofSvgPreviewProps) {
  const geom = getProductZoneGeometry(product, design.widthMm, design.heightMm);
  const offset = geom.bleedMm;
  const totalW = geom.totalWithBleedWidthMm;
  const totalH = geom.totalWithBleedHeightMm;

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${totalW} ${totalH}`}
      className="h-auto w-full select-none rounded-md border border-[#DFDAD0] bg-white shadow-sm"
      style={{ maxHeight: "500px" }}
    >
      {/* Bleed Canvas */}
      <rect
        x={0}
        y={0}
        width={totalW}
        height={totalH}
        fill={design.backgroundColor || "#FFFFFF"}
      />

      {/* Uploaded Full Artwork Path */}
      {design.uploadedArtwork?.previewDataUrl && (
        <image
          href={design.uploadedArtwork.previewDataUrl}
          x={offset}
          y={offset}
          width={geom.trimWidthMm}
          height={geom.trimHeightMm}
          preserveAspectRatio="xMidYMid meet"
        />
      )}

      {/* Design Elements */}
      {design.elements.map((el) => {
        const x = el.xMm + offset;
        const y = el.yMm + offset;
        const cx = x + el.widthMm / 2;
        const cy = y + el.heightMm / 2;
        const isSelected = selectedId === el.id;
        const rotateTransform =
          el.rotationDeg !== 0
            ? `rotate(${el.rotationDeg} ${cx} ${cy})`
            : undefined;

        return (
          <g
            key={el.id}
            transform={rotateTransform}
            opacity={el.opacity}
            className={onPointerDownElement ? "cursor-move" : undefined}
            onClick={(e) => {
              if (!onSelectElement) return;
              e.stopPropagation();
              onSelectElement(el.id);
            }}
            onPointerDown={(e) => {
              if (onPointerDownElement) {
                onPointerDownElement(e, el);
              }
            }}
          >
            {el.type === "shape" && (
              <rect
                x={x}
                y={y}
                width={el.widthMm}
                height={el.heightMm}
                rx={
                  el.shapeKind === "pill"
                    ? Math.min(el.widthMm, el.heightMm) / 2
                    : 0.8
                }
                fill={el.fillColor === "transparent" ? "none" : el.fillColor}
                stroke={el.strokeWidthMm > 0 ? el.strokeColor : "none"}
                strokeWidth={el.strokeWidthMm}
              />
            )}

            {el.type === "image" && el.srcDataUrl && (
              <image
                href={el.srcDataUrl}
                x={x}
                y={y}
                width={el.widthMm}
                height={el.heightMm}
                preserveAspectRatio="xMidYMid meet"
              />
            )}

            {el.type === "text" && (() => {
              const displayRaw = resolveCsvFieldValue(el.text, el.csvColumn, csvRow);
              const fitted = fitTextToPlaceholder({
                text: displayRaw,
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
              const totalBlockH = fitted.lines.length * fitted.lineHeightMm;
              const startY =
                y + Math.max(0, (el.heightMm - totalBlockH) / 2) + fontSizeMm * 0.85;
              const anchor =
                el.align === "left"
                  ? "start"
                  : el.align === "right"
                    ? "end"
                    : "middle";
              const anchorX =
                el.align === "left"
                  ? x + 0.5
                  : el.align === "right"
                    ? x + el.widthMm - 0.5
                    : cx;
              const letterSpacingMm = fitted.trackingEm * fontSizeMm;

              return (
                <>
                  {/* Transparent hit target */}
                  <rect
                    x={x}
                    y={y}
                    width={el.widthMm}
                    height={el.heightMm}
                    fill="transparent"
                  />
                  <text
                    fontFamily={BROWSER_FONT_MAP[el.fontFamily]}
                    fontSize={fontSizeMm}
                    fontWeight={el.fontWeight}
                    fill={el.color}
                    textAnchor={anchor}
                    letterSpacing={letterSpacingMm}
                    transform={
                      fitted.scaleX < 1
                        ? `translate(${anchorX} 0) scale(${fitted.scaleX} 1) translate(${-anchorX} 0)`
                        : undefined
                    }
                  >
                    {fitted.lines.map((line, i) => (
                      <tspan
                        key={i}
                        x={anchorX}
                        y={startY + i * fitted.lineHeightMm}
                      >
                        {line}
                      </tspan>
                    ))}
                  </text>
                </>
              );
            })()}

            {isSelected && (
              <rect
                x={x}
                y={y}
                width={el.widthMm}
                height={el.heightMm}
                fill="none"
                stroke="#D65127"
                strokeWidth={0.7}
                strokeDasharray="1.8 1.2"
              />
            )}
          </g>
        );
      })}

      {/* Pin / Mounting Hole Markers */}
      {geom.holeMarkers.map((h, idx) => (
        <circle
          key={idx}
          cx={h.xMm + offset}
          cy={h.yMm + offset}
          r={h.radiusMm}
          fill="#F5F2EB"
          stroke="#8D939C"
          strokeWidth={0.4}
        />
      ))}

      {/* Bleed / Trim / Safe Print Zone Guides */}
      {showGuides && (
        <g pointerEvents="none">
          {geom.bleedMm > 0 && (
            <rect
              x={0.25}
              y={0.25}
              width={totalW - 0.5}
              height={totalH - 0.5}
              fill="none"
              stroke="#D65127"
              strokeWidth={0.4}
              strokeDasharray="2 1.5"
              opacity={0.75}
            />
          )}
          <rect
            x={offset}
            y={offset}
            width={geom.trimWidthMm}
            height={geom.trimHeightMm}
            fill="none"
            stroke="#121417"
            strokeWidth={0.45}
          />
          <rect
            x={offset + geom.safeZone.xMm}
            y={offset + geom.safeZone.yMm}
            width={geom.safeZone.widthMm}
            height={geom.safeZone.heightMm}
            fill="none"
            stroke="#176B4E"
            strokeWidth={0.45}
            strokeDasharray="2.2 1.4"
          />
        </g>
      )}
    </svg>
  );
}
