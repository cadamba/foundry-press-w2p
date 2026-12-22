import { NextResponse } from "next/server";
import Stripe from "stripe";
import { getStore } from "@/lib/data";
import { dispatchNotificationEmail } from "@/lib/notifications/email-notifier";

export async function POST(request: Request) {
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripeKey || !webhookSecret) {
    return NextResponse.json(
      { error: "Stripe webhook is not configured." },
      { status: 400 }
    );
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing stripe-signature." }, { status: 400 });
  }

  const rawBody = await request.text();
  const stripe = new Stripe(stripeKey);

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid signature.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const orderId = session.metadata?.orderId;
    if (orderId) {
      const store = getStore();
      const updated = await store.updateOrder(orderId, {
        paymentStatus: "PAID",
        pipelineStage: "PROOF",
        stripeSessionId: session.id,
      });
      if (updated?.customerEmail) {
        await dispatchNotificationEmail({
          orderId: updated.id,
          recipientEmail: updated.customerEmail,
          eventType: "ORDER_CONFIRMED",
          subject: `[${updated.orderNumber}] Payment received — Proof ready`,
          body: `Stripe payment confirmed for ${updated.orderNumber}. Please review and approve Proof v1 to unlock production.`,
        });
      }
    }
  }

  return NextResponse.json({ received: true });
}
