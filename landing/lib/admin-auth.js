// Admin sign-in for /admin. The password is your ADMIN_TOKEN (hPanel environment variable, 16+ characters).
// After signing in, a signed cookie keeps you in for 12 hours. Changing ADMIN_TOKEN signs everyone out.
import crypto from "node:crypto";

const COOKIE = "th_admin";
const HOURS = 12;
const key = () => crypto.createHash("sha256").update("the-humans-admin-session:" + (process.env.ADMIN_TOKEN || "")).digest();
const sign = (v) => crypto.createHmac("sha256", key()).update(v).digest("base64url");
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };

export const adminConfigured = () => (process.env.ADMIN_TOKEN || "").length >= 16;

export function passwordOk(pw) {
  if (!adminConfigured()) return false;
  const h = (v) => crypto.createHash("sha256").update(String(v)).digest(); // equal length, so the compare is constant-time
  return crypto.timingSafeEqual(h(pw || ""), h(process.env.ADMIN_TOKEN));
}

function cookieValue(request) {
  const m = (request.headers.get("cookie") || "").match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  return m ? m[1] : "";
}
export function sessionOk(request) {
  if (!adminConfigured()) return false;
  const [exp, sig] = cookieValue(request).split(".");
  return Boolean(exp && sig && Number(exp) > Date.now() && same(sig, sign(exp)));
}
const secure = (request) => new URL(request.url).protocol === "https:" || (request.headers.get("x-forwarded-proto") || "").startsWith("https");
export function loginCookie(request) {
  const exp = String(Date.now() + HOURS * 3600e3);
  return `${COOKIE}=${exp}.${sign(exp)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${HOURS * 3600}${secure(request) ? "; Secure" : ""}`;
}
export const logoutCookie = (request) => `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure(request) ? "; Secure" : ""}`;

// Blocks other websites from sending admin actions on your behalf.
export function sameOrigin(request) {
  const o = request.headers.get("origin");
  if (!o) return true;
  try { return new URL(o).host === (request.headers.get("x-forwarded-host") || request.headers.get("host")); } catch { return false; }
}
