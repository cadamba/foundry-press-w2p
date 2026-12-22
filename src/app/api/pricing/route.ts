import { NextResponse } from "next/server";
import { z } from "zod";
import { getStore } from "@/lib/data";
import { calculatePricing } from "@/lib/domain/pricing";

const pricingSchema = z.object({
  productId: z.string().min(1),
  widthMm: z.number().positive(),
  heightMm: z.number().positive(),
  orientation: z.enum(["landscape", "portrait"]).default("landscape"),
  materialId: z.string().min(1),
  finishId: z.string().min(1),
  quantity: z.number().int().positive(),
});

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const parsed = pricingSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid pricing parameters." },
        { status: 400 }
      );
    }

    const store = getStore();
    const product = await store.getProductBySlugOrId(parsed.data.productId);
    if (!product || !product.isActive) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    const pricing = calculatePricing(product, parsed.data);
    return NextResponse.json({ pricing });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Pricing calculation failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
