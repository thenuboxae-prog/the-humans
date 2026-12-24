// GET /api/paypal/config -> what the page needs to show the PayPal buttons (the client ID is public)
import { paypalConfigured, paymentsOpen, isLive, price, CURRENCY } from "../lib/paypal.js";
import { dbConfigured } from "../lib/db.js";

export async function GET() {
  const enabled = paymentsOpen() && paypalConfigured() && dbConfigured();
  return Response.json(enabled ? { enabled, clientId: process.env.PAYPAL_CLIENT_ID, live: isLive(), price: price(), currency: CURRENCY } : { enabled: false },
    { headers: { "Cache-Control": "public, max-age=300" } });
}
