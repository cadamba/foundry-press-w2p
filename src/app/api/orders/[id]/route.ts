import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/server-auth";
import { getStore } from "@/lib/data";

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

  // Strict RBAC isolation: customers may only view their own orders
  if (auth.user.role !== "admin" && order.userId !== auth.user.id) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const [proofs, logs] = await Promise.all([
    store.listProofVersions(order.id),
    store.listProofLogs(order.id),
  ]);

  return NextResponse.json({ order, proofs, logs });
}
