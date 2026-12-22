import { NextResponse } from "next/server";
import Stripe from "stripe";
import { z } from "zod";
import { requireUser } from "@/lib/auth/server-auth";
import { getStore } from "@/lib/data";
import { DesignDocument } from "@/lib/domain/types";
import { createOrderWithInitialProof } from "@/lib/services/order-service";

const checkoutSchema = z.object({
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
  saveToLibrary: z.boolean().optional().default(true),
  designTitle: z.string().max(120).optional(),
});

export async function POST(request: Request) {
  const auth = await requireUser();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const json = await request.json();
    const parsed = checkoutSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid checkout payload." },
        { status: 400 }
      );
    }

    const store = getStore();
    const product = await store.getProductBySlugOrId(parsed.data.productId);
    if (!product) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    let savedDesignId = parsed.data.savedDesignId ?? null;
    if (parsed.data.saveToLibrary && !savedDesignId) {
      const saved = await store.createSavedDesign({
        userId: auth.user.id,
        productId: product.id,
        title:
          parsed.data.designTitle?.trim() ||
          `${product.name} (${parsed.data.config.widthMm}x${parsed.data.config.heightMm}mm)`,
        config: parsed.data.config,
        design: parsed.data.design as DesignDocument,
        csvRows: parsed.data.csvRows ?? null,
      });
      savedDesignId = saved.id;
    }

    const stripeKey = process.env.STRIPE_SECRET_KEY;
    const isStripeEnabled = Boolean(stripeKey && stripeKey.startsWith("sk_"));

    const { order, proof } = await createOrderWithInitialProof({
      customer: auth.user,
      productId: product.id,
      rawConfig: parsed.data.config,
      design: parsed.data.design as DesignDocument,
      csvRows: parsed.data.csvRows ?? null,
      savedDesignId,
      pipelineStage: isStripeEnabled ? "ORDER" : "PROOF",
      paymentStatus: isStripeEnabled ? "PENDING" : "PAID",
      paymentProvider: isStripeEnabled ? "STRIPE" : "SIMULATED",
      customerNote: parsed.data.customerNote,
    });

    if (isStripeEnabled && stripeKey) {
      const stripe = new Stripe(stripeKey);
      const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
      const unitAmountMinor = Math.round(order.pricingSnapshot.totalIncVat * 100);

      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        customer_email: auth.user.email,
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: order.pricingSnapshot.currency.toLowerCase(),
              unit_amount: unitAmountMinor,
              product_data: {
                name: `${product.name} (${order.pricingSnapshot.effectiveWidthMm}x${order.pricingSnapshot.effectiveHeightMm}mm × ${order.pricingSnapshot.quantity})`,
                description: `${order.pricingSnapshot.materialName} · ${order.pricingSnapshot.finishName} (Inc. VAT)`,
              },
            },
          },
        ],
        metadata: {
          orderId: order.id,
          orderNumber: order.orderNumber,
        },
        success_url: `${appUrl}/dashboard?checkout=success&order=${order.orderNumber}&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${appUrl}/dashboard?checkout=cancelled&order=${order.orderNumber}`,
      });

      await store.updateOrder(order.id, { stripeSessionId: session.id });
      return NextResponse.json(
        {
          mode: "STRIPE",
          checkoutUrl: session.url,
          order,
          proof,
        },
        { status: 201 }
      );
    }

    return NextResponse.json(
      {
        mode: "SIMULATED",
        checkoutUrl: `/dashboard?checkout=success&order=${order.orderNumber}`,
        order,
        proof,
      },
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Checkout failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
