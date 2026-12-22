"use client";

import { Trash2 } from "lucide-react";
import { Button, FormField, SelectInput, TextArea, TextInput } from "@/components/ui";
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
  "#B83B14",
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
        <span
          id="design-bg-label"
          className="font-mono-tech mb-1.5 block text-[11px] uppercase tracking-wider text-[#5A606A]"
        >
          Canvas Background
        </span>
        <div
          role="group"
          aria-labelledby="design-bg-label"
          className="flex flex-wrap gap-1.5"
        >
          {COLOR_SWATCHES.map((hex) => (
            <button
              key={hex}
              type="button"
              aria-label={`Set canvas background ${hex}`}
              aria-pressed={backgroundColor === hex}
              onClick={() => onChangeBackground(hex)}
              className={`h-6 w-6 cursor-pointer rounded-full border ${
                backgroundColor === hex
                  ? "ring-2 ring-[#B83B14] ring-offset-1"
                  : "border-[#DFDAD0]"
              }`}
              style={{ backgroundColor: hex }}
              title={hex}
            />
          ))}
        </div>
      </div>

      <div>
        <span
          id="design-layers-label"
          className="font-mono-tech mb-1.5 block text-[11px] uppercase tracking-wider text-[#5A606A]"
        >
          Layers ({elements.length})
        </span>
        <div
          role="group"
          aria-labelledby="design-layers-label"
          className="flex flex-wrap gap-1.5"
        >
          {elements.map((el) => (
            <Button
              key={el.id}
              variant={selectedElement?.id === el.id ? "dark" : "subtle"}
              size="xs"
              aria-pressed={selectedElement?.id === el.id}
              onClick={() => onSelectElement(el.id)}
              className="font-medium"
            >
              {el.label}
            </Button>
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
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-red-700 hover:underline"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Remove
            </button>
          </div>

          {selectedElement.type === "text" && (
            <>
              <FormField id="layer-text-content" label="Text Content">
                <TextArea
                  id="layer-text-content"
                  rows={2}
                  value={selectedElement.text}
                  onChange={(e) =>
                    onUpdateElement(selectedElement.id, (el) =>
                      el.type === "text" ? { ...el, text: e.target.value } : el
                    )
                  }
                  className="px-2.5 py-1.5"
                />
              </FormField>

              <div className="grid grid-cols-2 gap-2.5">
                <FormField id="layer-font-family" label="Font Family">
                  <SelectInput
                    id="layer-font-family"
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
                    className="px-2 py-1.5 text-xs font-medium"
                  >
                    {FONT_OPTIONS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </SelectInput>
                </FormField>

                <FormField
                  id="layer-font-size"
                  label={`Target Size (${selectedElement.fontSizePt}pt)`}
                >
                  <input
                    id="layer-font-size"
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
                </FormField>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div role="group" aria-label="Text alignment" className="flex gap-1">
                  {(["left", "center", "right"] as const).map((al) => (
                    <Button
                      key={al}
                      variant={selectedElement.align === al ? "dark" : "outline"}
                      size="xs"
                      aria-pressed={selectedElement.align === al}
                      onClick={() =>
                        onUpdateElement(selectedElement.id, (el) =>
                          el.type === "text" ? { ...el, align: al } : el
                        )
                      }
                      className="px-2 text-[11px] capitalize"
                    >
                      {al}
                    </Button>
                  ))}
                </div>

                <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium">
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
                <span
                  id="layer-text-color-label"
                  className="mb-1 block text-xs font-medium text-[#5A606A]"
                >
                  Text Color
                </span>
                <div
                  role="group"
                  aria-labelledby="layer-text-color-label"
                  className="flex flex-wrap gap-1.5"
                >
                  {COLOR_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Set text color ${hex}`}
                      aria-pressed={selectedElement.color === hex}
                      onClick={() =>
                        onUpdateElement(selectedElement.id, (el) =>
                          el.type === "text" ? { ...el, color: hex } : el
                        )
                      }
                      className={`h-5 w-5 cursor-pointer rounded-full border ${
                        selectedElement.color === hex
                          ? "ring-2 ring-[#B83B14] ring-offset-1"
                          : "border-[#DFDAD0]"
                      }`}
                      style={{ backgroundColor: hex }}
                      title={hex}
                    />
                  ))}
                </div>
              </div>
            </>
          )}

          {selectedElement.type === "shape" && (
            <div>
              <span
                id="layer-fill-color-label"
                className="mb-1 block text-xs font-medium text-[#5A606A]"
              >
                Fill Color
              </span>
              <div
                role="group"
                aria-labelledby="layer-fill-color-label"
                className="flex flex-wrap gap-1.5"
              >
                {COLOR_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Set fill color ${hex}`}
                    aria-pressed={selectedElement.fillColor === hex}
                    onClick={() =>
                      onUpdateElement(selectedElement.id, (el) =>
                        el.type === "shape" ? { ...el, fillColor: hex } : el
                      )
                    }
                    className={`h-5 w-5 cursor-pointer rounded-full border ${
                      selectedElement.fillColor === hex
                        ? "ring-2 ring-[#B83B14] ring-offset-1"
                        : "border-[#DFDAD0]"
                    }`}
                    style={{ backgroundColor: hex }}
                    title={hex}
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
              <FormField
                id="layer-opacity"
                label={`Opacity (${Math.round(selectedElement.opacity * 100)}%)`}
              >
                <input
                  id="layer-opacity"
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
              </FormField>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2 pt-1">
            <FormField id="layer-width" label="WIDTH (MM)" monoLabel>
              <TextInput
                id="layer-width"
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
                className="font-mono-tech px-2 py-1 text-xs"
              />
            </FormField>

            <FormField id="layer-height" label="HEIGHT (MM)" monoLabel>
              <TextInput
                id="layer-height"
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
                className="font-mono-tech px-2 py-1 text-xs"
              />
            </FormField>

            <FormField
              id="layer-rotation"
              label={`ROTATE (${selectedElement.rotationDeg}°)`}
              monoLabel
            >
              <input
                id="layer-rotation"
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
            </FormField>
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
