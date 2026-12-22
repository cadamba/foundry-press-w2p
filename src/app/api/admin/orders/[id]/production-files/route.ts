import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/server-auth";
import { getStore } from "@/lib/data";
import { generateOrderProductionOutputs } from "@/lib/print/print-engine";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const store = getStore();
    const order = await store.getOrderById(id);
    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    const proofs = await store.listProofVersions(order.id);
    const approvedProof = proofs.find((p) => p.status === "APPROVED");
    if (!approvedProof) {
      return NextResponse.json(
        {
          error:
            "Approval Gate Locked: No approved proof exists for this order yet. Customer approval is mandatory before unlocking print-ready files.",
        },
        { status: 409 }
      );
    }

    const product = await store.getProductBySlugOrId(order.productId);
    if (!product) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    const files = await generateOrderProductionOutputs({
      order,
      product,
      approvedProof,
    });

    return NextResponse.json({ files, folderName: order.outputFolderName });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to generate production files.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const fileId = searchParams.get("fileId");
  const store = getStore();

  const order = await store.getOrderById(id);
  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  // Enforce approval gate on download too
  const proofs = await store.listProofVersions(order.id);
  const approvedProof = proofs.find((p) => p.status === "APPROVED");
  if (!approvedProof) {
    return NextResponse.json(
      { error: "Approval Gate Locked: Proof must be approved before downloading print files." },
      { status: 409 }
    );
  }

  if (!fileId) {
    const files = await store.listProductionFiles(order.id);
    return NextResponse.json({ files });
  }

  const fileRecord = await store.getProductionFile(fileId);
  if (!fileRecord || fileRecord.orderId !== order.id) {
    return NextResponse.json({ error: "Production file not found." }, { status: 404 });
  }

  const buffer = await store.readStorageObject(
    "production-outputs",
    fileRecord.storagePath
  );
  if (!buffer) {
    return NextResponse.json(
      { error: "Production binary missing in storage; regenerate output." },
      { status: 404 }
    );
  }

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": fileRecord.mimeType,
      "Content-Disposition": `attachment; filename="${fileRecord.fileName}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
