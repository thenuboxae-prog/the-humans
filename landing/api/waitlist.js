// POST /api/waitlist  -> add someone to the waitlist
// GET  /api/waitlist  -> { count } (public number of people on the waitlist)
import { pipeline, redisConfigured } from "../lib/redis.js";

const EMAILS = "waitlist:emails";        // set of emails (no duplicates)
const ORDER = "waitlist:order";          // sorted set: email -> join time
const person = (email) => `waitlist:person:${email}`;

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

const clean = (v, max) => String(v ?? "").replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, max);
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

export async function GET() {
  if (!redisConfigured()) return json({ count: 0 });
  try {
    const [count] = await pipeline([["SCARD", EMAILS]]);
    return json({ count });
  } catch {
    return json({ count: 0 });
  }
}

export async function POST(request) {
  if (!redisConfigured()) return json({ ok: false, error: "Waitlist storage is not set up yet." }, 503);

  let data;
  try {
    data = await request.json();
  } catch {
    return json({ ok: false, error: "Invalid request." }, 400);
  }

  // Bot trap: real people never fill the hidden "website" field.
  if (data.website) return json({ ok: true });

  const email = clean(data.email, 254).toLowerCase();
  if (!EMAIL_RE.test(email)) return json({ ok: false, error: "Please enter a valid email." }, 400);
  const name = clean(data.name, 80);
  const country = clean(data.country, 80);

  // Simple rate limit: 10 sign-ups per IP per 10 minutes.
  const ip = (request.headers.get("x-forwarded-for") || "unknown").split(",")[0].trim();
  const rlKey = `waitlist:rl:${ip}`;

  try {
    const [hits] = await pipeline([["INCR", rlKey], ["EXPIRE", rlKey, 600, "NX"]]);
    if (hits > 10) return json({ ok: false, error: "Too many tries. Please wait a few minutes." }, 429);

    const now = Date.now();
    const [added] = await pipeline([["SADD", EMAILS, email]]);
    if (added === 1) {
      await pipeline([
        ["ZADD", ORDER, now, email],
        ["HSET", person(email), "email", email, "name", name, "country", country,
          "joinedAt", new Date(now).toISOString(), "referrer", clean(request.headers.get("referer"), 300)],
      ]);
    }
    const [count] = await pipeline([["SCARD", EMAILS]]);
    return json({ ok: true, already: added !== 1, count });
  } catch {
    return json({ ok: false, error: "Something went wrong. Please try again." }, 500);
  }
}
