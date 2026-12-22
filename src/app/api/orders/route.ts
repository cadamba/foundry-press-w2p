import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/server-auth";
import { DesignDocument } from "@/lib/domain/types";
import {
  createOrderWithInitialProof,
  listEnrichedOrdersForUser,
} from "@/lib/services/order-service";

const createOrderSchema = z.object({
  productId: z.string().min(1),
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
  savedDesignId: z.string().nullable().optional(),
  customerNote: z.string().max(500).optional(),
  mode: z.enum(["ORDER", "QUOTE"]).optional().default("ORDER"),
});

export async function GET() {
  const auth = await requireUser();
  if (auth.errorResponse) return auth.errorResponse;

  const enriched = await listEnrichedOrdersForUser(auth.user.id);
  return NextResponse.json({ orders: enriched });
}

export async function POST(request: Request) {
  const auth = await requireUser();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const json = await request.json();
    const parsed = createOrderSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid order request." },
        { status: 400 }
      );
    }

    const result = await createOrderWithInitialProof({
      customer: auth.user,
      productId: parsed.data.productId,
      rawConfig: parsed.data.config,
      design: parsed.data.design as DesignDocument,
      csvRows: parsed.data.csvRows ?? null,
      savedDesignId: parsed.data.savedDesignId ?? null,
      pipelineStage: parsed.data.mode === "QUOTE" ? "QUOTE" : "PROOF",
      paymentStatus: parsed.data.mode === "QUOTE" ? "PENDING" : "PAID",
      paymentProvider: "SIMULATED",
      customerNote: parsed.data.customerNote,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Order creation failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
