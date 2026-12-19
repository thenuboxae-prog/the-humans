// POST /api/paypal-webhook <- PayPal calls this. Handles refunds and chargebacks, and is a backup
// that still gives the seat and sends the email if the buyer closed the page right after paying.
// Env: PAYPAL_WEBHOOK_ID. Events: PAYMENT.CAPTURE.COMPLETED, PAYMENT.CAPTURE.REFUNDED, PAYMENT.CAPTURE.REVERSED
import { paypalConfigured, paypal, seatFromOrder } from "../lib/paypal.js";
import { db, dbConfigured } from "../lib/db.js";
import { markRefunded } from "../lib/founders.js";
import { mailConfigured } from "../lib/mail.js";

const reply = (text, status = 200) => new Response(text, { status });

export async function POST(request) {
  if (!paypalConfigured() || !dbConfigured() || !process.env.PAYPAL_WEBHOOK_ID) return reply("Not set up", 503);
  const raw = await request.text();
  let event; try { event = JSON.parse(raw); } catch { return reply("Bad JSON", 400); }
  const h = (k) => request.headers.get(k);
  const check = await paypal("POST", "/v1/notifications/verify-webhook-signature", {
    auth_algo: h("paypal-auth-algo"), cert_url: h("paypal-cert-url"), transmission_id: h("paypal-transmission-id"),
    transmission_sig: h("paypal-transmission-sig"), transmission_time: h("paypal-transmission-time"),
    webhook_id: process.env.PAYPAL_WEBHOOK_ID, webhook_event: event,
  });
  if (check.data?.verification_status !== "SUCCESS") return reply("Invalid signature", 401);

  const res = event.resource || {};
  if (event.event_type === "PAYMENT.CAPTURE.COMPLETED") {
    const orderId = res.supplementary_data?.related_ids?.order_id;
    if (!orderId) return reply("No order");
    const o = await paypal("GET", `/v2/checkout/orders/${orderId}`);
    if (!o.ok) return reply("Order lookup failed", 500);
    const result = await seatFromOrder(o.data);
    if (result.ok && !result.emailed && mailConfigured()) return reply("Seat recorded, email failed", 500); // PayPal retries later
    return reply(result.ok ? "Seat recorded" : "Ignored");
  }
  if (event.event_type === "PAYMENT.CAPTURE.REFUNDED") {
    const up = (res.links || []).find((l) => l.rel === "up")?.href || "";
    const captureId = up.split("/").pop();
    if (!captureId) return reply("No capture");
    const c = await paypal("GET", `/v2/payments/captures/${captureId}`);
    if (c.data?.status !== "REFUNDED") return reply("Partial refund, seat kept"); // only a full refund ends the seat
    return reply((await markRefunded(await db(), "order_number", captureId)) ? "Refund recorded" : "Unknown capture");
  }
  if (event.event_type === "PAYMENT.CAPTURE.REVERSED") {
    return reply((await markRefunded(await db(), "order_number", res.id)) ? "Chargeback recorded" : "Unknown capture");
  }
  return reply("Ignored");
}
