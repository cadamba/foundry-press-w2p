import { redirect } from "next/navigation";
import Stripe from "stripe";
import { CustomerDashboardClient } from "@/components/dashboards/CustomerDashboardClient";
import { getCurrentUser } from "@/lib/auth/server-auth";
import { getStore } from "@/lib/data";
import { listEnrichedOrdersForUser } from "@/lib/services/order-service";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?redirect=/dashboard");
  }

  const query = await searchParams;
  const store = getStore();

  // Verify Stripe checkout session on return before webhook arrives (if configured)
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (
    stripeKey &&
    stripeKey.startsWith("sk_") &&
    typeof query.session_id === "string" &&
    query.session_id.startsWith("cs_")
  ) {
    try {
      const stripe = new Stripe(stripeKey);
      const session = await stripe.checkout.sessions.retrieve(query.session_id);
      const orderId = session.metadata?.orderId;
      if (session.payment_status === "paid" && orderId) {
        const order = await store.getOrderById(orderId);
        if (order && order.userId === user.id && order.paymentStatus !== "PAID") {
          await store.updateOrder(order.id, {
            paymentStatus: "PAID",
            pipelineStage: order.pipelineStage === "ORDER" ? "PROOF" : order.pipelineStage,
            stripeSessionId: session.id,
          });
        }
      }
    } catch {
      // Ignore invalid or expired session_id probes cleanly
    }
  }

  const [enrichedOrders, savedDesigns, products] = await Promise.all([
    listEnrichedOrdersForUser(user.id),
    store.listSavedDesigns(user.id),
    store.listProducts(true),
  ]);

  let checkoutBanner: string | null = null;
  if (query.checkout === "success" && typeof query.order === "string") {
    checkoutBanner = `Order ${query.order} confirmed! Proof v1 is ready below for your approval.`;
  } else if (query.quote === "created" && typeof query.order === "string") {
    checkoutBanner = `Quote ${query.order} saved to your account.`;
  }

  return (
    <CustomerDashboardClient
      initialUser={user}
      initialOrders={enrichedOrders}
      initialSavedDesigns={savedDesigns}
      products={products}
      checkoutBanner={checkoutBanner}
    />
  );
}
