import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/server-auth";
import { getStore } from "@/lib/data";
import { sanitizeDesignToPrintZones } from "@/lib/domain/constraints";
import { normalizeConfig } from "@/lib/domain/pricing";
import { DesignDocument } from "@/lib/domain/types";

const saveDesignSchema = z.object({
  productId: z.string().min(1),
  title: z.string().min(2).max(140),
  config: z.object({
    widthMm: z.number().positive(),
    heightMm: z.number().positive(),
    orientation: z.enum(["landscape", "portrait"]),
    materialId: z.string(),
    finishId: z.string(),
    quantity: z.number().int().positive(),
  }),
  design: z.record(z.any()),
  csvRows: z.array(z.record(z.string())).nullable().optional(),
});

export async function GET() {
  const auth = await requireUser();
  if (auth.errorResponse) return auth.errorResponse;

  const store = getStore();
  const designs = await store.listSavedDesigns(auth.user.id);
  return NextResponse.json({ designs });
}

export async function POST(request: Request) {
  const auth = await requireUser();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const json = await request.json();
    const parsed = saveDesignSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid design payload." },
        { status: 400 }
      );
    }

    const store = getStore();
    const product = await store.getProductBySlugOrId(parsed.data.productId);
    if (!product) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    const config = normalizeConfig(product, parsed.data.config);
    const sanitized = sanitizeDesignToPrintZones(
      product,
      parsed.data.design as DesignDocument
    );

    const saved = await store.createSavedDesign({
      userId: auth.user.id,
      productId: product.id,
      title: parsed.data.title.trim(),
      config,
      design: sanitized,
      csvRows: parsed.data.csvRows ?? null,
    });

    return NextResponse.json({ design: saved }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save design.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const auth = await requireUser();
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Design id required." }, { status: 400 });
  }

  const store = getStore();
  const deleted = await store.deleteSavedDesign(id, auth.user.id);
  return NextResponse.json({ deleted });
}
