// Runs The Humans as a normal Node.js app (Hostinger Business/Cloud "Node.js web app", a VPS, etc.).
// Serves landing/index.html, the API routes in landing/api, founder certificates, badges and the public verify page. Node 20+.
// Run `npm install` once (Hostinger does this for you), then `npm start`.
import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "landing");
const PORT = Number(process.env.PORT) || 3000;
const MAX_BODY = 256 * 1024;

const routes = {
  "/api/waitlist": () => import("./landing/api/waitlist.js"),
  "/api/export": () => import("./landing/api/export.js"),
  "/api/lemonsqueezy-webhook": () => import("./landing/api/lemonsqueezy-webhook.js"),
  "/certificate": () => import("./landing/api/certificate.js"),
  "/badge.svg": () => import("./landing/api/badge.js"),
  "/verify": () => import("./landing/api/verify.js"),
  "/api/paypal/config": () => import("./landing/api/paypal-config.js"),
  "/api/paypal/create-order": () => import("./landing/api/paypal-create.js"),
  "/api/paypal/capture-order": () => import("./landing/api/paypal-capture.js"),
  "/api/paypal-webhook": () => import("./landing/api/paypal-webhook.js"),
};

const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8", ".xml": "application/xml", ".json": "application/json" };
const PRIVATE = /^\/(api|lib)(\/|$)|^\/package\.json$/; // never served as files

const SECURITY = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "SAMEORIGIN",
  "Strict-Transport-Security": "max-age=31536000",
};

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on("data", (c) => { size += c.length; if (size <= MAX_BODY) chunks.push(c); });
    req.on("end", () => size > MAX_BODY ? reject(Object.assign(new Error("too large"), { status: 413 })) : resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

async function handleApi(req, res, load, url) {
  const mod = await load();
  const handler = mod[req.method];
  if (typeof handler !== "function") { res.writeHead(405, { Allow: Object.keys(mod).filter((k) => /^[A-Z]+$/.test(k)).join(", ") }); return res.end(); }
  const body = req.method === "GET" || req.method === "HEAD" ? undefined : await readBody(req);
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) headers.set(k, Array.isArray(v) ? v.join(", ") : String(v));
  if (!headers.has("x-forwarded-for")) headers.set("x-forwarded-for", req.socket.remoteAddress || "unknown");
  const response = await handler(new Request(url, { method: req.method, headers, body }));
  const out = Buffer.from(await response.arrayBuffer());
  res.writeHead(response.status, { ...SECURITY, ...Object.fromEntries(response.headers) });
  res.end(out);
}

async function handleStatic(req, res, pathname) {
  if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405); return res.end(); }
  let rel = decodeURIComponent(pathname);
  if (rel.endsWith("/")) rel += "index.html";
  const file = path.normalize(path.join(ROOT, rel));
  if (!file.startsWith(ROOT + path.sep) || PRIVATE.test(rel)) { res.writeHead(404); return res.end("Not found"); }
  try {
    const data = await fs.readFile(file);
    const type = TYPES[path.extname(file).toLowerCase()] || "application/octet-stream";
    const cache = type.startsWith("text/html") ? "no-cache" : "public, max-age=86400";
    res.writeHead(200, { ...SECURITY, "Content-Type": type, "Cache-Control": cache });
    res.end(req.method === "HEAD" ? undefined : data);
  } catch {
    // Unknown paths fall back to the home page.
    const data = await fs.readFile(path.join(ROOT, "index.html"));
    res.writeHead(rel === "/index.html" ? 200 : 404, { ...SECURITY, "Content-Type": TYPES[".html"], "Cache-Control": "no-cache" });
    res.end(req.method === "HEAD" ? undefined : data);
  }
}

http.createServer(async (req, res) => {
  try {
    const proto = (req.headers["x-forwarded-proto"] || "http").split(",")[0].trim();
    const url = new URL(req.url, `${proto}://${req.headers.host || "localhost"}`);
    const route = url.pathname.replace(/\/+$/, "");
    const load = routes[route]
      || (route.startsWith("/api/admin/") && (() => import("./landing/api/admin-api.js")))
      || ((route === "/admin" || route.startsWith("/admin/")) && (() => import("./landing/api/admin-page.js")));
    if (load) await handleApi(req, res, load, url);
    else await handleStatic(req, res, url.pathname);
  } catch (err) {
    if (!res.headersSent) { res.writeHead(err.status || 500, { "Content-Type": "text/plain" }); res.end(err.status === 413 ? "Too large" : "Server error"); }
    if (!err.status) console.error(err);
  }
}).listen(PORT, () => console.log(`The Humans is running on port ${PORT}`));
