import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/server-auth";
import { getStore } from "@/lib/data";
import { CATALOG_CACHE_TAG } from "@/lib/data/catalog-cache";

const updateProductSchema = z.object({
  id: z.string().min(1),
  baseSetupFee: z.number().min(0).optional(),
  baseUnitCost: z.number().positive().optional(),
  areaRatePerCm2: z.number().min(0).optional(),
  bleedMm: z.number().min(0).max(20).optional(),
  dpi: z.number().int().min(72).max(1200).optional(),
  leadTimeDays: z.number().int().min(1).max(30).optional(),
  isActive: z.boolean().optional(),
});

export async function GET() {
  const auth = await requireAdmin();
  if (auth.errorResponse) return auth.errorResponse;

  const store = getStore();
  const products = await store.listProducts(true);
  return NextResponse.json({ products });
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin();
  if (auth.errorResponse) return auth.errorResponse;

  const json = await request.json();
  const parsed = updateProductSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid product update." },
      { status: 400 }
    );
  }

  const store = getStore();
  const existing = await store.getProductBySlugOrId(parsed.data.id);
  if (!existing) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  const updated = await store.upsertProduct({
    ...existing,
    ...parsed.data,
  });

  revalidateTag(CATALOG_CACHE_TAG);
  revalidatePath("/");
  revalidatePath(`/divisions/${updated.divisionSlug}`);
  revalidatePath(`/configure/${updated.slug}`);

  return NextResponse.json({ product: updated });
}
