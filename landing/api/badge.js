// GET /badge.svg?c=TOKEN -> the founder's badge as an SVG image
import { db, dbConfigured, ensureFounderId } from "../lib/db.js";
import { badgeSvg } from "../lib/templates.js";

export async function GET(request) {
  const token = new URL(request.url).searchParams.get("c") || "";
  if (!/^[a-f0-9]{32}$/.test(token) || !dbConfigured()) return new Response("Not found", { status: 404 });
  const p = await db();
  const [[f]] = await p.query("SELECT seat, status, founder_id FROM founders WHERE cert_token = ?", [token]);
  if (!f || f.status !== "paid") return new Response("Not found", { status: 404 });
  await ensureFounderId(p, f);
  return new Response(badgeSvg(f), { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "private, max-age=3600" } });
}
