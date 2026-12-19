// GET /badge.svg?c=TOKEN -> the founder's badge as an SVG image
import { db, dbConfigured } from "../lib/db.js";
import { badgeSvg } from "../lib/templates.js";

export async function GET(request) {
  const token = new URL(request.url).searchParams.get("c") || "";
  if (!/^[a-f0-9]{32}$/.test(token) || !dbConfigured()) return new Response("Not found", { status: 404 });
  const [[f]] = await (await db()).query("SELECT seat, status FROM founders WHERE cert_token = ?", [token]);
  if (!f || f.status !== "paid") return new Response("Not found", { status: 404 });
  return new Response(badgeSvg(f.seat), { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=86400" } });
}
