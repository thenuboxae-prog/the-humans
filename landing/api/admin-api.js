// /api/admin/* : data for the admin dashboard. Everything except login needs the admin cookie.
import { db, dbConfigured, hit, cleanFounderId } from "../lib/db.js";
import { passwordOk, sessionOk, loginCookie, logoutCookie, sameOrigin, adminConfigured } from "../lib/admin-auth.js";
import { mailConfigured, sendMail } from "../lib/mail.js";
import { founderEmail } from "../lib/templates.js";
import { paypalConfigured, isLive } from "../lib/paypal.js";

const json = (d, status = 200, headers = {}) => Response.json(d, { status, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex", ...headers } });
const action = (request) => request.url.split("?")[0].replace(/\/+$/, "").split("/api/admin/")[1] || "";
const PAGE = 25;
const ipOf = (r) => ((r.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown").slice(0, 64);
const num = (v, d) => { const n = parseInt(v, 10); return Number.isFinite(n) && n > 0 ? n : d; };

export async function POST(request) {
  if (!sameOrigin(request)) return json({ error: "Not allowed" }, 403);
  const a = action(request);
  if (a === "login") {
    if (!adminConfigured()) return json({ error: "Set ADMIN_TOKEN (16+ characters) in Hostinger first." }, 503);
    if (dbConfigured() && (await hit(`login:${ipOf(request)}`, 900)) > 10) return json({ error: "Too many tries. Wait 15 minutes." }, 429);
    const { password } = await request.json().catch(() => ({}));
    if (!passwordOk(password)) return json({ error: "Wrong password." }, 401);
    return json({ ok: true }, 200, { "Set-Cookie": loginCookie(request) });
  }
  if (a === "logout") return json({ ok: true }, 200, { "Set-Cookie": logoutCookie(request) });
  if (!sessionOk(request)) return json({ error: "Please sign in again." }, 401);
  if (!dbConfigured()) return json({ error: "Database not set up" }, 503);
  if (a === "resend") {
    const { seat } = await request.json().catch(() => ({}));
    const p = await db();
    const [[f]] = await p.query("SELECT * FROM founders WHERE seat = ?", [num(seat, 0)]);
    if (!f) return json({ error: "No such seat." }, 404);
    if (f.status !== "paid") return json({ error: "This seat was refunded." }, 409);
    if (!f.email) return json({ error: "No email on this seat." }, 409);
    if (!mailConfigured()) return json({ error: "Email isn't set up (SMTP_USER / SMTP_PASS)." }, 503);
    try { await sendMail({ to: f.email, ...founderEmail(f) }); } catch (e) { console.error("resend failed", e); return json({ error: "Sending failed. Check the email settings." }, 502); }
    await p.query("UPDATE founders SET email_sent_at = UTC_TIMESTAMP() WHERE seat = ?", [f.seat]);
    return json({ ok: true, to: f.email });
  }
  return json({ error: "Unknown action" }, 404);
}

export async function GET(request) {
  if (!sessionOk(request)) return json({ error: "Please sign in again." }, 401);
  if (!dbConfigured()) return json({ error: "Database not set up" }, 503);
  const q = new URL(request.url).searchParams;
  const p = await db();
  const withTest = q.get("test") === "1";
  const T = withTest ? "" : " AND test = 0";
  const a = action(request);

  if (a === "stats") {
    const one = async (sql, args = []) => Number((await p.query(sql, args))[0][0]?.n || 0);
    const [revRows] = await p.query(`SELECT total, COUNT(*) n FROM founders WHERE status = 'paid'${T} GROUP BY total`);
    const revenue = revRows.reduce((s, r) => s + (parseFloat(String(r.total).replace(/[^\d.]/g, "")) || 0) * Number(r.n), 0);
    const [days] = await p.query(`SELECT DATE_FORMAT(paid_at, '%Y-%m-%d') d, COUNT(*) n FROM founders WHERE status = 'paid'${T} AND paid_at >= UTC_DATE() - INTERVAL 29 DAY GROUP BY d`);
    const byDay = Object.fromEntries(days.map((r) => [r.d, Number(r.n)]));
    const perDay = [];
    for (let i = 29; i >= 0; i--) { const d = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10); perDay.push({ d, n: byDay[d] || 0 }); }
    const [fl] = await p.query(`SELECT seat, name, paid_at at, test FROM founders WHERE 1=1${T} ORDER BY paid_at DESC LIMIT 8`);
    const [rf] = await p.query(`SELECT seat, name, refunded_at at FROM founders WHERE refunded_at IS NOT NULL${T} ORDER BY refunded_at DESC LIMIT 5`);
    const [wl] = await p.query("SELECT name, email, country, created_at at FROM waitlist ORDER BY created_at DESC LIMIT 8");
    const [co] = await p.query("SELECT name, created_at at FROM checkouts WHERE paid_at IS NULL ORDER BY created_at DESC LIMIT 5");
    const activity = [
      ...fl.map((r) => ({ type: "founder", at: r.at, seat: r.seat, name: r.name, test: Boolean(r.test) })),
      ...rf.map((r) => ({ type: "refund", at: r.at, seat: r.seat, name: r.name })),
      ...wl.map((r) => ({ type: "waitlist", at: r.at, name: r.name || r.email, country: r.country })),
      ...co.map((r) => ({ type: "checkout", at: r.at, name: r.name })),
    ].sort((x, y) => String(y.at).localeCompare(String(x.at))).slice(0, 14);
    const started7 = await one("SELECT COUNT(*) n FROM checkouts WHERE created_at >= UTC_TIMESTAMP() - INTERVAL 7 DAY");
    const paid7 = await one("SELECT COUNT(*) n FROM checkouts WHERE created_at >= UTC_TIMESTAMP() - INTERVAL 7 DAY AND paid_at IS NOT NULL");
    return json({
      now: new Date().toISOString(), withTest,
      payments: { enabled: paypalConfigured(), live: isLive() },
      founders: {
        active: await one(`SELECT COUNT(*) n FROM founders WHERE status = 'paid'${T}`),
        refunded: await one(`SELECT COUNT(*) n FROM founders WHERE status = 'refunded'${T}`),
        test: await one("SELECT COUNT(*) n FROM founders WHERE status = 'paid' AND test = 1"),
        today: await one(`SELECT COUNT(*) n FROM founders WHERE status = 'paid'${T} AND paid_at >= UTC_DATE()`),
        week: await one(`SELECT COUNT(*) n FROM founders WHERE status = 'paid'${T} AND paid_at >= UTC_TIMESTAMP() - INTERVAL 7 DAY`),
        notEmailed: await one(`SELECT COUNT(*) n FROM founders WHERE status = 'paid'${T} AND email_sent_at IS NULL`),
        lastSeat: await one("SELECT COALESCE(MAX(seat), 0) n FROM founders"),
      },
      revenue: { amount: Math.round(revenue * 100) / 100, currency: "USD" },
      waitlist: {
        total: await one("SELECT COUNT(*) n FROM waitlist"),
        today: await one("SELECT COUNT(*) n FROM waitlist WHERE created_at >= UTC_DATE()"),
        week: await one("SELECT COUNT(*) n FROM waitlist WHERE created_at >= UTC_TIMESTAMP() - INTERVAL 7 DAY"),
      },
      checkouts: { unpaid: await one("SELECT COUNT(*) n FROM checkouts WHERE paid_at IS NULL"), started7, paid7 },
      perDay, activity,
    });
  }

  const page = num(q.get("page"), 1), off = (page - 1) * PAGE;
  const term = (q.get("q") || "").trim().slice(0, 100);
  const like = `%${term.replace(/[\\%_]/g, (c) => "\\" + c)}%`;
  const list = async (base, where, args, order, cols) => {
    const [[{ n }]] = await p.query(`SELECT COUNT(*) n FROM ${base} WHERE ${where}`, args);
    const [rows] = await p.query(`SELECT ${cols} FROM ${base} WHERE ${where} ORDER BY ${order} LIMIT ${PAGE} OFFSET ${off}`, args);
    return json({ rows, total: Number(n), page, pages: Math.max(1, Math.ceil(Number(n) / PAGE)) });
  };

  if (a === "founders") {
    const where = [], args = [];
    const status = q.get("status") || "active";
    if (status === "active") where.push(`status = 'paid'${T}`);
    else if (status === "refunded") where.push(`status = 'refunded'${T}`);
    else if (status === "test") where.push("test = 1");
    else if (!withTest) where.push("test = 0");
    if (term) {
      const id = cleanFounderId(term);
      if (id) { where.push("founder_id = ?"); args.push(id); }
      else if (/^#?\d{1,6}$/.test(term)) { where.push("seat = ?"); args.push(parseInt(term.replace("#", ""), 10)); }
      else { where.push("(name LIKE ? OR email LIKE ? OR payer_email LIKE ? OR phone LIKE ? OR founder_id LIKE ?)"); args.push(like, like, like, like, like); }
    }
    return list("founders", where.join(" AND ") || "1=1", args, "seat DESC",
      "seat, founder_id, name, email, payer_email, phone, total, currency, status, test, paid_at, refunded_at, email_sent_at, cert_token");
  }
  if (a === "waitlist") {
    return term ? list("waitlist", "(name LIKE ? OR email LIKE ? OR country LIKE ?)", [like, like, like], "id DESC", "id, name, email, country, referrer, created_at")
      : list("waitlist", "1=1", [], "id DESC", "id, name, email, country, referrer, created_at");
  }
  if (a === "checkouts") {
    return term ? list("checkouts", "paid_at IS NULL AND (name LIKE ? OR email LIKE ? OR phone LIKE ?)", [like, like, like], "created_at DESC", "order_id, name, email, phone, created_at")
      : list("checkouts", "paid_at IS NULL", [], "created_at DESC", "order_id, name, email, phone, created_at");
  }
  if (a === "verify") {
    const raw = (q.get("id") || "").trim();
    const id = cleanFounderId(raw);
    const seat = /^#?\d{1,6}$/.test(raw) ? parseInt(raw.replace("#", ""), 10) : 0;
    if (!id && !seat) return json({ state: "invalid" });
    const [[f]] = await p.query(`SELECT seat, founder_id, name, email, phone, status, test, paid_at, refunded_at, email_sent_at, cert_token FROM founders WHERE ${id ? "founder_id = ?" : "seat = ?"}`, [id || seat]);
    if (!f) return json({ state: "notfound", id: id || raw });
    return json({ state: f.status === "paid" ? "valid" : "refunded", f });
  }
  return json({ error: "Unknown" }, 404);
}
