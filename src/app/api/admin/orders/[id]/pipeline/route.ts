import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/server-auth";
import { getStore } from "@/lib/data";
import { dispatchNotificationEmail } from "@/lib/notifications/email-notifier";

const pipelineSchema = z.object({
  pipelineStage: z.enum([
    "QUOTE",
    "ORDER",
    "ARTWORK",
    "PROOF",
    "PRODUCTION",
    "COMPLETED",
  ]),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const json = await request.json();
  const parsed = pipelineSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid pipeline stage." }, { status: 400 });
  }

  const store = getStore();
  const order = await store.getOrderById(id);
  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const targetStage = parsed.data.pipelineStage;
  if (targetStage === "PRODUCTION" || targetStage === "COMPLETED") {
    const proofs = await store.listProofVersions(order.id);
    const hasApproved = proofs.some((p) => p.status === "APPROVED");
    if (!hasApproved) {
      return NextResponse.json(
        {
          error:
            "Approval Gate: Cannot advance job to PRODUCTION or COMPLETED before a customer proof is approved.",
        },
        { status: 409 }
      );
    }
  }

  const updated = await store.updateOrder(order.id, {
    pipelineStage: targetStage,
  });

  if (updated?.customerEmail) {
    await dispatchNotificationEmail({
      orderId: updated.id,
      recipientEmail: updated.customerEmail,
      eventType:
        targetStage === "COMPLETED" ? "ORDER_COMPLETED" : "PIPELINE_UPDATED",
      subject: `[${updated.orderNumber}] Pipeline stage updated to ${targetStage}`,
      body: `Order ${updated.orderNumber} (${updated.productName ?? updated.productId}) has moved to ${targetStage}.`,
    });
  }

  return NextResponse.json({ order: updated });
}
