// POST /api/waitlist  -> add someone to the waitlist (saved in Upstash Redis and/or emailed to you via Resend)
// GET  /api/waitlist  -> { count } (public number of people on the waitlist)
import { pipeline, redisConfigured } from "../lib/redis.js";
import { notifyConfigured, notifySignup } from "../lib/notify.js";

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
  const store = redisConfigured(), mail = notifyConfigured();
  if (!store && !mail) return json({ ok: false, error: "The waitlist is not set up yet." }, 503);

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
  const referrer = clean(request.headers.get("referer"), 300);

  let added = 1, count = 0;
  if (store) {
    // Simple rate limit: 10 sign-ups per IP per 10 minutes.
    const ip = (request.headers.get("x-forwarded-for") || "unknown").split(",")[0].trim();
    const rlKey = `waitlist:rl:${ip}`;
    try {
      const [hits] = await pipeline([["INCR", rlKey], ["EXPIRE", rlKey, 600, "NX"]]);
      if (hits > 10) return json({ ok: false, error: "Too many tries. Please wait a few minutes." }, 429);

      const now = Date.now();
      [added] = await pipeline([["SADD", EMAILS, email]]);
      if (added === 1) {
        await pipeline([
          ["ZADD", ORDER, now, email],
          ["HSET", person(email), "email", email, "name", name, "country", country,
            "joinedAt", new Date(now).toISOString(), "referrer", referrer],
        ]);
      }
      [count] = await pipeline([["SCARD", EMAILS]]);
    } catch (err) {
      console.error("waitlist storage failed", err);
      if (!mail) return json({ ok: false, error: "Something went wrong. Please try again." }, 500);
    }
  }

  // Email you about new sign-ups (not repeats).
  if (mail && added === 1) {
    try {
      await notifySignup({ name, email, country, referrer, count });
    } catch (err) {
      console.error("waitlist email failed", err);
      // If the email is the only place we keep sign-ups, tell the visitor to retry.
      if (!store) return json({ ok: false, error: "Something went wrong. Please try again." }, 500);
    }
  }

  return json({ ok: true, already: added !== 1, count });
}
