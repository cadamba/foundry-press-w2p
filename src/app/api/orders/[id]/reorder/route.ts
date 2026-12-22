import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/server-auth";
import { getStore } from "@/lib/data";
import { createOrderWithInitialProof } from "@/lib/services/order-service";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireUser();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const store = getStore();
    const sourceOrder = await store.getOrderById(id);

    if (!sourceOrder) {
      return NextResponse.json({ error: "Source order not found." }, { status: 404 });
    }
    if (auth.user.role !== "admin" && sourceOrder.userId !== auth.user.id) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const proofs = await store.listProofVersions(sourceOrder.id);
    const sourceProof =
      proofs.find((p) => p.status === "APPROVED") ?? proofs[0];
    if (!sourceProof) {
      return NextResponse.json(
        { error: "Source order has no saved artwork to reorder." },
        { status: 400 }
      );
    }

    let quantityOverride: number | undefined;
    try {
      const body = (await request.json()) as { quantity?: number };
      if (body?.quantity && Number.isFinite(body.quantity)) {
        quantityOverride = body.quantity;
      }
    } catch {
      // Optional JSON body
    }

    const result = await createOrderWithInitialProof({
      customer: auth.user,
      productId: sourceOrder.productId,
      rawConfig: {
        ...sourceOrder.config,
        quantity: quantityOverride ?? sourceOrder.config.quantity,
      },
      design: sourceProof.design,
      csvRows: sourceProof.csvRows,
      savedDesignId: sourceOrder.savedDesignId,
      reorderedFromOrderId: sourceOrder.id,
      pipelineStage: "PROOF",
      paymentStatus: "PAID",
      paymentProvider: "SIMULATED",
      customerNote: `One-click reorder from ${sourceOrder.orderNumber}`,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Reorder failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
