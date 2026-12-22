import { getStore } from "@/lib/data";

export async function dispatchNotificationEmail(params: {
  orderId: string | null;
  recipientEmail: string;
  eventType: "ORDER_CONFIRMED" | "PROOF_READY" | "PROOF_APPROVED" | "CHANGES_REQUESTED" | "PIPELINE_UPDATED" | "ORDER_COMPLETED";
  subject: string;
  body: string;
}): Promise<void> {
  const store = getStore();
  let deliveryStatus: "SENT" | "LOGGED" | "FAILED" = "LOGGED";

  const resendApiKey = process.env.RESEND_API_KEY;
  if (resendApiKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM ?? "orders@foundrypress.io",
          to: [params.recipientEmail],
          subject: params.subject,
          text: params.body,
        }),
      });
      deliveryStatus = res.ok ? "SENT" : "FAILED";
    } catch {
      deliveryStatus = "FAILED";
    }
  }

  await store.createNotification({
    orderId: params.orderId,
    recipientEmail: params.recipientEmail,
    eventType: params.eventType,
    subject: params.subject,
    body: params.body,
    deliveryStatus,
  });
}
