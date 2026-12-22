"use client";

import {
  Download,
  FileArchive,
  FileOutput,
  Lock,
  Sparkles,
  Unlock,
} from "lucide-react";
import { ProofSvgPreview } from "@/components/designer/ProofSvgPreview";
import { PipelineStage, ProductDefinition } from "@/lib/domain/types";
import { EnrichedAdminJob } from "@/lib/services/admin-service";

const STAGES: PipelineStage[] = [
  "QUOTE",
  "ORDER",
  "ARTWORK",
  "PROOF",
  "PRODUCTION",
  "COMPLETED",
];

interface AdminJobCardProps {
  job: EnrichedAdminJob;
  product: ProductDefinition | undefined;
  isExpanded: boolean;
  busy: boolean;
  onToggleExpand: () => void;
  onAdvanceStage: (orderId: string, stage: PipelineStage) => void;
  onGenerateFiles: (orderId: string) => void;
  onPublishRevision: (job: EnrichedAdminJob) => void;
}

export function AdminJobCard({
  job,
  product,
  isExpanded,
  busy,
  onToggleExpand,
  onAdvanceStage,
  onGenerateFiles,
  onPublishRevision,
}: AdminJobCardProps) {
  const { order, latestProof, approvedProof, productionFiles } = job;

  return (
    <div
      data-testid={`admin-job-${order.orderNumber}`}
      className="overflow-hidden rounded-xl border border-[#DFDAD0] bg-white"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono-tech text-sm font-bold text-[#121417]">
              {order.orderNumber}
            </span>
            <span className="font-mono-tech rounded bg-[#121417] px-2 py-0.5 text-[10px] font-semibold text-white">
              {order.pipelineStage}
            </span>
            {approvedProof ? (
              <span className="font-mono-tech inline-flex items-center gap-1 rounded bg-[#176B4E]/15 px-2 py-0.5 text-[10px] font-semibold text-[#176B4E]">
                <Unlock className="h-3 w-3" />
                FILES UNLOCKED (v{approvedProof.version})
              </span>
            ) : (
              <span className="font-mono-tech inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                <Lock className="h-3 w-3" />
                LOCKED ({latestProof?.status ?? "NO PROOF"})
              </span>
            )}
            {latestProof?.csvRows?.length ? (
              <span className="font-mono-tech rounded border border-[#176B4E]/30 px-2 py-0.5 text-[10px] font-semibold text-[#176B4E]">
                CSV: {latestProof.csvRows.length} rows
              </span>
            ) : null}
          </div>
          <p className="font-display text-base font-bold">
            {order.productName ?? order.productId} ·{" "}
            {order.pricingSnapshot.quantity} units · £
            {order.pricingSnapshot.totalIncVat.toFixed(2)}
          </p>
          <p className="font-mono-tech text-xs text-[#5A606A]">
            {order.customerName} ({order.customerEmail}) ·{" "}
            {order.pricingSnapshot.effectiveWidthMm}×
            {order.pricingSnapshot.effectiveHeightMm}mm · Folder:{" "}
            {order.outputFolderName}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label={`Advance pipeline for ${order.orderNumber}`}
            value={order.pipelineStage}
            disabled={busy}
            onChange={(e) =>
              onAdvanceStage(order.id, e.target.value as PipelineStage)
            }
            className="rounded-lg border border-[#DFDAD0] bg-[#F5F2EB] px-2.5 py-2 text-xs font-semibold"
          >
            {STAGES.map((st) => (
              <option key={st} value={st}>
                Stage: {st}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={busy}
            onClick={() => onGenerateFiles(order.id)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              approvedProof
                ? "bg-[#D65127] text-white hover:bg-[#BD421B]"
                : "border border-[#DFDAD0] bg-[#F5F2EB] text-[#5A606A]"
            }`}
          >
            <FileOutput className="h-3.5 w-3.5" />
            {busy
              ? "Generating..."
              : productionFiles.length > 0
                ? "Regenerate Print Files"
                : "Generate Print Files"}
          </button>

          <button
            type="button"
            onClick={onToggleExpand}
            className="rounded-lg border border-[#DFDAD0] px-3 py-2 text-xs font-semibold hover:border-[#121417]"
          >
            {isExpanded ? "Hide Details" : "Inspect"}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="grid gap-6 border-t border-[#DFDAD0] bg-[#F5F2EB]/45 p-5 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono-tech text-xs font-bold uppercase">
                Proof v{latestProof?.version ?? 1} Artwork
              </span>
              {latestProof && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onPublishRevision(job)}
                  className="inline-flex items-center gap-1 rounded border border-[#121417] bg-white px-2.5 py-1 text-[11px] font-semibold hover:bg-[#121417] hover:text-white"
                >
                  <Sparkles className="h-3 w-3" />
                  Publish v{latestProof.version + 1} Revision
                </button>
              )}
            </div>
            {product && latestProof && (
              <div className="rounded-lg border border-[#DFDAD0] bg-[#EFECE4] p-3">
                <ProofSvgPreview
                  product={product}
                  design={latestProof.design}
                  csvRow={latestProof.csvRows?.[0] ?? null}
                  showGuides={true}
                />
              </div>
            )}
          </div>

          <div className="space-y-4 lg:col-span-7">
            <div>
              <p className="font-mono-tech text-xs font-bold uppercase text-[#121417]">
                Production Output Directory: {order.outputFolderName}
              </p>
              {productionFiles.length === 0 ? (
                <div className="mt-2 rounded-lg border border-dashed border-[#DFDAD0] bg-white p-4 text-xs text-[#5A606A]">
                  {approvedProof
                    ? 'Proof is approved! Click "Generate Print Files" above to render 300/600 DPI PDF, PNG, and per-row CSV outputs.'
                    : "Production files are locked until the customer approves the active proof version."}
                </div>
              ) : (
                <div className="mt-2 space-y-2">
                  {productionFiles.map((file) => (
                    <div
                      key={file.id}
                      className="flex items-center justify-between rounded-lg border border-[#DFDAD0] bg-white px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <FileArchive className="h-4 w-4 text-[#176B4E]" />
                        <div>
                          <p className="font-mono-tech font-semibold text-[#121417]">
                            {file.fileName}
                          </p>
                          <p className="font-mono-tech text-[10px] text-[#5A606A]">
                            {file.fileKind} · {file.dpi} DPI · {file.bleedMm}mm
                            Bleed · {(file.byteSize / 1024).toFixed(1)} KB
                          </p>
                        </div>
                      </div>
                      <a
                        href={`/api/admin/orders/${order.id}/production-files?fileId=${file.id}`}
                        className="inline-flex items-center gap-1 rounded-md bg-[#176B4E] px-3 py-1.5 font-semibold text-white hover:bg-[#12563E]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <p className="font-mono-tech text-[11px] font-bold uppercase text-[#5A606A]">
                Audit Trail
              </p>
              <div className="mt-1.5 space-y-1 rounded-lg border border-[#DFDAD0] bg-white p-3 text-xs">
                {job.logs.map((l) => (
                  <div key={l.id} className="flex justify-between">
                    <span>
                      <strong className="font-mono-tech">
                        v{l.version} {l.action}
                      </strong>{" "}
                      ({l.actorEmail}): {l.note}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
