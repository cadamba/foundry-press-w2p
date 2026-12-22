"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React, {
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileSpreadsheet,
  ImagePlus,
  Layers,
  Lock,
  Plus,
  RotateCcw,
  Sliders,
  Type,
  Upload,
} from "lucide-react";
import {
  buildDefaultDesignForProduct,
  clampElementToSafeZone,
  getEffectiveTrimDimensions,
  getProductZoneGeometry,
  sanitizeDesignToPrintZones,
} from "@/lib/domain/constraints";
import { calculatePricing, normalizeConfig } from "@/lib/domain/pricing";
import {
  CsvMergeRow,
  DesignDocument,
  DesignElement,
  DesignTextElement,
  ProductConfig,
  ProductDefinition,
  UserProfile,
} from "@/lib/domain/types";
import { DesignerCsvPanel } from "./DesignerCsvPanel";
import { DesignerDesignPanel } from "./DesignerDesignPanel";
import { DesignerSpecsPanel } from "./DesignerSpecsPanel";
import { ProofSvgPreview } from "./ProofSvgPreview";
import { signalNavigationStart } from "../layout/NavigationProgress";

interface PrintDesignerWorkspaceProps {
  product: ProductDefinition;
  initialConfig: Partial<ProductConfig>;
  initialDesign?: DesignDocument | null;
  initialCsvRows?: CsvMergeRow[] | null;
  currentUser: UserProfile | null;
}

