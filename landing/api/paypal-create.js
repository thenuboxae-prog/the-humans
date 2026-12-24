// POST /api/paypal/create-order {name, email, phone} -> saves the buyer's details and starts a $99 PayPal order.
// The price is set here, never by the browser.
import { paypalConfigured, paymentsOpen, paypal, createOrderBody } from "../lib/paypal.js";
import { db, dbConfigured, hit } from "../lib/db.js";
import { cleanBuyer } from "../lib/founders.js";

export async function POST(request) {
  if (!paymentsOpen() || !paypalConfigured() || !dbConfigured()) return Response.json({ error: "Payments aren't switched on yet." }, { status: 503 });
  const ip = ((request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown").slice(0, 64);
  if ((await hit(`ppc:${ip}`, 600)) > 30) return Response.json({ error: "Too many tries. Please wait a few minutes." }, { status: 429 });
  const buyer = cleanBuyer(await request.json().catch(() => ({})));
  if (buyer.error) return Response.json(buyer, { status: 400 });
  const r = await paypal("POST", "/v2/checkout/orders", createOrderBody());
  if (!r.ok || !r.data.id) { console.error("PayPal create order failed", r.status, JSON.stringify(r.data)); return Response.json({ error: "PayPal isn't available right now. Please try again." }, { status: 502 }); }
  await (await db()).query("INSERT INTO checkouts (order_id, name, email, phone) VALUES (?, ?, ?, ?)", [String(r.data.id).slice(0, 64), buyer.name, buyer.email, buyer.phone]);
  return Response.json({ id: r.data.id });
}
