// GET /api/founders -> { count, nextSeat }: paid founding members (refunds taken off) and the next seat number.
import { pipeline, redisConfigured } from "../lib/redis.js";
import { ORDERS, REFUNDED, SEQ } from "./lemonsqueezy-webhook.js";

export async function GET() {
  let count = 0, nextSeat = 1;
  if (redisConfigured()) {
    try {
      const [paid, refunded, seq] = await pipeline([["SCARD", ORDERS], ["SCARD", REFUNDED], ["GET", SEQ]]);
      count = Math.max(0, paid - refunded);
      nextSeat = Number(seq || 0) + 1;
    } catch {}
  }
  return new Response(JSON.stringify({ count, nextSeat }), {
    headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=30" },
  });
}
