// GET /api/export?token=ADMIN_TOKEN               -> waitlist as CSV
// GET /api/export?token=ADMIN_TOKEN&list=founders  -> founders (seat numbers) as CSV
// GET /api/export?token=ADMIN_TOKEN&list=checkouts -> everyone who filled in their details at checkout, paid or not
import crypto from "node:crypto";
import { db, dbConfigured } from "../lib/db.js";
import { SITE, seatNo } from "../lib/templates.js";
import { sessionOk } from "../lib/admin-auth.js";

const csvCell = (v) => {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // stop spreadsheet formula injection
  return `"${s.replace(/"/g, '""')}"`;
};
const same = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y); };

export async function GET(request) {
  const params = new URL(request.url).searchParams;
  const expected = process.env.ADMIN_TOKEN || "";
  const tokenOk = expected.length >= 16 && same(params.get("token") || "", expected);
  if (!tokenOk && !sessionOk(request)) return new Response("Not allowed: sign in at /admin first", { status: 401 }); // admin dashboard or ?token=
  if (!dbConfigured()) return new Response("Database not set up", { status: 503 });

  const p = await db();
  const founders = params.get("list") === "founders";
  let rows;
  if (founders) {
    const [list] = await p.query("SELECT * FROM founders ORDER BY seat");
    rows = [["seat", "founder_id", "paid_at", "email", "phone", "paypal_email", "name", "total", "currency", "status", "order_number", "test", "certificate_emailed", "certificate_link"],
      ...list.map((f) => ["#" + seatNo(f.seat), f.founder_id || "", f.paid_at, f.email, f.phone, f.payer_email, f.name, f.total, f.currency, f.status, f.order_number, f.test ? "yes" : "no",
        f.email_sent_at || "no", `${SITE()}/certificate?c=${f.cert_token}`])];
  } else if (params.get("list") === "checkouts") {
    const [list] = await p.query("SELECT * FROM checkouts ORDER BY created_at");
    rows = [["started_at", "name", "email", "phone", "paid", "paypal_order"], ...list.map((c) => [c.created_at, c.name, c.email, c.phone, c.paid_at ? "yes" : "no", c.order_id])];
  } else {
    const [list] = await p.query("SELECT * FROM waitlist ORDER BY id");
    rows = [["#", "joined_at", "email", "name", "country", "referrer"], ...list.map((w) => [w.id, w.created_at, w.email, w.name, w.country, w.referrer])];
  }
  const csv = rows.map((r) => r.map(csvCell).join(",")).join("\n");
  return new Response(csv, { headers: {
    "Content-Type": "text/csv; charset=utf-8", "Cache-Control": "no-store",
    "Content-Disposition": `attachment; filename="the-humans-${founders ? "founders" : params.get("list") === "checkouts" ? "checkouts" : "waitlist"}-${new Date().toISOString().slice(0, 10)}.csv"` } });
}
