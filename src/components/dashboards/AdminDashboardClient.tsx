"use client";

import { useState } from "react";
import {
  AlertCircle,
  Archive,
  BarChart3,
  CheckCircle2,
  Download,
  PackageCheck,
  Search,
  Settings,
  ShieldCheck,
} from "lucide-react";
import {
  Division,
  PipelineStage,
  ProductDefinition,
} from "@/lib/domain/types";
import {
  AdminAnalyticsSummary,
  EnrichedAdminJob,
} from "@/lib/services/admin-service";
import { AdminAnalyticsPanel } from "./AdminAnalyticsPanel";
import { AdminJobCard } from "./AdminJobCard";

interface AdminDashboardClientProps {
  initialJobs: EnrichedAdminJob[];
  initialAnalytics: AdminAnalyticsSummary;
  initialProducts: ProductDefinition[];
  divisions: Division[];
}

const STAGES: PipelineStage[] = [
  "QUOTE",
  "ORDER",
  "ARTWORK",
  "PROOF",
  "PRODUCTION",
  "COMPLETED",
];

export function AdminDashboardClient({
  initialJobs,
  initialAnalytics,
  initialProducts,
  divisions,
}: AdminDashboardClientProps) {
  const [jobs, setJobs] = useState<EnrichedAdminJob[]>(initialJobs);
  const [analytics, setAnalytics] =
    useState<AdminAnalyticsSummary>(initialAnalytics);
  const [products, setProducts] =
    useState<ProductDefinition[]>(initialProducts);

  const [activeTab, setActiveTab] = useState<
    "pipeline" | "archive" | "products" | "analytics"
  >("pipeline");
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState<string>("ALL");
  const [divisionFilter, setDivisionFilter] = useState<string>("ALL");
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(
    initialJobs[0]?.order.id ?? null
  );
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function refreshAdminData() {
    const [jobsRes, analyticsRes] = await Promise.all([
      fetch("/api/admin/orders", { cache: "no-store" }),
      fetch("/api/admin/analytics", { cache: "no-store" }),
    ]);
    if (jobsRes.ok) {
      const d = await jobsRes.json();
      setJobs(d.jobs);
    }
    if (analyticsRes.ok) {
      const a = await analyticsRes.json();
      setAnalytics(a);
    }
  }

  async function handleAdvanceStage(
    orderId: string,
    pipelineStage: PipelineStage
  ) {
    setError(null);
    setToast(null);
    setBusyOrderId(orderId);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/pipeline`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pipelineStage }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Stage update failed.");
      await refreshAdminData();
      setToast(
        `Order ${data.order.orderNumber} updated to ${pipelineStage} (email alert dispatched).`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update stage.");
    } finally {
      setBusyOrderId(null);
    }
  }

  async function handleGenerateProductionFiles(orderId: string) {
    setError(null);
    setToast(null);
    setBusyOrderId(orderId);
    try {
      const res = await fetch(
        `/api/admin/orders/${orderId}/production-files`,
        { method: "POST" }
      );
      const data = await res.json();
      if (!res.ok)
        throw new Error(data.error ?? "Print-file generation blocked.");
      await refreshAdminData();
      setToast(
        `Generated ${data.files.length} production artifacts in folder "${data.folderName}".`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Print-file generation failed."
      );
    } finally {
      setBusyOrderId(null);
    }
  }

  async function handlePublishAdminRevision(job: EnrichedAdminJob) {
    if (!job.latestProof) return;
    setError(null);
    setToast(null);
    setBusyOrderId(job.order.id);
    try {
      const res = await fetch(`/api/orders/${job.order.id}/proofs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "SUBMIT_REVISION",
          design: job.latestProof.design,
          csvRows: job.latestProof.csvRows,
          note: "Studio pre-press adjustment published for customer sign-off.",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to publish revision.");
      await refreshAdminData();
      setToast(
        `Published Proof v${data.proof.version} for ${job.order.orderNumber}.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Revision failed.");
    } finally {
      setBusyOrderId(null);
    }
  }

  async function handleUpdateProduct(
    product: ProductDefinition,
    patch: Partial<ProductDefinition>
  ) {
    setError(null);
    setToast(null);
    try {
      const res = await fetch("/api/admin/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: product.id, ...patch }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Product update failed.");
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? data.product : p))
      );
      setToast(`Updated ${data.product.name}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    }
  }

  async function handleToggleUserRole(
    userId: string,
    nextRole: "customer" | "admin"
  ) {
    setError(null);
    setToast(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, role: nextRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Role update failed.");
      await refreshAdminData();
      setToast(`Updated ${data.user.email} role to ${nextRole}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update role.");
    }
  }

  const filteredJobs = jobs.filter((job) => {
    if (activeTab === "archive" && job.order.pipelineStage !== "COMPLETED") {
      return false;
    }
    if (
      activeTab === "pipeline" &&
      stageFilter !== "ALL" &&
      job.order.pipelineStage !== stageFilter
    ) {
      return false;
    }
    if (
      divisionFilter !== "ALL" &&
      job.order.divisionSlug !== divisionFilter
    ) {
      return false;
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        job.order.orderNumber.toLowerCase().includes(q) ||
        (job.order.customerEmail ?? "").toLowerCase().includes(q) ||
        (job.order.customerName ?? "").toLowerCase().includes(q) ||
        (job.order.productName ?? "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-[#DFDAD0] bg-[#121417] p-6 text-[#F5F2EB]">
        <div>
          <span className="font-mono-tech inline-flex items-center gap-1.5 text-xs uppercase tracking-widest text-[#F07B52]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Internal Production Console (Admin Only)
          </span>
          <h1 className="font-display mt-1 text-2xl font-bold sm:text-3xl">
            Quote-to-Production Pipeline
          </h1>
          <p className="mt-1 text-xs text-[#A5AAB2]">
            Single source of truth for proof gates, server-side 300–600 DPI
            output, CSV batch generation, and Xero exports.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href="/api/admin/xero-export"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#176B4E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#12563E]"
          >
            <Download className="h-3.5 w-3.5" />
            Export Xero CSV
          </a>
          <a
            href="/api/admin/xero-export?format=json"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3.5 py-2 text-xs font-semibold text-[#F5F2EB] hover:bg-white/10"
          >
            Xero JSON Schema
          </a>
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#DFDAD0] bg-white p-4">
          <p className="font-mono-tech text-[11px] uppercase text-[#5A606A]">
            Total Revenue (Inc. VAT)
          </p>
          <p className="font-display mt-1 text-2xl font-bold text-[#121417]">
            £{analytics.summary.totalRevenueIncVat.toFixed(2)}
          </p>
          <p className="font-mono-tech text-[11px] text-[#5A606A]">
            Ex-VAT £{analytics.summary.totalRevenueExVat.toFixed(2)}
          </p>
        </div>
        <div className="rounded-xl border border-[#DFDAD0] bg-white p-4">
          <p className="font-mono-tech text-[11px] uppercase text-[#5A606A]">
            Total Jobs
          </p>
          <p className="font-display mt-1 text-2xl font-bold text-[#121417]">
            {analytics.summary.totalOrders}
          </p>
          <p className="font-mono-tech text-[11px] text-[#176B4E]">
            {analytics.summary.paidOrders} paid orders
          </p>
        </div>
        <div className="rounded-xl border border-[#DFDAD0] bg-white p-4">
          <p className="font-mono-tech text-[11px] uppercase text-[#5A606A]">
            Total Print Units
          </p>
          <p className="font-display mt-1 text-2xl font-bold text-[#121417]">
            {analytics.summary.totalUnitsProduced.toLocaleString("en-GB")}
          </p>
          <p className="font-mono-tech text-[11px] text-[#5A606A]">
            Across 6 print divisions
          </p>
        </div>
        <div className="rounded-xl border border-[#DFDAD0] bg-white p-4">
          <p className="font-mono-tech text-[11px] uppercase text-[#5A606A]">
            Ready for Press
          </p>
          <p className="font-display mt-1 text-2xl font-bold text-[#B83B14]">
            {jobs.filter((j) => j.readyForProduction).length}
          </p>
          <p className="font-mono-tech text-[11px] text-[#5A606A]">
            Proof approved & unlocked
          </p>
        </div>
      </div>

      {toast && (
        <div className="mt-5 flex items-center gap-2 rounded-lg border border-[#176B4E]/40 bg-[#176B4E]/10 px-4 py-3 text-sm text-[#176B4E]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
      {error && (
        <div className="mt-5 flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="mt-6 flex flex-wrap gap-2 border-b border-[#DFDAD0] pb-3">
        {[
          { id: "pipeline", label: "Job Pipeline", icon: PackageCheck },
          { id: "archive", label: "Completed Archive", icon: Archive },
          { id: "products", label: "Products & Pricing", icon: Settings },
          { id: "analytics", label: "Analytics, Users & Logs", icon: BarChart3 },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id as typeof activeTab)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                activeTab === item.id
                  ? "bg-[#121417] text-white"
                  : "border border-[#DFDAD0] bg-white text-[#5A606A] hover:text-[#121417]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {(activeTab === "pipeline" || activeTab === "archive") && (
        <div className="mt-6 space-y-5">
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#DFDAD0] bg-white p-4">
            <div className="relative min-w-52 flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#5A606A]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search order ID, customer email, product..."
                className="w-full rounded-lg border border-[#DFDAD0] py-2 pl-9 pr-3 text-xs focus:border-[#176B4E] focus:outline-none"
              />
            </div>

            {activeTab === "pipeline" && (
              <select
                value={stageFilter}
                onChange={(e) => setStageFilter(e.target.value)}
                className="rounded-lg border border-[#DFDAD0] bg-[#F5F2EB] px-3 py-2 text-xs font-semibold"
              >
                <option value="ALL">All Stages</option>
                {STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st} ({analytics.stageCounts[st] ?? 0})
                  </option>
                ))}
              </select>
            )}

            <select
              value={divisionFilter}
              onChange={(e) => setDivisionFilter(e.target.value)}
              className="rounded-lg border border-[#DFDAD0] bg-[#F5F2EB] px-3 py-2 text-xs font-semibold"
            >
              <option value="ALL">All 6 Divisions</option>
              {divisions.map((d) => (
                <option key={d.slug} value={d.slug}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          {filteredJobs.length === 0 ? (
            <div className="rounded-xl border border-[#DFDAD0] bg-white p-10 text-center text-sm text-[#5A606A]">
              No matching jobs found for the active filters.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredJobs.map((job) => (
                <AdminJobCard
                  key={job.order.id}
                  job={job}
                  product={products.find((p) => p.id === job.order.productId)}
                  isExpanded={expandedOrderId === job.order.id}
                  busy={busyOrderId === job.order.id}
                  onToggleExpand={() =>
                    setExpandedOrderId(
                      expandedOrderId === job.order.id ? null : job.order.id
                    )
                  }
                  onAdvanceStage={handleAdvanceStage}
                  onGenerateFiles={handleGenerateProductionFiles}
                  onPublishRevision={handlePublishAdminRevision}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "products" && (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {products.map((prod) => (
            <div
              key={prod.id}
              className="rounded-xl border border-[#DFDAD0] bg-white p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono-tech text-[10px] uppercase text-[#176B4E]">
                    {prod.divisionSlug}
                  </span>
                  <h3 className="font-display text-lg font-bold">{prod.name}</h3>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleUpdateProduct(prod, { isActive: !prod.isActive })
                  }
                  className={`rounded px-2.5 py-1 text-xs font-semibold ${
                    prod.isActive
                      ? "bg-[#176B4E]/15 text-[#176B4E]"
                      : "bg-red-100 text-red-700"
                  }`}
                >
                  {prod.isActive ? "Active" : "Paused"}
                </button>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3">
                <div>
                  <label className="font-mono-tech block text-[10px] text-[#5A606A]">
                    BASE UNIT (£)
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    defaultValue={prod.baseUnitCost}
                    onBlur={(e) =>
                      handleUpdateProduct(prod, {
                        baseUnitCost: Number(e.target.value) || prod.baseUnitCost,
                      })
                    }
                    className="font-mono-tech mt-1 w-full rounded border border-[#DFDAD0] px-2 py-1 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="font-mono-tech block text-[10px] text-[#5A606A]">
                    SETUP FEE (£)
                  </label>
                  <input
                    type="number"
                    step="1"
                    defaultValue={prod.baseSetupFee}
                    onBlur={(e) =>
                      handleUpdateProduct(prod, {
                        baseSetupFee: Number(e.target.value) || 0,
                      })
                    }
                    className="font-mono-tech mt-1 w-full rounded border border-[#DFDAD0] px-2 py-1 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="font-mono-tech block text-[10px] text-[#5A606A]">
                    DPI
                  </label>
                  <input
                    type="number"
                    step="50"
                    defaultValue={prod.dpi}
                    onBlur={(e) =>
                      handleUpdateProduct(prod, {
                        dpi: Number(e.target.value) || prod.dpi,
                      })
                    }
                    className="font-mono-tech mt-1 w-full rounded border border-[#DFDAD0] px-2 py-1 text-xs font-semibold"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === "analytics" && (
        <AdminAnalyticsPanel
          analytics={analytics}
          onUpdateUserRole={handleToggleUserRole}
        />
      )}
    </div>
  );
}
