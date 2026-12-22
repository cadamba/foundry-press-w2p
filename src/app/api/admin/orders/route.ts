import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/server-auth";
import { PipelineStage } from "@/lib/domain/types";
import { listEnrichedAdminJobs } from "@/lib/services/admin-service";

export async function GET(request: Request) {
  const auth = await requireAdmin();
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(request.url);
  const stage = (searchParams.get("stage") as PipelineStage | null) ?? undefined;
  const divisionSlug = searchParams.get("division") ?? undefined;
  const search = searchParams.get("search") ?? undefined;

  const jobs = await listEnrichedAdminJobs({ stage, divisionSlug, search });
  return NextResponse.json({ jobs });
}
