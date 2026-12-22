import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/server-auth";
import { getStore } from "@/lib/data";
import { generateInvoicePdf } from "@/lib/print/invoice-engine";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireUser();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const store = getStore();
  const order = await store.getOrderById(id);

  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }
  if (auth.user.role !== "admin" && order.userId !== auth.user.id) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const owner = (await store.findUserById(order.userId)) ?? auth.user;
  const pdfBuffer = await generateInvoicePdf(order, owner);

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${order.xeroExport.invoiceNumber}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
