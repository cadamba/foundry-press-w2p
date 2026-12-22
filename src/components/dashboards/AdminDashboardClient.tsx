"use client";

import { useState } from "react";
import {
  Archive,
  BarChart3,
  Download,
  PackageCheck,
  Search,
  Settings,
  ShieldCheck,
} from "lucide-react";
import {
  AlertBanner,
  Button,
  Card,
  EmptyState,
  FormField,
  SelectInput,
  StatCard,
  TabGroup,
  TextInput,
  WorkspaceBanner,
  buttonClassName,
} from "@/components/ui";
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
      <WorkspaceBanner
        eyebrow={
          <>
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Internal Production Console (Admin Only)
          </>
        }
        title="Quote-to-Production Pipeline"
        subtitle="Single source of truth for proof gates, server-side 300–600 DPI output, CSV batch generation, and Xero exports."
        actions={
          <>
            <a
              href="/api/admin/xero-export"
              className={buttonClassName({ variant: "secondary", size: "sm", className: "px-3.5 py-2" })}
            >
              <Download className="h-3.5 w-3.5" />
              Export Xero CSV
            </a>
            <a
              href="/api/admin/xero-export?format=json"
              target="_blank"
              rel="noreferrer"
              className={buttonClassName({ variant: "dark-outline", size: "sm", className: "px-3.5 py-2" })}
            >
              Xero JSON Schema
            </a>
          </>
        }
      />

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Revenue (Inc. VAT)"
          value={`£${analytics.summary.totalRevenueIncVat.toFixed(2)}`}
          subtext={`Ex-VAT £${analytics.summary.totalRevenueExVat.toFixed(2)}`}
        />
        <StatCard
          label="Total Jobs"
          value={analytics.summary.totalOrders}
          subtext={`${analytics.summary.paidOrders} paid orders`}
          tone="forest"
        />
        <StatCard
          label="Total Print Units"
          value={analytics.summary.totalUnitsProduced.toLocaleString("en-GB")}
          subtext="Across 6 print divisions"
        />
        <StatCard
          label="Ready for Press"
          value={jobs.filter((j) => j.readyForProduction).length}
          subtext="Proof approved & unlocked"
          tone="signal"
        />
      </div>

      {toast && (
        <AlertBanner tone="success" className="mt-5">
          {toast}
        </AlertBanner>
      )}
      {error && (
        <AlertBanner tone="error" className="mt-5">
          {error}
        </AlertBanner>
      )}

      <TabGroup
        className="mt-6"
        activeId={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: "pipeline", label: "Job Pipeline", icon: PackageCheck },
          { id: "archive", label: "Completed Archive", icon: Archive },
          { id: "products", label: "Products & Pricing", icon: Settings },
          { id: "analytics", label: "Analytics, Users & Logs", icon: BarChart3 },
        ]}
      />

      {(activeTab === "pipeline" || activeTab === "archive") && (
        <div className="mt-6 space-y-5">
          <Card padding="sm" className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-52 flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#5A606A]" aria-hidden="true" />
              <TextInput
                type="text"
                aria-label="Search jobs by order ID, customer email, or product"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search order ID, customer email, product..."
                className="pl-9 text-xs"
              />
            </div>

            {activeTab === "pipeline" && (
              <SelectInput
                aria-label="Filter by pipeline stage"
                value={stageFilter}
                onChange={(e) => setStageFilter(e.target.value)}
                className="w-auto bg-[#F5F2EB] text-xs font-semibold"
              >
                <option value="ALL">All Stages</option>
                {STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st} ({analytics.stageCounts[st] ?? 0})
                  </option>
                ))}
              </SelectInput>
            )}

            <SelectInput
              aria-label="Filter by product division"
              value={divisionFilter}
              onChange={(e) => setDivisionFilter(e.target.value)}
              className="w-auto bg-[#F5F2EB] text-xs font-semibold"
            >
              <option value="ALL">All 6 Divisions</option>
              {divisions.map((d) => (
                <option key={d.slug} value={d.slug}>
                  {d.name}
                </option>
              ))}
            </SelectInput>
          </Card>

          {filteredJobs.length === 0 ? (
            <EmptyState title="No matching jobs found for the active filters." />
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
            <Card key={prod.id} padding="md">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono-tech text-[10px] uppercase text-[#176B4E]">
                    {prod.divisionSlug}
                  </span>
                  <h3 className="font-display text-lg font-bold">{prod.name}</h3>
                </div>
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() =>
                    handleUpdateProduct(prod, { isActive: !prod.isActive })
                  }
                  className={
                    prod.isActive
                      ? "bg-[#176B4E]/15 text-[#176B4E] hover:bg-[#176B4E]/25"
                      : "bg-red-100 text-red-700 hover:bg-red-200"
                  }
                >
                  {prod.isActive ? "Active" : "Paused"}
                </Button>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3">
                <FormField id={`prod-unit-${prod.id}`} label="BASE UNIT (£)" monoLabel>
                  <TextInput
                    id={`prod-unit-${prod.id}`}
                    type="number"
                    step="0.05"
                    defaultValue={prod.baseUnitCost}
                    onBlur={(e) =>
                      handleUpdateProduct(prod, {
                        baseUnitCost: Number(e.target.value) || prod.baseUnitCost,
                      })
                    }
                    className="font-mono-tech px-2 py-1 text-xs font-semibold"
                  />
                </FormField>
                <FormField id={`prod-setup-${prod.id}`} label="SETUP FEE (£)" monoLabel>
                  <TextInput
                    id={`prod-setup-${prod.id}`}
                    type="number"
                    step="1"
                    defaultValue={prod.baseSetupFee}
                    onBlur={(e) =>
                      handleUpdateProduct(prod, {
                        baseSetupFee: Number(e.target.value) || 0,
                      })
                    }
                    className="font-mono-tech px-2 py-1 text-xs font-semibold"
                  />
                </FormField>
                <FormField id={`prod-dpi-${prod.id}`} label="DPI" monoLabel>
                  <TextInput
                    id={`prod-dpi-${prod.id}`}
                    type="number"
                    step="50"
                    defaultValue={prod.dpi}
                    onBlur={(e) =>
                      handleUpdateProduct(prod, {
                        dpi: Number(e.target.value) || prod.dpi,
                      })
                    }
                    className="font-mono-tech px-2 py-1 text-xs font-semibold"
                  />
                </FormField>
              </div>
            </Card>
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
