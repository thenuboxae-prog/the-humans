// GET /api/seats -> { status, percent }
// Shows how full the current founding batch is WITHOUT revealing how many people paid.
// Set FOUNDING_BATCH_SIZE in Vercel (e.g. 300). Only you know this number.
//   status: "open" | "almost" (75%+) | "full"
//   percent: rounded to the nearest 5, or null if no batch size is set
import { pipeline, redisConfigured } from "../lib/redis.js";

export async function GET() {
  const batch = Number(process.env.FOUNDING_BATCH_SIZE || 0);
  let status = "open", percent = null;
  if (batch > 0 && redisConfigured()) {
    try {
      const [paid, refunded] = await pipeline([["SCARD", "founders:orders"], ["SCARD", "founders:refunded"]]);
      const sold = Math.max(0, paid - refunded);
      const raw = Math.min(100, (sold / batch) * 100);
      percent = sold >= batch ? 100 : Math.min(95, Math.round(raw / 5) * 5);
      status = sold >= batch ? "full" : raw >= 75 ? "almost" : "open";
    } catch {}
  }
  return new Response(JSON.stringify({ status, percent, batch: "1" }), {
    headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=30" },
  });
}
