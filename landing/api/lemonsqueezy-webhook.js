// POST /api/lemonsqueezy-webhook  <- Lemon Squeezy calls this after each order / refund.
// Gives every paid founder a seat number and keeps the public counter up to date.
//
// Vercel environment variables:
//   LEMONSQUEEZY_WEBHOOK_SECRET  (required) the "Signing secret" you type when creating the webhook
//   LEMONSQUEEZY_VARIANT_ID      (optional) only count orders for this product variant
//   LEMONSQUEEZY_COUNT_TEST_ORDERS="true"  (optional) also count test-mode orders, for trying it out
import crypto from "node:crypto";
import { pipeline, redisConfigured } from "../lib/redis.js";

export const ORDERS = "founders:orders";      // set of paid order ids
export const REFUNDED = "founders:refunded";  // set of refunded order ids
export const SEQ = "founders:seq";            // last seat number handed out
const order = (id) => `founders:order:${id}`;

function validSignature(raw, signature, secret) {
  if (!signature || !secret) return false;
  const digest = crypto.createHmac("sha256", secret).update(raw).digest("hex");
  const a = Buffer.from(digest, "utf8");
  const b = Buffer.from(String(signature), "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const reply = (text, status = 200) => new Response(text, { status });

export async function POST(request) {
  const raw = await request.text();
  if (!validSignature(raw, request.headers.get("x-signature"), process.env.LEMONSQUEEZY_WEBHOOK_SECRET)) {
    return reply("Invalid signature", 401);
  }
  if (!redisConfigured()) return reply("Storage not set up", 503);

  let body;
  try { body = JSON.parse(raw); } catch { return reply("Bad JSON", 400); }

  const event = body?.meta?.event_name || request.headers.get("x-event-name");
  const data = body?.data;
  if (data?.type !== "orders" || !data.id) return reply("Ignored");

  const a = data.attributes || {};
  const isTest = Boolean(a.test_mode ?? body?.meta?.test_mode);
  if (isTest && process.env.LEMONSQUEEZY_COUNT_TEST_ORDERS !== "true") return reply("Ignored test order");

  const wantVariant = process.env.LEMONSQUEEZY_VARIANT_ID;
  if (wantVariant && String(a.first_order_item?.variant_id) !== String(wantVariant)) return reply("Ignored other product");

  const id = String(data.id);

  if (event === "order_created" && a.status === "paid") {
    const [added] = await pipeline([["SADD", ORDERS, id]]);
    if (added !== 1) return reply("Already recorded"); // Lemon Squeezy may retry; never double count
    const [seat] = await pipeline([["INCR", SEQ]]);
    await pipeline([["HSET", order(id),
      "seat", seat, "orderId", id, "orderNumber", String(a.order_number ?? ""),
      "email", String(a.user_email ?? ""), "name", String(a.user_name ?? ""),
      "total", String(a.total_formatted ?? a.total ?? ""), "currency", String(a.currency ?? ""),
      "paidAt", String(a.created_at ?? new Date().toISOString()), "test", isTest ? "yes" : "no", "status", "paid"]]);
    return reply(`Seat ${seat} recorded`);
  }

  if (event === "order_refunded") {
    const [isMember] = await pipeline([["SISMEMBER", ORDERS, id]]);
    if (isMember !== 1) return reply("Unknown order");
    await pipeline([["SADD", REFUNDED, id], ["HSET", order(id), "status", "refunded", "refundedAt", new Date().toISOString()]]);
    return reply("Refund recorded");
  }

  return reply("Ignored");
}
