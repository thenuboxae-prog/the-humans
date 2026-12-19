// GET /certificate?c=TOKEN -> the founder's printable certificate
import { db, dbConfigured } from "../lib/db.js";
import { certificatePage, notFoundPage } from "../lib/templates.js";

const html = (body, status = 200) => new Response(body, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });

export async function GET(request) {
  const token = new URL(request.url).searchParams.get("c") || "";
  if (!/^[a-f0-9]{32}$/.test(token) || !dbConfigured()) return html(notFoundPage("We couldn't find that certificate."), 404);
  const [[f]] = await (await db()).query("SELECT * FROM founders WHERE cert_token = ?", [token]);
  if (!f) return html(notFoundPage("We couldn't find that certificate."), 404);
  if (f.status !== "paid") return html(notFoundPage("This founding seat was refunded, so the certificate is no longer active."), 410);
  return html(certificatePage(f));
}
