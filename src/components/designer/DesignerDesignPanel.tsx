"use client";

import { Trash2 } from "lucide-react";
import { ZoneRectMm } from "@/lib/domain/constraints";
import {
  DesignElement,
  SupportedFontFamily,
} from "@/lib/domain/types";

const FONT_OPTIONS: SupportedFontFamily[] = [
  "Space Grotesk",
  "Plus Jakarta Sans",
  "IBM Plex Mono",
  "Bebas Neue",
  "Playfair Display",
];

const COLOR_SWATCHES = [
  "#121417",
  "#F5F2EB",
  "#FFFFFF",
  "#176B4E",
  "#D65127",
  "#C59B5F",
  "#1E3A8A",
  "#B91C1C",
];

interface DesignerDesignPanelProps {
  backgroundColor: string;
  elements: DesignElement[];
  selectedElement: DesignElement | null;
  safeZone: ZoneRectMm;
  onChangeBackground: (hex: string) => void;
  onSelectElement: (id: string) => void;
  onUpdateElement: (
    id: string,
    updater: (el: DesignElement) => DesignElement
  ) => void;
  onDeleteSelected: () => void;
}

export function DesignerDesignPanel({
  backgroundColor,
  elements,
  selectedElement,
  safeZone,
  onChangeBackground,
  onSelectElement,
  onUpdateElement,
  onDeleteSelected,
}: DesignerDesignPanelProps) {
  return (
    <div className="space-y-4">
      <div>
        <label className="font-mono-tech mb-1.5 block text-[11px] uppercase tracking-wider text-[#5A606A]">
          Canvas Background
        </label>
        <div className="flex flex-wrap gap-1.5">
          {COLOR_SWATCHES.map((hex) => (
            <button
              key={hex}
              type="button"
              onClick={() => onChangeBackground(hex)}
              className={`h-6 w-6 rounded-full border ${
                backgroundColor === hex
                  ? "ring-2 ring-[#D65127] ring-offset-1"
                  : "border-[#DFDAD0]"
              }`}
              style={{ backgroundColor: hex }}
              title={hex}
            />
          ))}
        </div>
      </div>

      <div>
        <label className="font-mono-tech mb-1.5 block text-[11px] uppercase tracking-wider text-[#5A606A]">
          Layers ({elements.length})
        </label>
        <div className="flex flex-wrap gap-1.5">
          {elements.map((el) => (
            <button
              key={el.id}
              type="button"
              onClick={() => onSelectElement(el.id)}
              className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                selectedElement?.id === el.id
                  ? "border-[#121417] bg-[#121417] text-white"
                  : "border-[#DFDAD0] bg-[#F5F2EB]/60 text-[#121417] hover:border-[#121417]"
              }`}
            >
              {el.label}
            </button>
          ))}
        </div>
      </div>

      {selectedElement ? (
        <div className="space-y-3 rounded-lg border border-[#DFDAD0] bg-[#F5F2EB]/50 p-3.5">
          <div className="flex items-center justify-between">
            <span className="font-mono-tech text-xs font-bold uppercase text-[#121417]">
              Editing: {selectedElement.label}
            </span>
            <button
              type="button"
              onClick={onDeleteSelected}
              className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 hover:underline"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove
            </button>
          </div>

          {selectedElement.type === "text" && (
            <>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#5A606A]">
                  Text Content
                </label>
                <textarea
                  rows={2}
                  value={selectedElement.text}
                  onChange={(e) =>
                    onUpdateElement(selectedElement.id, (el) =>
                      el.type === "text" ? { ...el, text: e.target.value } : el
                    )
                  }
                  className="w-full rounded-md border border-[#DFDAD0] bg-white px-2.5 py-1.5 text-sm focus:border-[#176B4E] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#5A606A]">
                    Font Family
                  </label>
                  <select
                    value={selectedElement.fontFamily}
                    onChange={(e) =>
                      onUpdateElement(selectedElement.id, (el) =>
                        el.type === "text"
                          ? {
                              ...el,
                              fontFamily: e.target.value as SupportedFontFamily,
                            }
                          : el
                      )
                    }
                    className="w-full rounded-md border border-[#DFDAD0] bg-white px-2 py-1.5 text-xs font-medium"
                  >
                    {FONT_OPTIONS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#5A606A]">
                    Target Size ({selectedElement.fontSizePt}pt)
                  </label>
                  <input
                    type="range"
                    min={selectedElement.minFontSizePt}
                    max={selectedElement.maxFontSizePt}
                    value={selectedElement.fontSizePt}
                    onChange={(e) =>
                      onUpdateElement(selectedElement.id, (el) =>
                        el.type === "text"
                          ? { ...el, fontSizePt: Number(e.target.value) }
                          : el
                      )
                    }
                    className="w-full accent-[#176B4E]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-1">
                  {(["left", "center", "right"] as const).map((al) => (
                    <button
                      key={al}
                      type="button"
                      onClick={() =>
                        onUpdateElement(selectedElement.id, (el) =>
                          el.type === "text" ? { ...el, align: al } : el
                        )
                      }
                      className={`rounded border px-2 py-1 text-[11px] font-semibold capitalize ${
                        selectedElement.align === al
                          ? "border-[#121417] bg-[#121417] text-white"
                          : "border-[#DFDAD0] bg-white"
                      }`}
                    >
                      {al}
                    </button>
                  ))}
                </div>

                <label className="flex items-center gap-1.5 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={selectedElement.shrinkToFit}
                    onChange={(e) =>
                      onUpdateElement(selectedElement.id, (el) =>
                        el.type === "text"
                          ? { ...el, shrinkToFit: e.target.checked }
                          : el
                      )
                    }
                    className="accent-[#176B4E]"
                  />
                  Auto shrink-to-fit
                </label>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#5A606A]">
                  Text Color
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {COLOR_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() =>
                        onUpdateElement(selectedElement.id, (el) =>
                          el.type === "text" ? { ...el, color: hex } : el
                        )
                      }
                      className={`h-5 w-5 rounded-full border ${
                        selectedElement.color === hex
                          ? "ring-2 ring-[#D65127] ring-offset-1"
                          : "border-[#DFDAD0]"
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
            </>
          )}

          {selectedElement.type === "shape" && (
            <div>
              <label className="mb-1 block text-xs font-medium text-[#5A606A]">
                Fill Color
              </label>
              <div className="flex flex-wrap gap-1.5">
                {COLOR_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() =>
                      onUpdateElement(selectedElement.id, (el) =>
                        el.type === "shape" ? { ...el, fillColor: hex } : el
                      )
                    }
                    className="h-5 w-5 rounded-full border border-[#DFDAD0]"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
          )}

          {selectedElement.type === "image" && (
            <div className="space-y-2">
              <p className="font-mono-tech text-[11px] text-[#5A606A]">
                Asset: {selectedElement.fileName}
              </p>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#5A606A]">
                  Opacity ({Math.round(selectedElement.opacity * 100)}%)
                </label>
                <input
                  type="range"
                  min={0.2}
                  max={1}
                  step={0.05}
                  value={selectedElement.opacity}
                  onChange={(e) =>
                    onUpdateElement(selectedElement.id, (el) => ({
                      ...el,
                      opacity: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-[#176B4E]"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2 pt-1">
            <div>
              <label className="font-mono-tech block text-[10px] text-[#5A606A]">
                WIDTH (MM)
              </label>
              <input
                type="number"
                min={6}
                max={safeZone.widthMm}
                value={Math.round(selectedElement.widthMm)}
                onChange={(e) =>
                  onUpdateElement(selectedElement.id, (el) => ({
                    ...el,
                    widthMm: Number(e.target.value) || 10,
                  }))
                }
                className="font-mono-tech w-full rounded border border-[#DFDAD0] bg-white px-2 py-1 text-xs"
              />
            </div>
            <div>
              <label className="font-mono-tech block text-[10px] text-[#5A606A]">
                HEIGHT (MM)
              </label>
              <input
                type="number"
                min={4}
                max={safeZone.heightMm}
                value={Math.round(selectedElement.heightMm)}
                onChange={(e) =>
                  onUpdateElement(selectedElement.id, (el) => ({
                    ...el,
                    heightMm: Number(e.target.value) || 8,
                  }))
                }
                className="font-mono-tech w-full rounded border border-[#DFDAD0] bg-white px-2 py-1 text-xs"
              />
            </div>
            <div>
              <label className="font-mono-tech block text-[10px] text-[#5A606A]">
                ROTATE ({selectedElement.rotationDeg}°)
              </label>
              <input
                type="range"
                min={-45}
                max={45}
                value={selectedElement.rotationDeg}
                onChange={(e) =>
                  onUpdateElement(selectedElement.id, (el) => ({
                    ...el,
                    rotationDeg: Number(e.target.value),
                  }))
                }
                className="w-full accent-[#176B4E]"
              />
            </div>
          </div>
        </div>
      ) : (
        <p className="text-xs text-[#5A606A]">
          Select any layer on the canvas to edit typography, scale, color, or
          position.
        </p>
      )}
    </div>
  );
}
