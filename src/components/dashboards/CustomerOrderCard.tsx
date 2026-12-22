"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Clock,
  Download,
  MessageSquareWarning,
  RefreshCw,
} from "lucide-react";
import { ProofSvgPreview } from "@/components/designer/ProofSvgPreview";
import { Badge, Button, Card, TextInput, buttonClassName } from "@/components/ui";
import { PipelineStage, ProductDefinition } from "@/lib/domain/types";
import { EnrichedCustomerOrder } from "@/lib/services/order-service";

const UTC_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function formatUtcDate(isoTimestamp: string): string {
  const d = new Date(isoTimestamp);
  if (Number.isNaN(d.getTime())) return "";
  const day = String(d.getUTCDate()).padStart(2, "0");
  const month = UTC_MONTHS[d.getUTCMonth()] ?? "";
  return `${day} ${month} ${d.getUTCFullYear()}`;
}

const PIPELINE_STEPS: PipelineStage[] = [
  "QUOTE",
  "ORDER",
  "ARTWORK",
  "PROOF",
  "PRODUCTION",
  "COMPLETED",
];

interface CustomerOrderCardProps {
  item: EnrichedCustomerOrder;
  product: ProductDefinition | undefined;
  busyId: string | null;
  onProofAction: (
    orderId: string,
    proofVersionId: string,
    action: "APPROVE" | "REQUEST_CHANGES",
    note: string
  ) => void;
  onReorder: (orderId: string) => void;
}