export function PrintDesignerWorkspace({
  product,
  initialConfig,
  initialDesign,
  initialCsvRows,
  currentUser,
}: PrintDesignerWorkspaceProps) {
  const router = useRouter();
  const svgRef = useRef<SVGSVGElement | null>(null);

  const [config, setConfig] = useState<ProductConfig>(() =>
    normalizeConfig(product, initialConfig)
  );
  const [design, setDesign] = useState<DesignDocument>(() =>
    initialDesign
      ? sanitizeDesignToPrintZones(product, initialDesign)
      : buildDefaultDesignForProduct(product, initialConfig)
  );
  const [selectedId, setSelectedId] = useState<string | null>(
    () => design.elements[0]?.id ?? null
  );
  const [activeTab, setActiveTab] = useState<"specs" | "design" | "csv">(
    "design"
  );
  const [proofPreviewMode, setProofPreviewMode] = useState(false);

  const [csvRows, setCsvRows] = useState<CsvMergeRow[] | null>(
    initialCsvRows ?? null
  );
  const [csvRowIdx, setCsvRowIdx] = useState(0);

  const [designTitle, setDesignTitle] = useState(`${product.name} Custom`);
  const [customerNote, setCustomerNote] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [draftDismissed, setDraftDismissed] = useState(false);
  const draftStorageKey = `fp_w2p_draft_${product.slug}`;

  const hasSavedDraft = useSyncExternalStore(
    () => () => {},
    () =>
      !initialDesign &&
      typeof window !== "undefined" &&
      Boolean(window.sessionStorage.getItem(draftStorageKey)),
    () => false
  );

  const dragRef = useRef<{
    elementId: string;
    startClientX: number;
    startClientY: number;
    origXMm: number;
    origYMm: number;
  } | null>(null);

  function persistDraftSnapshot() {
    try {
      window.sessionStorage.setItem(
        draftStorageKey,
        JSON.stringify({ config, design, csvRows })
      );
    } catch {
      // Ignore quota errors
    }
  }

  function restoreSavedDraft() {
    try {
      const raw = window.sessionStorage.getItem(draftStorageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        config?: ProductConfig;
        design?: DesignDocument;
        csvRows?: CsvMergeRow[] | null;
      };
      if (parsed.config) setConfig(normalizeConfig(product, parsed.config));
      if (parsed.design)
        setDesign(sanitizeDesignToPrintZones(product, parsed.design));
      if (parsed.csvRows) setCsvRows(parsed.csvRows);
      setDraftDismissed(true);
      setStatusMsg("Restored your previous browser draft.");
    } catch {
      setDraftDismissed(true);
    }
  }

  function discardSavedDraft() {
    try {
      window.sessionStorage.removeItem(draftStorageKey);
    } catch {
      // Ignore
    }
    setDraftDismissed(true);
  }

  const normalizedConfig = useMemo(
    () => normalizeConfig(product, config),
    [product, config]
  );
  const pricing = useMemo(
    () => calculatePricing(product, normalizedConfig),
    [product, normalizedConfig]
  );
  const zoneGeometry = useMemo(
    () => getProductZoneGeometry(product, design.widthMm, design.heightMm),
    [product, design.widthMm, design.heightMm]
  );
  const selectedElement = useMemo(
    () => design.elements.find((e) => e.id === selectedId) ?? null,
    [design.elements, selectedId]
  );

  function applyConfigDimensions(nextCfg: ProductConfig) {
    setConfig(nextCfg);
    const nextTrim = getEffectiveTrimDimensions(product, nextCfg);
    setDesign((prev) => {
      const ratioX = nextTrim.widthMm / prev.widthMm;
      const ratioY = nextTrim.heightMm / prev.heightMm;
      return sanitizeDesignToPrintZones(product, {
        ...prev,
        widthMm: nextTrim.widthMm,
        heightMm: nextTrim.heightMm,
        elements: prev.elements.map((el) => ({
          ...el,
          xMm: el.xMm * ratioX,
          yMm: el.yMm * ratioY,
          widthMm: el.widthMm * ratioX,
          heightMm: el.heightMm * ratioY,
        })),
      });
    });
  }

  function updateElement(
    id: string,
    updater: (el: DesignElement) => DesignElement
  ) {
    setDesign((prev) => {
      const geom = getProductZoneGeometry(product, prev.widthMm, prev.heightMm);
      return {
        ...prev,
        elements: prev.elements.map((el) =>
          el.id === id ? clampElementToSafeZone(updater(el), geom.safeZone) : el
        ),
      };
    });
  }

  function handlePointerDownElement(
    e: React.PointerEvent<SVGGElement>,
    el: DesignElement
  ) {
    if (proofPreviewMode) return;
    e.stopPropagation();
    setSelectedId(el.id);
    dragRef.current = {
      elementId: el.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origXMm: el.xMm,
      origYMm: el.yMm,
    };
    (e.currentTarget as unknown as HTMLElement).setPointerCapture?.(e.pointerId);
  }

  function handleSvgPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    const svg = svgRef.current;
    if (!drag || !svg) return;

    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dxMm =
      (e.clientX - drag.startClientX) *
      (zoneGeometry.totalWithBleedWidthMm / rect.width);
    const dyMm =
      (e.clientY - drag.startClientY) *
      (zoneGeometry.totalWithBleedHeightMm / rect.height);

    updateElement(drag.elementId, (el) => ({
      ...el,
      xMm: drag.origXMm + dxMm,
      yMm: drag.origYMm + dyMm,
    }));
  }

  function addTextElement() {
    const safe = zoneGeometry.safeZone;
    const newEl: DesignTextElement = clampElementToSafeZone(
      {
        id: `txt-${Date.now()}`,
        type: "text",
        zoneId: "primary",
        label: "Custom Text",
        text: "CUSTOM PRINT TEXT",
        xMm: safe.xMm + 4,
        yMm: safe.yMm + 4,
        widthMm: Math.min(70, safe.widthMm * 0.7),
        heightMm: Math.min(18, safe.heightMm * 0.3),
        rotationDeg: 0,
        opacity: 1,
        fontFamily: "Space Grotesk",
        fontSizePt: 14,
        minFontSizePt: 6,
        maxFontSizePt: 36,
        minTrackingEm: -0.03,
        maxTrackingEm: 0.1,
        shrinkToFit: true,
        color: design.backgroundColor === "#FFFFFF" ? "#121417" : "#F5F2EB",
        align: "center",
        fontWeight: "700",
        uppercase: false,
      },
      safe
    );
    setDesign((prev) => ({ ...prev, elements: [...prev.elements, newEl] }));
    setSelectedId(newEl.id);
    setActiveTab("design");
  }

  function deleteSelectedElement() {
    if (!selectedId) return;
    setDesign((prev) => ({
      ...prev,
      elements: prev.elements.filter((e) => e.id !== selectedId),
    }));
    setSelectedId(null);
  }

  async function handleArtworkUpload(
    file: File,
    targetMode: "logo-layer" | "full-upload"
  ) {
    setErrorMsg(null);
    setStatusMsg(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/uploads/artwork", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (res.status === 401) {
        persistDraftSnapshot();
        throw new Error(
          "Please sign in first to upload custom artwork — your layout draft has been saved."
        );
      }
      if (!res.ok) throw new Error(data.error ?? "Upload failed.");

      if (targetMode === "full-upload") {
        setDesign((prev) => ({
          ...prev,
          uploadedArtwork: {
            fileName: data.fileName,
            mimeType: data.mimeType,
            storagePath: data.storagePath,
            previewDataUrl: data.previewDataUrl,
          },
        }));
        setStatusMsg(
          `Uploaded finished artwork "${data.fileName}" — locked inside trim bounds.`
        );
      } else {
        const safe = zoneGeometry.safeZone;
        const imgEl = clampElementToSafeZone(
          {
            id: `img-${Date.now()}`,
            type: "image",
            zoneId: "primary",
            label: data.fileName,
            xMm: safe.xMm + safe.widthMm * 0.25,
            yMm: safe.yMm + safe.heightMm * 0.25,
            widthMm: Math.min(40, safe.widthMm * 0.45),
            heightMm: Math.min(28, safe.heightMm * 0.45),
            rotationDeg: 0,
            opacity: 1,
            srcDataUrl: data.previewDataUrl,
            fileName: data.fileName,
            mimeType: data.mimeType,
          },
          safe
        );
        setDesign((prev) => ({ ...prev, elements: [...prev.elements, imgEl] }));
        setSelectedId(imgEl.id);
        setStatusMsg(`Logo "${data.fileName}" placed inside safe print zone.`);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Upload error.");
    } finally {
      setUploading(false);
    }
  }

  async function handleCsvUpload(fileOrText: File | string) {
    setErrorMsg(null);
    setStatusMsg(null);
    setUploading(true);
    try {
      const res =
        typeof fileOrText === "string"
          ? await fetch("/api/uploads/csv", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ csvText: fileOrText }),
            })
          : await (() => {
              const fd = new FormData();
              fd.append("file", fileOrText);
              return fetch("/api/uploads/csv", { method: "POST", body: fd });
            })();

      const data = await res.json();
      if (res.status === 401) {
        persistDraftSnapshot();
        throw new Error(
          "Please sign in first to parse CSV files — your layout draft has been saved."
        );
      }
      if (!res.ok) throw new Error(data.error ?? "CSV parse failed.");
      setCsvRows(data.rows);
      setCsvRowIdx(0);
      setStatusMsg(
        `CSV merged ${data.totalRows} rows (${data.headers.join(", ")}). Previewing Row 1.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "CSV error.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSaveDesign() {
    if (!currentUser) {
      persistDraftSnapshot();
      signalNavigationStart();
      router.push(`/login?redirect=/configure/${product.slug}`);
      return;
    }
    setErrorMsg(null);
    setStatusMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/designs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          title: designTitle,
          config: normalizedConfig,
          design,
          csvRows,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to save design.");
      window.sessionStorage.removeItem(draftStorageKey);
      setStatusMsg(`Saved "${data.design.title}" to your account library.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmitOrder(kind: "CHECKOUT" | "QUOTE") {
    if (!currentUser) {
      persistDraftSnapshot();
      signalNavigationStart();
      router.push(`/login?redirect=/configure/${product.slug}`);
      return;
    }
    setErrorMsg(null);
    setStatusMsg(null);
    setSubmitting(true);
    try {
      const endpoint = kind === "CHECKOUT" ? "/api/checkout" : "/api/orders";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          config: normalizedConfig,
          design,
          csvRows,
          customerNote,
          designTitle,
          saveToLibrary: true,
          mode: kind === "QUOTE" ? "QUOTE" : "ORDER",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Order submission failed.");
      window.sessionStorage.removeItem(draftStorageKey);
      if (kind === "CHECKOUT" && data.checkoutUrl) {
        if (data.checkoutUrl.startsWith("http")) {
          window.location.href = data.checkoutUrl;
          return;
        }
        signalNavigationStart();
        router.push(data.checkoutUrl);
        return;
      }
      signalNavigationStart();
      router.push(`/dashboard?quote=created&order=${data.order.orderNumber}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href={`/divisions/${product.divisionSlug}`}
            className="font-mono-tech text-xs font-semibold uppercase tracking-wider text-[#176B4E] hover:underline"
          >
            ← {product.divisionSlug.replace(/-/g, " ")}
          </Link>
          <h1 className="font-display mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            {product.name}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-tech rounded-md border border-[#DFDAD0] bg-white px-3 py-1.5 text-xs font-semibold">
            {design.widthMm} × {design.heightMm} mm · {product.dpi} DPI ·{" "}
            {product.bleedMm}mm Bleed
          </span>
          <button
            type="button"
            onClick={() => setProofPreviewMode((m) => !m)}
            className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition ${
              proofPreviewMode
                ? "border-[#176B4E] bg-[#176B4E] text-white"
                : "border-[#DFDAD0] bg-white text-[#121417] hover:border-[#121417]"
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            {proofPreviewMode ? "Proof Mode (Clean)" : "Edit Mode (Guides On)"}
          </button>
        </div>
      </div>

      {hasSavedDraft && !draftDismissed && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#DFDAD0] bg-white px-4 py-2.5 text-xs">
          <span className="text-[#121417]">
            An unsaved design draft from your previous session is available.
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={restoreSavedDraft}
              className="rounded-md bg-[#176B4E] px-3 py-1 font-semibold text-white hover:bg-[#12563E]"
            >
              Restore Draft
            </button>
            <button
              type="button"
              onClick={discardSavedDraft}
              className="rounded-md border border-[#DFDAD0] px-3 py-1 font-medium text-[#5A606A] hover:text-[#121417]"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="mb-5 flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
      {statusMsg && (
        <div className="mb-5 flex items-center gap-2 rounded-lg border border-[#176B4E]/40 bg-[#176B4E]/10 px-4 py-3 text-sm text-[#176B4E]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* LEFT: Interactive Print Canvas */}
        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-xl border border-[#DFDAD0] bg-white p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-[#5A606A]">
                <Lock className="h-3.5 w-3.5 text-[#176B4E]" />
                <span>
                  Elements auto-lock inside Safe Zone ({zoneGeometry.safeZone.widthMm}
                  ×{zoneGeometry.safeZone.heightMm}mm)
                </span>
              </div>
              <div className="font-mono-tech flex items-center gap-3 text-[11px]">
                <span className="flex items-center gap-1">
                  <span className="inline-block h-2.5 w-2.5 border border-dashed border-[#D65127]" />
                  Bleed
                </span>
                <span className="flex items-center gap-1">
                  <span className="inline-block h-2.5 w-2.5 border border-[#121417]" />
                  Trim
                </span>
                <span className="flex items-center gap-1">
                  <span className="inline-block h-2.5 w-2.5 border border-dashed border-[#176B4E]" />
                  Safe Print
                </span>
              </div>
            </div>

            <div
              className="industrial-grid flex items-center justify-center rounded-lg border border-[#DFDAD0] bg-[#EFECE4] p-4 sm:p-6"
              onPointerMove={handleSvgPointerMove}
              onPointerUp={() => {
                dragRef.current = null;
              }}
              onPointerLeave={() => {
                dragRef.current = null;
              }}
            >
              <div className="w-full max-w-xl">
                <ProofSvgPreview
                  svgRef={svgRef}
                  product={product}
                  design={design}
                  csvRow={csvRows?.[csvRowIdx] ?? null}
                  selectedId={proofPreviewMode ? null : selectedId}
                  showGuides={!proofPreviewMode}
                  onSelectElement={(id) => setSelectedId(id)}
                  onPointerDownElement={handlePointerDownElement}
                />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#DFDAD0] pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={addTextElement}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#DFDAD0] bg-[#F5F2EB] px-3 py-1.5 text-xs font-semibold hover:border-[#121417]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Text
                </button>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#DFDAD0] bg-[#F5F2EB] px-3 py-1.5 text-xs font-semibold hover:border-[#121417]">
                  <ImagePlus className="h-3.5 w-3.5 text-[#176B4E]" />
                  Add Logo (PNG/SVG)
                  <input
                    type="file"
                    accept=".png,.jpg,.jpeg,.svg"
                    className="hidden"
                    disabled={uploading}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleArtworkUpload(f, "logo-layer");
                      e.target.value = "";
                    }}
                  />
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#DFDAD0] bg-white px-3 py-1.5 text-xs font-semibold hover:border-[#121417]">
                  <Upload className="h-3.5 w-3.5 text-[#D65127]" />
                  Upload Full Artwork (PDF/SVG/AI/PNG)
                  <input
                    type="file"
                    accept=".pdf,.svg,.ai,.png,.jpg,.jpeg"
                    className="hidden"
                    disabled={uploading}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleArtworkUpload(f, "full-upload");
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>

              <button
                type="button"
                onClick={() => {
                  const reset = buildDefaultDesignForProduct(
                    product,
                    normalizedConfig
                  );
                  setDesign(reset);
                  setSelectedId(reset.elements[0]?.id ?? null);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#5A606A] hover:text-[#121417]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Template
              </button>
            </div>

            {design.uploadedArtwork && (
              <div className="mt-3 flex items-center justify-between rounded-md border border-[#176B4E]/30 bg-[#176B4E]/10 px-3 py-2 text-xs">
                <span>
                  Attached file: <strong>{design.uploadedArtwork.fileName}</strong>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setDesign((prev) => ({
                      ...prev,
                      uploadedArtwork: undefined,
                    }))
                  }
                  className="font-semibold text-red-700 hover:underline"
                >
                  Remove upload
                </button>
              </div>
            )}
          </div>

          {csvRows && csvRows.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#176B4E]/40 bg-[#176B4E]/10 px-4 py-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#176B4E]">
                <FileSpreadsheet className="h-4 w-4" />
                <span>
                  CSV Variable Merge Active: {csvRows.length} rows (auto-fit
                  preview)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={csvRowIdx <= 0}
                  onClick={() => setCsvRowIdx((i) => Math.max(0, i - 1))}
                  className="rounded border border-[#176B4E]/40 bg-white p-1 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="font-mono-tech text-xs font-bold">
                  Row {csvRowIdx + 1} / {csvRows.length}
                </span>
                <button
                  type="button"
                  disabled={csvRowIdx >= csvRows.length - 1}
                  onClick={() =>
                    setCsvRowIdx((i) => Math.min(csvRows.length - 1, i + 1))
                  }
                  className="rounded border border-[#176B4E]/40 bg-white p-1 disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: Tabbed Controls & Checkout */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-xl border border-[#DFDAD0] bg-white">
            <div className="grid grid-cols-3 rounded-t-xl border-b border-[#DFDAD0] bg-[#F5F2EB]/60 p-1">
              {[
                { id: "design", label: "Design", icon: Type },
                { id: "specs", label: "Size & Qty", icon: Sliders },
                { id: "csv", label: "CSV Merge", icon: FileSpreadsheet },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id as typeof activeTab)}
                    className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                      activeTab === t.id
                        ? "bg-white text-[#121417] shadow-xs"
                        : "text-[#5A606A] hover:text-[#121417]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div className="p-4 sm:p-5">
              {activeTab === "design" && (
                <DesignerDesignPanel
                  backgroundColor={design.backgroundColor}
                  elements={design.elements}
                  selectedElement={selectedElement}
                  safeZone={zoneGeometry.safeZone}
                  onChangeBackground={(hex) =>
                    setDesign((prev) => ({ ...prev, backgroundColor: hex }))
                  }
                  onSelectElement={(id) => setSelectedId(id)}
                  onUpdateElement={updateElement}
                  onDeleteSelected={deleteSelectedElement}
                />
              )}

              {activeTab === "specs" && (
                <DesignerSpecsPanel
                  product={product}
                  config={config}
                  normalizedConfig={normalizedConfig}
                  pricing={pricing}
                  onApplyConfigDimensions={applyConfigDimensions}
                  onChangeConfig={setConfig}
                />
              )}

              {activeTab === "csv" && (
                <DesignerCsvPanel
                  product={product}
                  csvRows={csvRows}
                  csvRowIdx={csvRowIdx}
                  uploading={uploading}
                  onUploadCsv={handleCsvUpload}
                  onClearCsv={() => setCsvRows(null)}
                  onSelectCsvRow={setCsvRowIdx}
                />
              )}
            </div>
          </div>

          <div className="space-y-4 rounded-xl border border-[#DFDAD0] bg-white p-5">
            <div className="flex items-baseline justify-between border-b border-[#DFDAD0] pb-3">
              <div>
                <p className="font-mono-tech text-[11px] uppercase tracking-wider text-[#5A606A]">
                  {pricing.quantity} units · {pricing.discountPercent}% vol
                  discount
                </p>
                <p className="font-display text-lg font-bold">
                  Order Total (Inc. VAT)
                </p>
              </div>
              <div className="text-right">
                <p className="font-mono-tech text-2xl font-bold text-[#121417]">
                  £{pricing.totalIncVat.toFixed(2)}
                </p>
                <p className="font-mono-tech text-[11px] text-[#5A606A]">
                  Ex-VAT £{pricing.subtotalExVat.toFixed(2)} · VAT £
                  {pricing.vatAmount.toFixed(2)}
                </p>
              </div>
            </div>

            <div className="grid gap-2.5">
              <input
                type="text"
                placeholder="Design name for saved library"
                value={designTitle}
                onChange={(e) => setDesignTitle(e.target.value)}
                className="w-full rounded-lg border border-[#DFDAD0] px-3 py-2 text-xs font-medium focus:border-[#176B4E] focus:outline-none"
              />
              <input
                type="text"
                placeholder="Optional production / proof note"
                value={customerNote}
                onChange={(e) => setCustomerNote(e.target.value)}
                className="w-full rounded-lg border border-[#DFDAD0] px-3 py-2 text-xs focus:border-[#176B4E] focus:outline-none"
              />
            </div>

            <div className="space-y-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleSubmitOrder("CHECKOUT")}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#B83B14] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#9D3110] disabled:opacity-60"
              >
                <Layers className="h-4 w-4" />
                {currentUser
                  ? submitting
                    ? "Processing Checkout..."
                    : "Checkout & Submit Proof v1"
                  : "Sign in to Checkout & Proof"}
                <ArrowRight className="h-4 w-4" />
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSaveDesign}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#DFDAD0] bg-[#F5F2EB] px-3 py-2 text-xs font-semibold text-[#121417] hover:border-[#121417] disabled:opacity-60"
                >
                  <Bookmark className="h-3.5 w-3.5 text-[#176B4E]" />
                  Save Design
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSubmitOrder("QUOTE")}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#DFDAD0] bg-white px-3 py-2 text-xs font-semibold text-[#121417] hover:border-[#121417] disabled:opacity-60"
                >
                  Save as Quote
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
