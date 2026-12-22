"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Division, GalleryItem } from "@/lib/domain/types";

interface WorkGalleryProps {
  divisions: Division[];
  items: GalleryItem[];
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
        {filtered.map((item) => (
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
                  backgroundColor: item.previewTheme.bg,
                  color: item.previewTheme.ink,
                  border: "1px solid rgba(0,0,0,0.12)",
                }}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="font-mono-tech rounded px-1.5 py-0.5 text-[10px] font-bold"
                    style={{
                      backgroundColor: item.previewTheme.accent,
                      color:
                        item.previewTheme.accent === "#F5F2EB"
                          ? "#121417"
                          : "#FFFFFF",
                    }}
                  >
                    {item.previewTheme.sampleTitle}
                  </span>
                  <span className="font-mono-tech text-[10px] opacity-70">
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
                  <h4 className="font-display mt-0.5 text-base font-bold text-[#121417]">
                    {item.title}
                  </h4>
                </div>
                <Link
                  href={`/divisions/${item.divisionSlug}`}
                  className="rounded-md border border-[#DFDAD0] p-1.5 text-[#5A606A] hover:border-[#121417] hover:text-[#121417]"
                  title="Open division"
                >
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
              <p className="mt-2 text-xs text-[#5A606A]">{item.specsText}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
