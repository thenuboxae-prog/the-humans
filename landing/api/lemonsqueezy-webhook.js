// POST /api/lemonsqueezy-webhook  <- Lemon Squeezy calls this after each order / refund.
// Gives each paid founder the next seat number and emails them their certificate and badge.
// Env: LEMONSQUEEZY_WEBHOOK_SECRET (required), LEMONSQUEEZY_VARIANT_ID (optional),
//      LEMONSQUEEZY_COUNT_TEST_ORDERS="true" (optional, for test mode)
import crypto from "node:crypto";
import { db, dbConfigured, ensureFounderId } from "../lib/db.js";
import { mailConfigured, sendMail } from "../lib/mail.js";
import { founderEmail, founderAlert } from "../lib/templates.js";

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
    const [res] = await p.query("UPDATE founders SET status = 'refunded', refunded_at = UTC_TIMESTAMP() WHERE order_id = ?", [id]);
    return reply(res.affectedRows ? "Refund recorded" : "Unknown order");
  }
  if (event !== "order_created" || a.status !== "paid") return reply("Ignored");

  // Look up first: a repeated webhook must never use up a seat number.
  const [[existing]] = await p.query("SELECT seat FROM founders WHERE order_id = ?", [id]);
  if (!existing) await p.query(
    `INSERT INTO founders (order_id, order_number, email, name, total, currency, test, cert_token, paid_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, COALESCE(?, UTC_TIMESTAMP()))`,
    [id, String(a.order_number ?? "").slice(0, 32), String(a.user_email ?? "").slice(0, 254), String(a.user_name ?? "").slice(0, 120),
     String(a.total_formatted ?? a.total ?? "").slice(0, 32), String(a.currency ?? "").slice(0, 8), isTest ? 1 : 0,
     crypto.randomBytes(16).toString("hex"), a.created_at ? new Date(a.created_at).toISOString().slice(0, 19).replace("T", " ") : null]
  ).catch((err) => { if (err.code !== "ER_DUP_ENTRY") throw err; }); // two retries at the same moment
  const [[f]] = await p.query("SELECT * FROM founders WHERE order_id = ?", [id]);
  await ensureFounderId(p, f); // unique, checkable ID printed on the certificate and badge

  // Email the certificate once. Lemon Squeezy retries if we fail, so a later retry sends it.
  if (f.status === "paid" && !f.email_sent_at && f.email && mailConfigured()) {
    try {
      await sendMail({ to: f.email, ...founderEmail(f) });
      await p.query("UPDATE founders SET email_sent_at = UTC_TIMESTAMP() WHERE seat = ?", [f.seat]);
    } catch (err) {
      console.error("founder email failed", err);
      return reply(`Seat ${f.seat} recorded, email failed`, 500);
    }
    if (process.env.NOTIFY_EMAIL) sendMail({ to: process.env.NOTIFY_EMAIL, replyTo: f.email, ...founderAlert(f) }).catch((e) => console.error("founder alert failed", e));
  }
  return reply(`Seat ${f.seat} recorded`);
}
