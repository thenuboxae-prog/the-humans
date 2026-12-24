// PayPal Checkout (Orders API v2). Env:
//   PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET  (PayPal Developer → Apps & Credentials)
//   PAYPAL_ENV = "live" for real payments ("sandbox" for testing; default sandbox)
//   PAYPAL_WEBHOOK_ID  (for refunds and backup; PayPal Developer → your app → Webhooks)
//   PRICE_USD (optional, default 99.00)
import { db } from "./db.js";
import { recordFounder, emailFounder } from "./founders.js";
import { SITE } from "./templates.js";

export const PRODUCT_ID = "founding-seat";
export const paypalConfigured = () => Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET);
// Nobody can start a payment until PAYMENTS_OPEN = "yes" is set in hPanel. Payments already started, refunds and webhooks keep working.
export const paymentsOpen = () => process.env.PAYMENTS_OPEN === "yes";
export const isLive = () => process.env.PAYPAL_ENV === "live";
export const price = () => Number(process.env.PRICE_USD || 99).toFixed(2);
export const CURRENCY = "USD";
const base = () => process.env.PAYPAL_API_BASE /* testing only */ || (isLive() ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com");

let cached = { token: "", until: 0 };
async function token() {
  if (cached.token && Date.now() < cached.until) return cached.token;
  const auth = Buffer.from(`${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`).toString("base64");
  const r = await fetch(`${base()}/v1/oauth2/token`, { method: "POST", headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/x-www-form-urlencoded" }, body: "grant_type=client_credentials" });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.access_token) throw new Error(`PayPal login failed (${r.status}): check PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET and PAYPAL_ENV`);
  cached = { token: d.access_token, until: Date.now() + (Number(d.expires_in || 300) - 60) * 1000 };
  return cached.token;
}

export async function paypal(method, path, body, headers = {}) {
  const r = await fetch(base() + path, { method, headers: { Authorization: `Bearer ${await token()}`, "Content-Type": "application/json", ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, data };
}

export function createOrderBody() {
  return {
    intent: "CAPTURE",
    purchase_units: [{ custom_id: PRODUCT_ID, description: "Founding Member: The Humans (numbered seat + 1 year from launch)", amount: { currency_code: CURRENCY, value: price() } }],
    application_context: { brand_name: "The Humans", shipping_preference: "NO_SHIPPING", user_action: "PAY_NOW", return_url: `${SITE()}/?welcome=1`, cancel_url: `${SITE()}/#join` },
  };
}

// Turns a captured PayPal order into a founding seat. Used by the checkout and by the webhook.
export async function seatFromOrder(order) {
  const unit = order?.purchase_units?.[0];
  const cap = unit?.payments?.captures?.[0];
  if (unit?.custom_id !== PRODUCT_ID) return { ignored: true };
  if (!cap || cap.status !== "COMPLETED") return { pending: true, status: cap?.status || order?.status };
  if (cap.amount?.currency_code !== CURRENCY || Number(cap.amount?.value) < Number(price())) {
    console.error("PayPal amount mismatch", order.id, cap.amount);
    return { error: "amount" };
  }
  const p = await db();
  // Use the name, email and phone the buyer typed on our page; the PayPal account's details are only a fallback.
  const [[buyer]] = await p.query("SELECT name, email, phone FROM checkouts WHERE order_id = ?", [order.id]);
  const payerName = [order.payer?.name?.given_name, order.payer?.name?.surname].filter(Boolean).join(" ");
  const { f, created } = await recordFounder(p, {
    orderId: `pp_${order.id}`, orderNumber: cap.id,
    name: buyer?.name || payerName, email: buyer?.email || order.payer?.email_address, phone: buyer?.phone || order.payer?.phone?.phone_number?.national_number || "",
    payerEmail: order.payer?.email_address,
    total: `$${cap.amount.value}`, currency: CURRENCY, test: !isLive(), paidAt: cap.create_time,
  });
  if (buyer) await p.query("UPDATE checkouts SET paid_at = COALESCE(paid_at, UTC_TIMESTAMP()) WHERE order_id = ?", [order.id]);
  let emailError = null;
  try { await emailFounder(p, f); } catch (err) { emailError = err; console.error("founder email failed", err); }
  return { ok: true, f, created, emailed: Boolean(f.email_sent_at), emailError };
}
