// POST /api/waitlist -> save a sign-up, email you about it, and send them a welcome email
// GET  /api/waitlist -> { count }
import { db, dbConfigured, hit } from "../lib/db.js";
import { mailConfigured, sendMail } from "../lib/mail.js";
import { waitlistAlert, waitlistWelcomeEmail } from "../lib/templates.js";

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const clean = (v, max) => String(v ?? "").replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, max);
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

export async function GET() {
  if (!dbConfigured()) return json({ count: 0 });
  try {
    const [[row]] = await (await db()).query("SELECT COUNT(*) AS n FROM waitlist");
    return json({ count: Number(row.n) });
  } catch { return json({ count: 0 }); }
}

export async function POST(request) {
  const store = dbConfigured(), mail = mailConfigured();
  if (!store && !mail) return json({ ok: false, error: "The waitlist is not set up yet." }, 503);

  let data;
  try { data = await request.json(); } catch { return json({ ok: false, error: "Invalid request." }, 400); }
  if (data.website) return json({ ok: true }); // bot trap

  const email = clean(data.email, 254).toLowerCase();
  if (!EMAIL_RE.test(email)) return json({ ok: false, error: "Please enter a valid email." }, 400);
  const name = clean(data.name, 80), country = clean(data.country, 80);
  const referrer = clean(request.headers.get("referer"), 300);

  let isNew = true, count = 0;
  if (store) {
    try {
      const ip = (request.headers.get("x-forwarded-for") || "unknown").split(",")[0].trim().slice(0, 64);
      if ((await hit(`wl:${ip}`, 600)) > 10) return json({ ok: false, error: "Too many tries. Please wait a few minutes." }, 429);
      const p = await db();
      const [res] = await p.query("INSERT IGNORE INTO waitlist (email, name, country, referrer) VALUES (?, ?, ?, ?)", [email, name, country, referrer]);
      isNew = res.affectedRows === 1;
      const [[row]] = await p.query("SELECT COUNT(*) AS n FROM waitlist");
      count = Number(row.n);
    } catch (err) {
      console.error("waitlist storage failed", err);
      if (!mail) return json({ ok: false, error: "Something went wrong. Please try again." }, 500);
    }
  }

  if (mail && isNew) {
    const jobs = [];
    if (process.env.NOTIFY_EMAIL) jobs.push(sendMail({ to: process.env.NOTIFY_EMAIL, replyTo: email, ...waitlistAlert({ name, email, country, referrer, count }) }));
    if (process.env.WAITLIST_WELCOME !== "off") jobs.push(sendMail({ to: email, ...waitlistWelcomeEmail({ name }) }));
    const results = await Promise.allSettled(jobs);
    results.filter((r) => r.status === "rejected").forEach((r) => console.error("waitlist email failed", r.reason));
    if (!store && results.every((r) => r.status === "rejected")) return json({ ok: false, error: "Something went wrong. Please try again." }, 500);
  }
  return json({ ok: true, already: !isNew, count });
}
