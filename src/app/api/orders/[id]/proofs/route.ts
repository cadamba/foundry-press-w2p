import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/server-auth";
import { getStore } from "@/lib/data";
import { sanitizeDesignToPrintZones } from "@/lib/domain/constraints";
import { DesignDocument } from "@/lib/domain/types";
import { dispatchNotificationEmail } from "@/lib/notifications/email-notifier";
import { generateProofPreviewPng } from "@/lib/print/print-engine";

const proofActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("APPROVE"),
    proofVersionId: z.string().min(1),
    note: z.string().max(500).optional().default(""),
  }),
  z.object({
    action: z.literal("REQUEST_CHANGES"),
    proofVersionId: z.string().min(1),
    note: z.string().min(2, "Please describe the requested changes.").max(500),
  }),
  z.object({
    action: z.literal("SUBMIT_REVISION"),
    design: z.record(z.any()),
    csvRows: z.array(z.record(z.string())).nullable().optional(),
    note: z.string().max(500).optional().default(""),
  }),
]);

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireUser();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const store = getStore();
    const order = await store.getOrderById(id);

    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }
    if (auth.user.role !== "admin" && order.userId !== auth.user.id) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const json = await request.json();
    const parsed = proofActionSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid proof action." },
        { status: 400 }
      );
    }

    const allProofs = await store.listProofVersions(order.id);
    const customer = (await store.findUserById(order.userId)) ?? auth.user;

    if (parsed.data.action === "APPROVE") {
      const { proofVersionId, note } = parsed.data;
      const target = allProofs.find((p) => p.id === proofVersionId);
      if (!target) {
        return NextResponse.json({ error: "Proof version not found." }, { status: 404 });
      }
      if (target.status === "SUPERSEDED") {
        return NextResponse.json(
          { error: "Cannot approve a superseded proof revision." },
          { status: 400 }
        );
      }

      const updated = await store.updateProofVersion(target.id, {
        status: "APPROVED",
        customerNote: note || "Approved for production.",
      });

      await store.appendProofLog({
        orderId: order.id,
        proofVersionId: target.id,
        version: target.version,
        action: "APPROVED",
        actorUserId: auth.user.id,
        actorEmail: auth.user.email,
        note: note || `Proof v${target.version} approved.`,
      });

      await store.updateOrder(order.id, { pipelineStage: "PRODUCTION" });

      await dispatchNotificationEmail({
        orderId: order.id,
        recipientEmail: customer.email,
        eventType: "PROOF_APPROVED",
        subject: `[${order.orderNumber}] Proof v${target.version} approved — Production unlocked`,
        body: `Proof v${target.version} for order ${order.orderNumber} was approved by ${auth.user.email}. Production print files are now unlocked for our press team.`,
      });

      return NextResponse.json({ proof: updated });
    }

    if (parsed.data.action === "REQUEST_CHANGES") {
      const { proofVersionId, note } = parsed.data;
      const target = allProofs.find((p) => p.id === proofVersionId);
      if (!target) {
        return NextResponse.json({ error: "Proof version not found." }, { status: 404 });
      }
      if (target.status === "APPROVED") {
        return NextResponse.json(
          { error: "Cannot request changes on an already-approved proof." },
          { status: 400 }
        );
      }

      const updated = await store.updateProofVersion(target.id, {
        status: "CHANGES_REQUESTED",
        customerNote: note,
      });

      await store.appendProofLog({
        orderId: order.id,
        proofVersionId: target.id,
        version: target.version,
        action: "CHANGES_REQUESTED",
        actorUserId: auth.user.id,
        actorEmail: auth.user.email,
        note,
      });

      await store.updateOrder(order.id, { pipelineStage: "ARTWORK" });

      await dispatchNotificationEmail({
        orderId: order.id,
        recipientEmail: customer.email,
        eventType: "CHANGES_REQUESTED",
        subject: `[${order.orderNumber}] Change request logged on Proof v${target.version}`,
        body: `Change request received for ${order.orderNumber} (v${target.version}): "${note}".`,
      });

      return NextResponse.json({ proof: updated });
    }

    // SUBMIT_REVISION
    const product = await store.getProductBySlugOrId(order.productId);
    if (!product) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    for (const existing of allProofs) {
      if (existing.status === "PENDING_REVIEW" || existing.status === "CHANGES_REQUESTED") {
        await store.updateProofVersion(existing.id, { status: "SUPERSEDED" });
      }
    }

    const nextVersion =
      allProofs.reduce((max, p) => Math.max(max, p.version), 0) + 1;

    const sanitized = sanitizeDesignToPrintZones(product, {
      ...(parsed.data.design as DesignDocument),
      productId: product.id,
      widthMm: order.pricingSnapshot.effectiveWidthMm,
      heightMm: order.pricingSnapshot.effectiveHeightMm,
    });

    let previewPath: string | null = null;
    try {
      const previewPng = await generateProofPreviewPng(product, sanitized);
      previewPath = await store.saveStorageObject(
        "proof-previews",
        `${order.orderNumber}/proof-v${nextVersion}.png`,
        previewPng,
        "image/png"
      );
    } catch {
      previewPath = null;
    }

    const createdProof = await store.createProofVersion({
      orderId: order.id,
      version: nextVersion,
      status: "PENDING_REVIEW",
      design: sanitized,
      csvRows: parsed.data.csvRows ?? allProofs[0]?.csvRows ?? null,
      previewStoragePath: previewPath,
      customerNote: auth.user.role === "customer" ? parsed.data.note : "",
      adminNote:
        auth.user.role === "admin"
          ? parsed.data.note || `Studio uploaded revision v${nextVersion}.`
          : `Customer submitted artwork revision v${nextVersion}.`,
    });

    await store.appendProofLog({
      orderId: order.id,
      proofVersionId: createdProof.id,
      version: nextVersion,
      action: "REVISION_UPLOADED",
      actorUserId: auth.user.id,
      actorEmail: auth.user.email,
      note: parsed.data.note || `Proof v${nextVersion} published for review.`,
    });

    await store.updateOrder(order.id, { pipelineStage: "PROOF" });

    await dispatchNotificationEmail({
      orderId: order.id,
      recipientEmail: customer.email,
      eventType: "PROOF_READY",
      subject: `[${order.orderNumber}] Proof v${nextVersion} ready for approval`,
      body: `A revised proof (v${nextVersion}) for order ${order.orderNumber} is ready for your review.`,
    });

    return NextResponse.json({ proof: createdProof }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Proof update failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
