// GET /certificate?c=TOKEN -> the founder's printable certificate
import QRCode from "qrcode";
import { db, dbConfigured, ensureFounderId } from "../lib/db.js";
import { certificatePage, notFoundPage, verifyUrl } from "../lib/templates.js";

const html = (body, status = 200) => new Response(body, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });

export async function GET(request) {
  const token = new URL(request.url).searchParams.get("c") || "";
  if (!/^[a-f0-9]{32}$/.test(token) || !dbConfigured()) return html(notFoundPage("We couldn't find that certificate."), 404);
  const p = await db();
  const [[f]] = await p.query("SELECT * FROM founders WHERE cert_token = ?", [token]);
  if (!f) return html(notFoundPage("We couldn't find that certificate."), 404);
  if (f.status !== "paid") return html(notFoundPage("This founding seat was refunded, so the certificate is no longer active."), 410);
  await ensureFounderId(p, f);
  const qr = await QRCode.toString(verifyUrl(f.founder_id), { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#1B1A17", light: "#0000" } });
  return html(certificatePage(f, qr));
}
