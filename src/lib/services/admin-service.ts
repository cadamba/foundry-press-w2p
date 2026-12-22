import { getStore } from "@/lib/data";
import {
  NotificationRecord,
  OrderRecord,
  PipelineStage,
  ProductionFileRecord,
  ProofApprovalLogRecord,
  ProofVersionRecord,
  UserProfile,
} from "@/lib/domain/types";

export interface EnrichedAdminJob {
  order: OrderRecord;
  latestProof: ProofVersionRecord | null;
  approvedProof: ProofVersionRecord | null;
  proofs: ProofVersionRecord[];
  logs: ProofApprovalLogRecord[];
  productionFiles: ProductionFileRecord[];
  readyForProduction: boolean;
}

export interface AdminAnalyticsSummary {
  summary: {
    totalOrders: number;
    paidOrders: number;
    totalRevenueIncVat: number;
    totalRevenueExVat: number;
    totalUnitsProduced: number;
    customerCount: number;
  };
  stageCounts: Record<PipelineStage, number>;
  divisionThroughput: Array<{
    slug: string;
    name: string;
    orderCount: number;
    unitCount: number;
    revenueIncVat: number;
  }>;
  users: UserProfile[];
  notifications: NotificationRecord[];
}

/**
 * Fetches all orders enriched with proof versions, approval audit logs, and production files.
 */
export async function listEnrichedAdminJobs(filters?: {
  stage?: PipelineStage;
  divisionSlug?: string;
  search?: string;
}): Promise<EnrichedAdminJob[]> {
  const store = getStore();
  const orders = await store.listAllOrders(filters);

  return Promise.all(
    orders.map(async (order) => {
      const [proofs, logs, productionFiles] = await Promise.all([
        store.listProofVersions(order.id),
        store.listProofLogs(order.id),
        store.listProductionFiles(order.id),
      ]);
      const approvedProof = proofs.find((p) => p.status === "APPROVED") ?? null;
      const latestProof = proofs[0] ?? null;

      return {
        order,
        latestProof,
        approvedProof,
        proofs,
        logs,
        productionFiles,
        readyForProduction:
          Boolean(approvedProof) && order.paymentStatus === "PAID",
      };
    })
  );
}

/**
 * Computes aggregate revenue, pipeline stage counts, division throughput, and recent notifications.
 */
export async function computeAdminAnalytics(): Promise<AdminAnalyticsSummary> {
  const store = getStore();
  const [orders, divisions, users, notifications] = await Promise.all([
    store.listAllOrders(),
    store.listDivisions(),
    store.listUsers(),
    store.listNotifications(30),
  ]);

  const paidOrders = orders.filter((o) => o.paymentStatus === "PAID");
  const totalRevenueIncVat = paidOrders.reduce(
    (sum, o) => sum + o.pricingSnapshot.totalIncVat,
    0
  );
  const totalRevenueExVat = paidOrders.reduce(
    (sum, o) => sum + o.pricingSnapshot.subtotalExVat,
    0
  );
  const totalUnitsProduced = paidOrders.reduce(
    (sum, o) => sum + o.pricingSnapshot.quantity,
    0
  );

  const stageCounts: Record<PipelineStage, number> = {
    QUOTE: 0,
    ORDER: 0,
    ARTWORK: 0,
    PROOF: 0,
    PRODUCTION: 0,
    COMPLETED: 0,
  };
  for (const o of orders) {
    stageCounts[o.pipelineStage] = (stageCounts[o.pipelineStage] ?? 0) + 1;
  }

  const divisionThroughput = divisions.map((d) => {
    const divOrders = orders.filter((o) => o.divisionSlug === d.slug);
    return {
      slug: d.slug,
      name: d.name,
      orderCount: divOrders.length,
      unitCount: divOrders.reduce((s, o) => s + o.pricingSnapshot.quantity, 0),
      revenueIncVat:
        Math.round(
          divOrders.reduce((s, o) => s + o.pricingSnapshot.totalIncVat, 0) * 100
        ) / 100,
    };
  });

  return {
    summary: {
      totalOrders: orders.length,
      paidOrders: paidOrders.length,
      totalRevenueIncVat: Math.round(totalRevenueIncVat * 100) / 100,
      totalRevenueExVat: Math.round(totalRevenueExVat * 100) / 100,
      totalUnitsProduced,
      customerCount: users.filter((u) => u.role === "customer").length,
    },
    stageCounts,
    divisionThroughput,
    users,
    notifications,
  };
}
