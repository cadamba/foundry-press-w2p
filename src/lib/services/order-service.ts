import { getStore } from "@/lib/data";
import {
  sanitizeDesignToPrintZones,
  validateDesignInsidePrintZones,
} from "@/lib/domain/constraints";
import { calculatePricing, normalizeConfig } from "@/lib/domain/pricing";
import {
  CsvMergeRow,
  DesignDocument,
  OrderRecord,
  PipelineStage,
  ProductConfig,
  ProofApprovalLogRecord,
  ProofVersionRecord,
  UserProfile,
} from "@/lib/domain/types";

export interface EnrichedCustomerOrder {
  order: OrderRecord;
  proofs: ProofVersionRecord[];
  logs: ProofApprovalLogRecord[];
}

export async function listEnrichedOrdersForUser(
  userId: string
): Promise<EnrichedCustomerOrder[]> {
  const store = getStore();
  const orders = await store.listOrdersForUser(userId);
  return Promise.all(
    orders.map(async (order) => {
      const [proofs, logs] = await Promise.all([
        store.listProofVersions(order.id),
        store.listProofLogs(order.id),
      ]);
      return { order, proofs, logs };
    })
  );
}
import { dispatchNotificationEmail } from "@/lib/notifications/email-notifier";
import { generateProofPreviewPng } from "@/lib/print/print-engine";

export async function createOrderWithInitialProof(params: {
  customer: UserProfile;
  productId: string;
  rawConfig: Partial<ProductConfig>;
  design: DesignDocument;
  csvRows?: CsvMergeRow[] | null;
  savedDesignId?: string | null;
  reorderedFromOrderId?: string | null;
  pipelineStage?: PipelineStage;
  paymentStatus?: OrderRecord["paymentStatus"];
  paymentProvider?: OrderRecord["paymentProvider"];
  customerNote?: string;
}): Promise<{ order: OrderRecord; proof: ProofVersionRecord }> {
  const store = getStore();
  const product = await store.getProductBySlugOrId(params.productId);
  if (!product || !product.isActive) {
    throw new Error("Selected product is unavailable.");
  }

  const config = normalizeConfig(product, params.rawConfig);
  const pricing = calculatePricing(product, config);

  const sanitizedDesign = sanitizeDesignToPrintZones(product, {
    ...params.design,
    productId: product.id,
    widthMm: pricing.effectiveWidthMm,
    heightMm: pricing.effectiveHeightMm,
  });

  const validation = validateDesignInsidePrintZones(product, sanitizedDesign);
  if (!validation.valid) {
    throw new Error(validation.violations[0] ?? "Artwork violates safe print zones.");
  }

  const today = new Date().toISOString().slice(0, 10);
  const stage: PipelineStage = params.pipelineStage ?? "PROOF";

  const order = await store.createOrder({
    userId: params.customer.id,
    productId: product.id,
    productName: product.name,
    divisionSlug: product.divisionSlug,
    savedDesignId: params.savedDesignId ?? null,
    pipelineStage: stage,
    config,
    pricingSnapshot: pricing,
    paymentStatus: params.paymentStatus ?? "PAID",
    paymentProvider: params.paymentProvider ?? "SIMULATED",
    stripeSessionId: null,
    xeroExport: {
      invoiceNumber: "PENDING",
      contactName: params.customer.companyName || params.customer.fullName,
      contactEmail: params.customer.email,
      invoiceDate: today,
      dueDate: today,
      accountCode: product.xeroAccountCode,
      taxType: "OUTPUT2",
      currency: pricing.currency,
      description: `${product.name} (${pricing.effectiveWidthMm}x${pricing.effectiveHeightMm}mm) × ${pricing.quantity}`,
      quantity: 1,
      unitAmountExVat: pricing.subtotalExVat,
      taxAmount: pricing.vatAmount,
      totalIncVat: pricing.totalIncVat,
    },
    outputFolderName: "",
    reorderedFromOrderId: params.reorderedFromOrderId ?? null,
  });

  let previewPath: string | null = null;
  try {
    const previewPng = await generateProofPreviewPng(product, sanitizedDesign);
    previewPath = await store.saveStorageObject(
      "proof-previews",
      `${order.orderNumber}/proof-v1.png`,
      previewPng,
      "image/png"
    );
  } catch {
    previewPath = null;
  }

  const proof = await store.createProofVersion({
    orderId: order.id,
    version: 1,
    status: "PENDING_REVIEW",
    design: sanitizedDesign,
    csvRows: params.csvRows ?? null,
    previewStoragePath: previewPath,
    customerNote: params.customerNote ?? "",
    adminNote: params.csvRows?.length
      ? `Variable-data job detected (${params.csvRows.length} CSV rows attached).`
      : "Auto-generated proof v1 ready for customer review.",
  });

  await store.appendProofLog({
    orderId: order.id,
    proofVersionId: proof.id,
    version: 1,
    action: "SUBMITTED",
    actorUserId: params.customer.id,
    actorEmail: params.customer.email,
    note: params.reorderedFromOrderId
      ? `One-click reorder submitted (source order ${params.reorderedFromOrderId}).`
      : "Initial v1 proof submitted with order.",
  });

  await dispatchNotificationEmail({
    orderId: order.id,
    recipientEmail: params.customer.email,
    eventType: "ORDER_CONFIRMED",
    subject: `[${order.orderNumber}] Order confirmed & Proof v1 ready`,
    body: `Your order ${order.orderNumber} for ${product.name} (${pricing.quantity} units, GBP ${pricing.totalIncVat.toFixed(2)} inc. VAT) has been received. Proof v1 is ready for approval in your customer dashboard.`,
  });

  return { order, proof };
}
