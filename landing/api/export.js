// GET /api/export?token=YOUR_ADMIN_TOKEN               -> waitlist as CSV
// GET /api/export?token=YOUR_ADMIN_TOKEN&list=founders  -> paid founders (seat numbers) as CSV
// Set ADMIN_TOKEN in your Vercel project's environment variables (a long random string).
import { pipeline, redisConfigured } from "../lib/redis.js";

const csvCell = (v) => {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // stop spreadsheet formula injection
  return `"${s.replace(/"/g, '""')}"`;
};

export async function GET(request) {
  const token = new URL(request.url).searchParams.get("token") || "";
  const expected = process.env.ADMIN_TOKEN || "";
  if (!expected || expected.length < 16 || token !== expected) {
    return new Response("Not allowed", { status: 401 });
  }
  if (!redisConfigured()) return new Response("Storage not set up", { status: 503 });

  const founders = new URL(request.url).searchParams.get("list") === "founders";
  let rows;
  if (founders) {
    const [ids] = await pipeline([["SMEMBERS", "founders:orders"]]);
    rows = [["seat", "paid_at", "email", "name", "total", "currency", "status", "order_number", "test"]];
    const people = [];
    for (let i = 0; i < ids.length; i += 200) {
      const batch = ids.slice(i, i + 200);
      const results = await pipeline(batch.map((id) => ["HGETALL", `founders:order:${id}`]));
      for (const flat of results) {
        const p = {};
        for (let k = 0; k < flat.length; k += 2) p[flat[k]] = flat[k + 1];
        people.push(p);
      }
    }
    people.sort((x, y) => Number(x.seat) - Number(y.seat));
    for (const p of people) rows.push(["#" + String(p.seat).padStart(4, "0"), p.paidAt, p.email, p.name, p.total, p.currency, p.status, p.orderNumber, p.test]);
  } else {
    const [emails] = await pipeline([["ZRANGE", "waitlist:order", 0, -1]]);
    rows = [["#", "joined_at", "email", "name", "country", "referrer"]];
    for (let i = 0; i < emails.length; i += 200) {
      const batch = emails.slice(i, i + 200);
      const results = await pipeline(batch.map((e) => ["HGETALL", `waitlist:person:${e}`]));
      results.forEach((flat, j) => {
        const p = {};
        for (let k = 0; k < flat.length; k += 2) p[flat[k]] = flat[k + 1];
        rows.push([i + j + 1, p.joinedAt, p.email || batch[j], p.name, p.country, p.referrer]);
      });
    }
  }
  const csv = rows.map((r) => r.map(csvCell).join(",")).join("\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="the-humans-${founders ? "founders" : "waitlist"}-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
