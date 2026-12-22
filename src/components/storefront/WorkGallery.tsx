"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Division, GalleryItem } from "@/lib/domain/types";

interface WorkGalleryProps {
  divisions: Division[];
  items: GalleryItem[];
}

function relativeLuminance(hexColor: string): number {
  const normalized = hexColor.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) return 0;
  const r = parseInt(normalized.slice(0, 2), 16) / 255;
  const g = parseInt(normalized.slice(2, 4), 16) / 255;
  const b = parseInt(normalized.slice(4, 6), 16) / 255;
  const linear = [r, g, b].map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function getAccessibleSpecimenTheme(theme: GalleryItem["previewTheme"]) {
  // Normalize burnt-orange surfaces to WCAG AA >= 4.5:1 equivalent
  const bg =
    theme.bg.toUpperCase() === "#D65127" ? "#B83B14" : theme.bg;
  const accentBg =
    theme.accent.toUpperCase() === "#D65127" ? "#B83B14" : theme.accent;
  const accentInk = relativeLuminance(accentBg) > 0.26 ? "#121417" : "#FFFFFF";
  const cardInk = relativeLuminance(bg) > 0.26 ? "#121417" : "#FFFFFF";

  return { bg, accentBg, accentInk, cardInk };
}

export function WorkGallery({ divisions, items }: WorkGalleryProps) {
  const [activeDivision, setActiveDivision] = useState<string>("all");

  const filtered =
    activeDivision === "all"
      ? items
      : items.filter((item) => item.divisionSlug === activeDivision);

  return (
    <div>
      <div className="mb-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveDivision("all")}
          className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
            activeDivision === "all"
              ? "bg-[#121417] text-white"
              : "border border-[#DFDAD0] bg-white text-[#5A606A] hover:text-[#121417]"
          }`}
        >
          All Divisions ({items.length})
        </button>
        {divisions.map((div) => (
          <button
            key={div.slug}
            type="button"
            onClick={() => setActiveDivision(div.slug)}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
              activeDivision === div.slug
                ? "bg-[#176B4E] text-white"
                : "border border-[#DFDAD0] bg-white text-[#5A606A] hover:text-[#121417]"
            }`}
          >
            {div.name}
          </button>
        ))}
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((item) => {
          const colors = getAccessibleSpecimenTheme(item.previewTheme);
          return (
            <div
              key={item.id}
              className="group overflow-hidden rounded-xl border border-[#DFDAD0] bg-white transition hover:border-[#121417]"
            >
              {/* Simulated physical print job specimen */}
              <div
                className="relative flex h-44 items-center justify-center p-6 industrial-grid"
                style={{ backgroundColor: "#EFECE4" }}
              >
                <div
                  className="flex h-28 w-48 flex-col justify-between rounded-lg p-3.5 shadow-md transition-transform group-hover:-translate-y-1"
                  style={{
                    backgroundColor: colors.bg,
                    color: colors.cardInk,
                    border: "1px solid rgba(0,0,0,0.12)",
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="font-mono-tech rounded px-1.5 py-0.5 text-[10px] font-bold"
                      style={{
                        backgroundColor: colors.accentBg,
                        color: colors.accentInk,
                      }}
                    >
                      {item.previewTheme.sampleTitle}
                    </span>
                    <span className="font-mono-tech text-[10px]">
                      {item.dimensionsLabel}
                    </span>
                  </div>
                  <div className="font-display text-3xl font-bold tracking-tight">
                    {item.previewTheme.sampleCode}
                  </div>
                </div>
              </div>

              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono-tech text-[11px] uppercase tracking-wider text-[#176B4E]">
                      {item.clientLabel}
                    </p>
                    <h3 className="font-display mt-0.5 text-base font-bold text-[#121417]">
                      {item.title}
                    </h3>
                  </div>
                  <Link
                    href={`/divisions/${item.divisionSlug}`}
                    aria-label={`Explore ${item.title} division`}
                    className="rounded-md border border-[#DFDAD0] p-1.5 text-[#5A606A] hover:border-[#121417] hover:text-[#121417]"
                    title="Open division"
                  >
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </div>
                <p className="mt-2 text-xs text-[#5A606A]">{item.specsText}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
