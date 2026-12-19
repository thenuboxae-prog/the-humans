// POST /api/lemonsqueezy-webhook  <- Lemon Squeezy calls this after each order / refund.
// Gives each paid founder the next seat number and emails them their certificate and badge.
// Env: LEMONSQUEEZY_WEBHOOK_SECRET (required), LEMONSQUEEZY_VARIANT_ID (optional),
//      LEMONSQUEEZY_COUNT_TEST_ORDERS="true" (optional, for test mode)
import crypto from "node:crypto";
import { db, dbConfigured } from "../lib/db.js";
import { recordFounder, emailFounder, markRefunded } from "../lib/founders.js";

function validSignature(raw, signature, secret) {
  if (!signature || !secret) return false;
  const a = Buffer.from(crypto.createHmac("sha256", secret).update(raw).digest("hex"));
  const b = Buffer.from(String(signature));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
const reply = (text, status = 200) => new Response(text, { status });

export async function POST(request) {
  const raw = await request.text();
  if (!validSignature(raw, request.headers.get("x-signature"), process.env.LEMONSQUEEZY_WEBHOOK_SECRET)) return reply("Invalid signature", 401);
  if (!dbConfigured()) return reply("Database not set up", 503);

  let body;
  try { body = JSON.parse(raw); } catch { return reply("Bad JSON", 400); }
  const event = body?.meta?.event_name || request.headers.get("x-event-name");
  const data = body?.data;
  if (data?.type !== "orders" || !data.id) return reply("Ignored");

  const a = data.attributes || {};
  const isTest = Boolean(a.test_mode ?? body?.meta?.test_mode);
  if (isTest && process.env.LEMONSQUEEZY_COUNT_TEST_ORDERS !== "true") return reply("Ignored test order");
  const want = process.env.LEMONSQUEEZY_VARIANT_ID;
  if (want && String(a.first_order_item?.variant_id) !== String(want)) return reply("Ignored other product");

  const id = String(data.id).slice(0, 64);
  const p = await db();

  if (event === "order_refunded") {
    return reply((await markRefunded(p, "order_id", id)) ? "Refund recorded" : "Unknown order");
  }
  if (event !== "order_created" || a.status !== "paid") return reply("Ignored");

  const { f } = await recordFounder(p, {
    orderId: id, orderNumber: a.order_number, email: a.user_email, name: a.user_name,
    total: a.total_formatted ?? a.total, currency: a.currency, test: isTest, paidAt: a.created_at,
  });
  // Email the certificate once. Lemon Squeezy retries if we fail, so a later retry sends it.
  try { await emailFounder(p, f); } catch (err) {
    console.error("founder email failed", err);
    return reply(`Seat ${f.seat} recorded, email failed`, 500);
  }
  return reply(`Seat ${f.seat} recorded`);
}
