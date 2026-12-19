// Records a paid founding seat (from PayPal or Lemon Squeezy) and emails the certificate.
import { ensureFounderId } from "./db.js";
import { mailConfigured, sendMail } from "./mail.js";
import { founderEmail, founderAlert } from "./templates.js";
import crypto from "node:crypto";

const sqlTime = (iso) => { const d = iso ? new Date(iso) : null; return d && !isNaN(d) ? d.toISOString().slice(0, 19).replace("T", " ") : null; };

// Checks the details typed before paying. Returns { name, email, phone } or { error }.
export function cleanBuyer(b = {}) {
  const name = String(b.name || "").replace(/\s+/g, " ").trim();
  const email = String(b.email || "").trim().toLowerCase();
  const phone = String(b.phone || "").replace(/[^\d+]/g, "").replace(/(?!^)\+/g, "");
  const digits = phone.replace(/\D/g, "").length;
  if (name.length < 2 || name.length > 80 || /[<>{}]/.test(name)) return { error: "Please enter your full name, as you'd like it on your certificate.", field: "name" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254) return { error: "Please enter a valid email address. Your certificate is sent there.", field: "email" };
  if (digits < 7 || digits > 15) return { error: "Please enter your phone number with the country code, e.g. +971 50 123 4567.", field: "phone" };
  return { name, email, phone };
}

// o = { orderId, orderNumber, email, payerEmail, name, phone, total, currency, test, paidAt }
// Safe to call many times for the same order: it never uses up a second seat number.
export async function recordFounder(p, o) {
  const [[existing]] = await p.query("SELECT seat FROM founders WHERE order_id = ?", [o.orderId]);
  let created = false;
  if (!existing) {
    try {
      await p.query(
        `INSERT INTO founders (order_id, order_number, email, payer_email, name, phone, total, currency, test, cert_token, paid_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, COALESCE(?, UTC_TIMESTAMP()))`,
        [String(o.orderId).slice(0, 64), String(o.orderNumber ?? "").slice(0, 32), String(o.email ?? "").slice(0, 254), String(o.payerEmail ?? "").slice(0, 254),
         String(o.name ?? "").trim().slice(0, 120), String(o.phone ?? "").slice(0, 32),
         String(o.total ?? "").slice(0, 32), String(o.currency ?? "").slice(0, 8), o.test ? 1 : 0, crypto.randomBytes(16).toString("hex"), sqlTime(o.paidAt)]);
      created = true;
    } catch (err) { if (err.code !== "ER_DUP_ENTRY") throw err; } // two calls at the same moment
  }
  const [[f]] = await p.query("SELECT * FROM founders WHERE order_id = ?", [o.orderId]);
  await ensureFounderId(p, f);
  return { f, created };
}

// Emails the certificate once. Throws if sending fails, so the caller can retry later.
export async function emailFounder(p, f) {
  if (f.status !== "paid" || f.email_sent_at || !f.email || !mailConfigured()) return false;
  await sendMail({ to: f.email, ...founderEmail(f) });
  await p.query("UPDATE founders SET email_sent_at = UTC_TIMESTAMP() WHERE seat = ?", [f.seat]);
  f.email_sent_at = new Date().toISOString();
  if (process.env.NOTIFY_EMAIL) sendMail({ to: process.env.NOTIFY_EMAIL, replyTo: f.email, ...founderAlert(f) }).catch((e) => console.error("founder alert failed", e));
  return true;
}

export async function markRefunded(p, where, value) {
  const col = where === "order_number" ? "order_number" : "order_id";
  const [res] = await p.query(`UPDATE founders SET status = 'refunded', refunded_at = UTC_TIMESTAMP() WHERE ${col} = ? AND status <> 'refunded'`, [value]);
  return res.affectedRows;
}
