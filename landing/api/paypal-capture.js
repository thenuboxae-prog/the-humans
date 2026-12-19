// POST /api/paypal/capture-order {orderID} -> takes the payment the buyer approved and gives them their seat.
import { paypalConfigured, paypal, seatFromOrder } from "../lib/paypal.js";
import { dbConfigured, hit } from "../lib/db.js";
import { SITE, seatNo } from "../lib/templates.js";

const json = (d, status = 200) => Response.json(d, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request) {
  if (!paypalConfigured() || !dbConfigured()) return json({ error: "Payments aren't switched on yet." }, 503);
  const ip = ((request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown").slice(0, 64);
  if ((await hit(`ppx:${ip}`, 600)) > 30) return json({ error: "Too many tries. Please wait a few minutes." }, 429);
  const { orderID } = await request.json().catch(() => ({}));
  if (!/^[A-Z0-9]{5,40}$/.test(String(orderID || ""))) return json({ error: "Missing order." }, 400);

  let r = await paypal("POST", `/v2/checkout/orders/${orderID}/capture`, {}, { "PayPal-Request-Id": `capture-${orderID}`, Prefer: "return=representation" });
  if (!r.ok) {
    const issue = r.data?.details?.[0]?.issue;
    if (issue === "INSTRUMENT_DECLINED") return json({ retry: true }); // card declined: PayPal lets them pick another way to pay
    if (issue === "ORDER_ALREADY_CAPTURED") r = await paypal("GET", `/v2/checkout/orders/${orderID}`);
    if (!r.ok) { console.error("PayPal capture failed", r.status, JSON.stringify(r.data)); return json({ error: "The payment didn't go through, so you haven't been charged. Please try again." }, 502); }
  }
  const result = await seatFromOrder(r.data);
  if (result.pending) return json({ pending: true });
  if (result.ignored || result.error) return json({ error: "Something didn't match on this payment. We'll check it and email you." }, 409);
  const { f, created, emailed } = result;
  return json({
    ok: true, seat: seatNo(f.seat), founderId: f.founder_id, emailed,
    // The private certificate link is only shown to the browser that just paid.
    certificate: created ? `${SITE()}/certificate?c=${f.cert_token}` : null,
  });
}