export function CustomerOrderCard({
  item,
  product,
  busyId,
  onProofAction,
  onReorder,
}: CustomerOrderCardProps) {
  const { order, proofs, logs } = item;
  const latestProof = proofs[0] ?? null;
  const [selectedProofId, setSelectedProofId] = useState<string | null>(null);
  const [note, setNote] = useState("");

  const viewedProof =
    proofs.find((p) => p.id === selectedProofId) ?? latestProof;
  const currentStageIdx = PIPELINE_STEPS.indexOf(order.pipelineStage);

  return (
    <Card padding="none" className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DFDAD0] bg-[#F5F2EB]/70 px-5 py-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono-tech text-sm font-bold text-[#121417]">
              {order.orderNumber}
            </span>
            <Badge tone="forest">{order.pipelineStage}</Badge>
            <Badge tone="neutral">PAYMENT: {order.paymentStatus}</Badge>
          </div>
          <h3 className="font-display mt-1 text-lg font-bold">
            {order.productName ?? order.productId} ·{" "}
            {order.pricingSnapshot.quantity} units
          </h3>
          <p className="font-mono-tech text-xs text-[#5A606A]">
            {order.pricingSnapshot.effectiveWidthMm}×
            {order.pricingSnapshot.effectiveHeightMm}mm ·{" "}
            {order.pricingSnapshot.materialName} ·{" "}
            {order.pricingSnapshot.finishName} · £
            {order.pricingSnapshot.totalIncVat.toFixed(2)} inc. VAT
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href={`/api/orders/${order.id}/invoice`}
            className={buttonClassName({ variant: "outline", size: "sm", className: "py-2" })}
          >
            <Download className="h-3.5 w-3.5" />
            Invoice PDF
          </a>
          <Button
            variant="dark"
            size="sm"
            disabled={busyId === order.id}
            onClick={() => onReorder(order.id)}
            className="py-2"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#F07B52]" />
            One-Click Reorder
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 border-b border-[#DFDAD0] px-5 py-3 sm:grid-cols-6">
        {PIPELINE_STEPS.map((st, idx) => (
          <div
            key={st}
            className={`font-mono-tech rounded px-2 py-1 text-center text-[10px] font-semibold ${
              idx <= currentStageIdx
                ? "bg-[#176B4E] text-white"
                : "bg-[#F5F2EB] text-[#5A606A]"
            }`}
          >
            {st}
          </div>
        ))}
      </div>

      {latestProof && viewedProof && (
        <div className="grid gap-6 p-5 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono-tech text-xs font-bold uppercase text-[#121417]">
                  Proof v{viewedProof.version}
                </span>
                {proofs.length > 1 && (
                  <div className="flex gap-1">
                    {proofs.map((pv) => (
                      <button
                        key={pv.id}
                        type="button"
                        onClick={() => setSelectedProofId(pv.id)}
                        className={`font-mono-tech rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                          viewedProof.id === pv.id
                            ? "bg-[#121417] text-white"
                            : "border border-[#DFDAD0] bg-white text-[#5A606A]"
                        }`}
                      >
                        v{pv.version}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <Badge
                tone={
                  viewedProof.status === "APPROVED"
                    ? "forest"
                    : viewedProof.status === "CHANGES_REQUESTED"
                      ? "warning"
                      : viewedProof.status === "SUPERSEDED"
                        ? "neutral"
                        : "signal"
                }
              >
                {viewedProof.status}
              </Badge>
            </div>
            {product && (
              <div className="rounded-lg border border-[#DFDAD0] bg-[#EFECE4] p-3">
                <ProofSvgPreview
                  product={product}
                  design={viewedProof.design}
                  csvRow={viewedProof.csvRows?.[0] ?? null}
                  showGuides={true}
                />
              </div>
            )}
          </div>

          <div className="flex flex-col justify-between space-y-4 lg:col-span-7">
            <div>
              <h4 className="font-display text-base font-bold">
                Proof Sign-Off & Version Control
              </h4>
              <p className="mt-1 text-xs text-[#5A606A]">
                Production print files remain locked until you officially approve
                a proof version. Every approval and revision request is
                audit-logged.
              </p>

              {latestProof.status === "PENDING_REVIEW" && (
                <div className="mt-4 space-y-3 rounded-lg border border-[#DFDAD0] bg-[#F5F2EB]/60 p-4">
                  <TextInput
                    type="text"
                    aria-label={`Proof note for ${order.orderNumber}`}
                    placeholder="Optional approval note or required change details..."
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="text-xs"
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={busyId === latestProof.id}
                      onClick={() =>
                        onProofAction(order.id, latestProof.id, "APPROVE", note)
                      }
                      className="px-4 py-2"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve Proof v{latestProof.version}
                    </Button>
                    <Button
                      variant="outline-signal"
                      size="sm"
                      disabled={busyId === latestProof.id}
                      onClick={() =>
                        onProofAction(
                          order.id,
                          latestProof.id,
                          "REQUEST_CHANGES",
                          note
                        )
                      }
                      className="px-4 py-2"
                    >
                      <MessageSquareWarning className="h-3.5 w-3.5" />
                      Request Changes
                    </Button>
                  </div>
                </div>
              )}

              {latestProof.status === "APPROVED" && (
                <div className="mt-4 rounded-lg border border-[#176B4E]/30 bg-[#176B4E]/10 px-4 py-3 text-xs text-[#176B4E]">
                  <strong>Proof v{latestProof.version} Approved</strong> — Sent
                  to production floor.
                </div>
              )}
            </div>

            <div>
              <p className="font-mono-tech mb-2 text-[11px] font-bold uppercase tracking-wider text-[#5A606A]">
                Proof Audit Log ({proofs.length} version
                {proofs.length === 1 ? "" : "s"})
              </p>
              <div className="max-h-36 space-y-1.5 overflow-auto rounded-lg border border-[#DFDAD0] bg-[#F5F2EB]/40 p-3">
                {logs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-start justify-between gap-2 text-xs"
                  >
                    <div className="flex items-start gap-1.5">
                      <Clock className="mt-0.5 h-3 w-3 shrink-0 text-[#5A606A]" />
                      <span>
                        <strong className="font-mono-tech">
                          v{log.version} {log.action}
                        </strong>{" "}
                        — {log.note || log.actorEmail}
                      </span>
                    </div>
                    <span className="font-mono-tech shrink-0 text-[10px] text-[#5A606A]">
                      {formatUtcDate(log.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
