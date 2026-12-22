"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Bookmark,
  ExternalLink,
  History,
  Trash2,
  UserCheck,
} from "lucide-react";
import { ProofSvgPreview } from "@/components/designer/ProofSvgPreview";
import {
  AlertBanner,
  Button,
  ButtonLink,
  Card,
  EmptyState,
  StatCard,
  TabGroup,
  WorkspaceBanner,
} from "@/components/ui";
import {
  ProductDefinition,
  SavedDesignRecord,
  UserProfile,
} from "@/lib/domain/types";
import { EnrichedCustomerOrder } from "@/lib/services/order-service";
import { CustomerOrderCard } from "./CustomerOrderCard";
import { CustomerProfileForm } from "./CustomerProfileForm";

interface CustomerDashboardClientProps {
  initialUser: UserProfile;
  initialOrders: EnrichedCustomerOrder[];
  initialSavedDesigns: SavedDesignRecord[];
  products: ProductDefinition[];
  checkoutBanner?: string | null;
}

export function CustomerDashboardClient({
  initialUser,
  initialOrders,
  initialSavedDesigns,
  products,
  checkoutBanner,
}: CustomerDashboardClientProps) {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile>(initialUser);
  const [orders, setOrders] = useState<EnrichedCustomerOrder[]>(initialOrders);
  const [savedDesigns, setSavedDesigns] =
    useState<SavedDesignRecord[]>(initialSavedDesigns);
  const [tab, setTab] = useState<"orders" | "designs" | "profile">("orders");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(checkoutBanner ?? null);
  const [error, setError] = useState<string | null>(null);

  async function refreshOrders() {
    const res = await fetch("/api/orders", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setOrders(data.orders);
    }
  }

  async function handleProofAction(
    orderId: string,
    proofVersionId: string,
    action: "APPROVE" | "REQUEST_CHANGES",
    note: string
  ) {
    setError(null);
    setToast(null);
    setBusyId(proofVersionId);
    try {
      const res = await fetch(`/api/orders/${orderId}/proofs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, proofVersionId, note }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Proof action failed.");
      await refreshOrders();
      setToast(
        action === "APPROVE"
          ? "Proof approved! Your job has moved to PRODUCTION."
          : "Change request logged. Our studio will publish the next revision."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleOneClickReorder(orderId: string) {
    setError(null);
    setToast(null);
    setBusyId(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}/reorder`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Reorder failed.");
      await refreshOrders();
      setToast(
        `One-click reorder ${data.order.orderNumber} placed with Proof v1 ready.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reorder failed.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteSavedDesign(id: string) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/designs?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setSavedDesigns((prev) => prev.filter((d) => d.id !== id));
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveProfile(patch: {
    fullName: string;
    companyName: string;
    vatNumber: string;
    phone: string;
    shippingAddress: string;
  }) {
    setError(null);
    setToast(null);
    setBusyId("profile");
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Profile update failed.");
      setUser(data.user);
      setToast("Account profile saved.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setBusyId(null);
    }
  }

  const pendingProofsCount = orders.filter(
    (o) => o.proofs[0]?.status === "PENDING_REVIEW"
  ).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <WorkspaceBanner
        eyebrow={`Customer Workspace · ${user.companyName || user.email}`}
        title={`Welcome back, ${user.fullName}`}
        subtitle="Approve versioned proofs, download VAT invoices, and reorder saved jobs in one click."
        actions={
          <>
            <StatCard label="Orders" value={orders.length} surface="dark" />
            <StatCard
              label="Awaiting Proof"
              value={pendingProofsCount}
              tone="signal"
              surface="dark"
            />
            <StatCard
              label="Saved Designs"
              value={savedDesigns.length}
              tone="forest"
              surface="dark"
            />
          </>
        }
      />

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
        activeId={tab}
        onChange={setTab}
        tabs={[
          {
            id: "orders",
            label: `Order History & Active Proofs (${orders.length})`,
            icon: History,
          },
          {
            id: "designs",
            label: `Saved Designs (${savedDesigns.length})`,
            icon: Bookmark,
          },
          { id: "profile", label: "Account & Profile Status", icon: UserCheck },
        ]}
      />

      {tab === "orders" && (
        <div className="mt-6 space-y-6">
          {orders.length === 0 ? (
            <EmptyState
              title="No orders yet"
              description="Configure a product in any of our print studios to generate your first proof."
              action={
                <ButtonLink href="/#divisions" variant="primary" size="md">
                  Browse Products
                </ButtonLink>
              }
            />
          ) : (
            orders.map((item) => (
              <CustomerOrderCard
                key={item.order.id}
                item={item}
                product={products.find((p) => p.id === item.order.productId)}
                busyId={busyId}
                onProofAction={handleProofAction}
                onReorder={handleOneClickReorder}
              />
            ))
          )}
        </div>
      )}

      {tab === "designs" && (
        <div className="mt-6">
          {savedDesigns.length === 0 ? (
            <EmptyState
              title="No saved designs yet"
              description="Save any configured template in the Design Studio for fast one-click reordering."
              action={
                <ButtonLink
                  href="/configure/die-cut-vinyl-labels"
                  variant="secondary"
                  size="md"
                >
                  Open Design Studio
                </ButtonLink>
              }
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {savedDesigns.map((sd) => {
                const product = products.find((p) => p.id === sd.productId);
                return (
                  <Card
                    key={sd.id}
                    padding="sm"
                    className="flex flex-col justify-between"
                  >
                    <div>
                      {product && (
                        <div className="mb-3 rounded-lg border border-[#DFDAD0] bg-[#EFECE4] p-3">
                          <ProofSvgPreview
                            product={product}
                            design={sd.design}
                            csvRow={sd.csvRows?.[0] ?? null}
                            showGuides={false}
                          />
                        </div>
                      )}
                      <h3 className="font-display text-base font-bold">
                        {sd.title}
                      </h3>
                      <p className="font-mono-tech mt-1 text-xs text-[#5A606A]">
                        {sd.config.widthMm}×{sd.config.heightMm}mm ·{" "}
                        {sd.config.quantity} units
                        {sd.csvRows?.length
                          ? ` · ${sd.csvRows.length} CSV rows`
                          : ""}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#DFDAD0] pt-3">
                      {product && (
                        <ButtonLink
                          href={`/configure/${product.slug}?savedDesignId=${sd.id}`}
                          variant="secondary"
                          size="sm"
                        >
                          Load & Reorder
                          <ExternalLink className="h-3 w-3" />
                        </ButtonLink>
                      )}
                      <Button
                        variant="danger-ghost"
                        size="xs"
                        disabled={busyId === sd.id}
                        onClick={() => handleDeleteSavedDesign(sd.id)}
                        className="p-1.5"
                        title="Delete saved design"
                        aria-label={`Delete ${sd.title}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === "profile" && (
        <CustomerProfileForm
          user={user}
          busy={busyId === "profile"}
          onSave={handleSaveProfile}
        />
      )}
    </div>
  );
}
