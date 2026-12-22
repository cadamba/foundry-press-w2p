"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertCircle,
  Bookmark,
  CheckCircle2,
  ExternalLink,
  History,
  Trash2,
  UserCheck,
} from "lucide-react";
import { ProofSvgPreview } from "@/components/designer/ProofSvgPreview";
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
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-[#DFDAD0] bg-[#121417] p-6 text-[#F5F2EB]">
        <div>
          <span className="font-mono-tech text-xs uppercase tracking-widest text-[#F07B52]">
            Customer Workspace · {user.companyName || user.email}
          </span>
          <h1 className="font-display mt-1 text-2xl font-bold sm:text-3xl">
            Welcome back, {user.fullName}
          </h1>
          <p className="mt-1 text-xs text-[#A5AAB2]">
            Approve versioned proofs, download VAT invoices, and reorder saved
            jobs in one click.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <div className="rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-center">
            <p className="font-mono-tech text-[10px] uppercase text-[#A5AAB2]">
              Orders
            </p>
            <p className="font-display text-xl font-bold">{orders.length}</p>
          </div>
          <div className="rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-center">
            <p className="font-mono-tech text-[10px] uppercase text-[#A5AAB2]">
              Awaiting Proof
            </p>
            <p className="font-display text-xl font-bold text-[#F07B52]">
              {pendingProofsCount}
            </p>
          </div>
          <div className="rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-center">
            <p className="font-mono-tech text-[10px] uppercase text-[#A5AAB2]">
              Saved Designs
            </p>
            <p className="font-display text-xl font-bold text-[#176B4E]">
              {savedDesigns.length}
            </p>
          </div>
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
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                tab === item.id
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

      {tab === "orders" && (
        <div className="mt-6 space-y-6">
          {orders.length === 0 ? (
            <div className="rounded-xl border border-[#DFDAD0] bg-white p-10 text-center">
              <p className="font-display text-lg font-bold">No orders yet</p>
              <p className="mt-1 text-sm text-[#5A606A]">
                Configure a product in any of our print studios to generate your
                first proof.
              </p>
              <Link
                href="/#divisions"
                className="mt-4 inline-flex rounded-lg bg-[#B83B14] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#9D3110]"
              >
                Browse Products
              </Link>
            </div>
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
            <div className="rounded-xl border border-[#DFDAD0] bg-white p-10 text-center">
              <p className="font-display text-lg font-bold">
                No saved designs yet
              </p>
              <p className="mt-1 text-sm text-[#5A606A]">
                Save any configured template in the Design Studio for fast
                one-click reordering.
              </p>
              <Link
                href="/configure/die-cut-vinyl-labels"
                className="mt-4 inline-flex rounded-lg bg-[#176B4E] px-4 py-2.5 text-sm font-semibold text-white"
              >
                Open Design Studio
              </Link>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {savedDesigns.map((sd) => {
                const product = products.find((p) => p.id === sd.productId);
                return (
                  <div
                    key={sd.id}
                    className="flex flex-col justify-between rounded-xl border border-[#DFDAD0] bg-white p-4"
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
                        <Link
                          href={`/configure/${product.slug}?savedDesignId=${sd.id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#176B4E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#12563E]"
                        >
                          Load & Reorder
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      )}
                      <button
                        type="button"
                        disabled={busyId === sd.id}
                        onClick={() => handleDeleteSavedDesign(sd.id)}
                        className="rounded-md p-1.5 text-[#5A606A] hover:bg-red-50 hover:text-red-700"
                        title="Delete saved design"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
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
