import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/server-auth";
import { computeAdminAnalytics } from "@/lib/services/admin-service";

export async function GET() {
  const auth = await requireAdmin();
  if (auth.errorResponse) return auth.errorResponse;

  const analytics = await computeAdminAnalytics();
  return NextResponse.json(analytics);
}
