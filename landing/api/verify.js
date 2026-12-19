// GET /verify?id=TH-0001-K7QM-3XRP -> public check that a Founding Human badge is real.
// Shows only the seat number, first name + last initial, join date and status. Never the email.
import { db, dbConfigured, hit, cleanFounderId } from "../lib/db.js";
import { verifyPage } from "../lib/templates.js";

const html = (body, status = 200) => new Response(body, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });

export async function GET(request) {
  const raw = (new URL(request.url).searchParams.get("id") || "").slice(0, 60);
  if (!raw.trim()) return html(verifyPage({ state: "form" }));
  const id = cleanFounderId(raw);
  if (!id) return html(verifyPage({ state: "invalid", input: raw }), 404);
  if (!dbConfigured()) return html(verifyPage({ state: "down", input: raw }), 503);
  const ip = ((request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown").slice(0, 64);
  if ((await hit(`verify:${ip}`, 600)) > 60) return html(verifyPage({ state: "slow", input: raw }), 429);
  const [[f]] = await (await db()).query("SELECT seat, name, paid_at, status, founder_id FROM founders WHERE founder_id = ?", [id]);
  if (!f) return html(verifyPage({ state: "notfound", input: id }), 404);
  return html(verifyPage({ state: f.status === "paid" ? "valid" : "refunded", input: id, f }));
}
