// GET /admin                 -> admin dashboard (or the sign-in page)
// GET /admin/certificates    -> print many certificates at once (?from=1&to=50), one PDF
import QRCode from "qrcode";
import { sessionOk, adminConfigured } from "../lib/admin-auth.js";
import { db, dbConfigured, ensureFounderId } from "../lib/db.js";
import { certificatesPrintPage, verifyUrl } from "../lib/templates.js";

const html = (body, status = 200) => new Response(body, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" } });

export async function GET(request) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "");
  if (!adminConfigured()) return html(shell("Admin", `<div class="login"><h1>Admin isn't switched on yet</h1><p>Add <b>ADMIN_TOKEN</b> (a password of 16+ characters) to the Node.js app's environment variables in Hostinger, redeploy, then come back here and sign in with it.</p></div>`), 503);
  if (!sessionOk(request)) return path === "/admin" ? html(shell("Sign in · Admin", LOGIN)) : Response.redirect(new URL("/admin", url), 302);

  if (path === "/admin/certificates") {
    if (!dbConfigured()) return html("Database not set up", 503);
    const from = Math.max(1, parseInt(url.searchParams.get("from"), 10) || 1);
    const to = Math.min(from + 199, Math.max(from, parseInt(url.searchParams.get("to"), 10) || from + 49)); // at most 200 per print
    const p = await db();
    const [rows] = await p.query("SELECT * FROM founders WHERE status = 'paid' AND seat BETWEEN ? AND ? ORDER BY seat", [from, to]);
    const list = [];
    for (const f of rows) {
      await ensureFounderId(p, f);
      list.push({ f, qr: await QRCode.toString(verifyUrl(f.founder_id), { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#1B1A17", light: "#0000" } }) });
    }
    if (!list.length) return html(shell("No certificates", `<div class="login"><h1>No active founders in seats ${from}–${to}</h1><p><a href="/admin">Back to the dashboard</a></p></div>`), 404);
    return html(certificatesPrintPage(list));
  }
  if (path === "/admin") return html(shell("Admin · The Humans", DASHBOARD));
  return Response.redirect(new URL("/admin", url), 302);
}

const shell = (title, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><meta name="robots" content="noindex, nofollow">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo+Black&family=IBM+Plex+Mono:wght@400;600&family=Newsreader:opsz,wght@6..72,400;6..72,600&display=swap" rel="stylesheet">
<style>${CSS}</style></head><body>${body}</body></html>`;

const CSS = `
:root{--paper:#F2EEE5;--card:#FBF9F4;--line:#E4DED2;--ink:#1B1A17;--ink2:#3A372F;--muted:#5A554C;--red:#C8402A;--green:#1F6B3A;--mono:'IBM Plex Mono',ui-monospace,monospace;--head:'Archivo Black',Impact,sans-serif}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}body{margin:0;background:var(--paper);color:var(--ink);font:17px/1.45 'Newsreader',Georgia,serif}
[hidden]{display:none!important}a{color:inherit}
button,input,select{font:inherit;color:inherit}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:42px;padding:9px 14px;font:600 14px var(--mono);border:2px solid var(--ink);background:var(--ink);color:var(--paper);cursor:pointer;text-decoration:none;white-space:nowrap}
.btn.ghost{background:transparent;color:var(--ink)}.btn.sm{min-height:34px;padding:5px 10px;font-size:12.5px}
.btn:focus-visible,input:focus-visible,select:focus-visible,a:focus-visible{outline:3px solid var(--red);outline-offset:2px}
input,select{min-height:42px;padding:8px 12px;border:2px solid var(--ink);background:var(--card);border-radius:0}
.login{max-width:420px;margin:12vh auto;padding:30px;background:var(--card);border:2px solid var(--ink);box-shadow:8px 8px 0 var(--ink)}
.login h1{font:400 30px/1.05 var(--head);margin:8px 0 18px}.login form{display:grid;gap:12px}.login label{font:600 13px var(--mono)}
.logo{font:400 22px var(--head);letter-spacing:-.5px;text-decoration:none}.logo i{font-style:normal;color:var(--red)}
.err{font:600 14px var(--mono);color:var(--red);min-height:1.2em;margin:0}
.top{position:sticky;top:0;z-index:5;background:var(--paper);border-bottom:2px solid var(--ink)}
.top .in{max-width:1280px;margin:0 auto;padding:12px 20px;display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.tag{font:600 11px var(--mono);letter-spacing:1px;text-transform:uppercase;border:2px solid currentColor;padding:3px 7px}
.live{display:inline-flex;align-items:center;gap:7px;font:600 12px var(--mono);color:var(--muted)}
.dot{width:9px;height:9px;border-radius:50%;background:var(--green);box-shadow:0 0 0 0 rgba(31,107,58,.5);animation:pulse 2s infinite}.dot.off{background:#999;animation:none}
@keyframes pulse{70%{box-shadow:0 0 0 8px rgba(31,107,58,0)}100%{box-shadow:0 0 0 0 rgba(31,107,58,0)}}
@media (prefers-reduced-motion:reduce){.dot{animation:none}}
.spacer{flex:1}.chk{display:inline-flex;gap:6px;align-items:center;font:600 12.5px var(--mono);cursor:pointer}.chk input{min-height:0;width:18px;height:18px}
main{max-width:1280px;margin:0 auto;padding:22px 20px 60px}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:14px}
.kpi{background:var(--card);border:2px solid var(--ink);padding:14px 16px}
.kpi .l{font:600 11.5px var(--mono);letter-spacing:1px;text-transform:uppercase;color:var(--muted);display:flex;align-items:center;gap:7px}
.kpi .v{font:400 38px/1.05 var(--head);letter-spacing:-1px;margin-top:6px}.kpi .s{font:13px var(--mono);color:var(--muted);margin-top:4px}
.kpi.hero{grid-column:span 2;box-shadow:6px 6px 0 var(--ink)}.kpi.hero .v{font-size:64px}
@media (max-width:560px){.kpi.hero{grid-column:1/-1}.kpi .v{font-size:30px}.kpi.hero .v{font-size:52px}}
.grid2{display:grid;grid-template-columns:2fr 1fr;gap:18px;margin-top:18px}@media (max-width:900px){.grid2{grid-template-columns:1fr}}
.panel{background:var(--card);border:2px solid var(--ink);padding:16px 18px;min-width:0}
.panel h2{font:400 20px var(--head);margin:0 0 12px;display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.panel h2 small{font:600 12px var(--mono);color:var(--muted);letter-spacing:.5px}
.chart{position:relative}.chart svg{display:block;width:100%;height:220px;overflow:visible}
.tip{position:absolute;pointer-events:none;background:var(--ink);color:var(--paper);font:600 12.5px var(--mono);padding:6px 9px;white-space:nowrap;transform:translate(-50%,-100%);margin-top:-8px}
details.tbl summary{font:600 12.5px var(--mono);cursor:pointer;margin-top:8px;color:var(--muted)}details.tbl table{font:13px var(--mono);margin-top:8px}
.feed{list-style:none;margin:0;padding:0;display:grid;gap:2px;max-height:300px;overflow:auto}
.feed li{display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:baseline;padding:7px 0;border-bottom:1px solid var(--line);font-size:15.5px}
.feed .ic{font:600 11px var(--mono);padding:2px 6px;border:1.5px solid currentColor;text-transform:uppercase}
.feed .t{font:12px var(--mono);color:var(--muted)}.ic.founder{color:var(--green)}.ic.refund{color:var(--red)}.ic.waitlist{color:var(--ink2)}.ic.checkout{color:var(--muted)}
.tools{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:18px;margin-top:18px}
.row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.row input{flex:1;min-width:140px}
.vres{margin-top:12px;border:2px dashed var(--ink);padding:12px;font-size:15.5px}.vres .tag.ok{color:var(--green)}.vres .tag.bad{color:var(--red)}
.tabs{display:flex;gap:0;margin-top:26px;border-bottom:2px solid var(--ink);flex-wrap:wrap}
.tabs button{border:2px solid var(--ink);border-bottom:0;background:transparent;padding:10px 16px;font:600 14px var(--mono);cursor:pointer;margin-right:-2px;min-height:44px}
.tabs button[aria-selected="true"]{background:var(--ink);color:var(--paper)}
.listbar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:14px 0}.listbar input{flex:1;min-width:200px}
table.list{width:100%;border-collapse:collapse;background:var(--card);border:2px solid var(--ink)}
table.list th{font:600 11.5px var(--mono);letter-spacing:.8px;text-transform:uppercase;text-align:left;color:var(--muted);padding:10px;border-bottom:2px solid var(--ink);white-space:nowrap}
table.list td{padding:10px;border-bottom:1px solid var(--line);vertical-align:top;font-size:15.5px}
table.list td.m{font:13px var(--mono)}table.list .acts{display:flex;gap:6px;flex-wrap:wrap}
.st{font:600 11px var(--mono);padding:2px 6px;border:1.5px solid currentColor;text-transform:uppercase;white-space:nowrap}.st.paid{color:var(--green)}.st.refunded{color:var(--red)}.st.test{color:#8a6d00}
.muted{color:var(--muted)}.small{font-size:13px}
.pager{display:flex;gap:10px;align-items:center;justify-content:flex-end;margin-top:12px;font:600 13px var(--mono)}
.empty{padding:30px;text-align:center;color:var(--muted);font-style:italic}
@media (max-width:760px){
  table.list,table.list tbody,table.list tr,table.list td{display:block;width:100%}table.list thead{display:none}
  table.list tr{border-bottom:2px solid var(--ink);padding:10px 4px}table.list td{border:0;padding:3px 8px}
  table.list td[data-l]::before{content:attr(data-l) ": ";font:600 11px var(--mono);text-transform:uppercase;color:var(--muted)}
}
.toast{position:fixed;right:18px;bottom:18px;z-index:20;background:var(--ink);color:var(--paper);padding:14px 18px;font:600 15px var(--mono);box-shadow:6px 6px 0 var(--red);max-width:calc(100% - 36px)}
`;

const LOGIN = `<div class="login">
<a class="logo" href="/">the humans<i>.</i></a>
<h1>Admin sign-in</h1>
<form id="f"><label for="pw">Admin password (your ADMIN_TOKEN)</label>
<input id="pw" name="password" type="password" autocomplete="current-password" required autofocus>
<button class="btn" type="submit">Sign in</button><p class="err" id="e" role="alert"></p></form>
</div>
<script>
document.getElementById("f").addEventListener("submit", async (ev) => {
  ev.preventDefault(); const e = document.getElementById("e"); e.textContent = "";
  const r = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: document.getElementById("pw").value }) });
  const d = await r.json().catch(() => ({})); if (r.ok) location.reload(); else e.textContent = d.error || "Couldn't sign in.";
});
</script>`;

const DASHBOARD = `
<header class="top"><div class="in">
  <a class="logo" href="/" target="_blank" rel="noopener">the humans<i>.</i></a><span class="tag">Admin</span>
  <span class="live" id="live"><span class="dot" id="dot"></span><span id="upd">Loading…</span></span>
  <span class="tag" id="paymode"></span>
  <span class="spacer"></span>
  <label class="chk"><input type="checkbox" id="withTest"> Include test orders</label>
  <button class="btn ghost sm" id="logout" type="button">Sign out</button>
</div></header>
<main>
  <section class="kpis" aria-label="Key numbers">
    <div class="kpi hero"><div class="l"><span class="dot"></span>Live Founding Humans</div><div class="v" id="k-active">–</div><div class="s" id="k-active-s"></div></div>
    <div class="kpi"><div class="l">Revenue</div><div class="v" id="k-rev">–</div><div class="s">paid seats, before PayPal fees</div></div>
    <div class="kpi"><div class="l">New today</div><div class="v" id="k-today">–</div><div class="s" id="k-week"></div></div>
    <div class="kpi"><div class="l">Waitlist</div><div class="v" id="k-wl">–</div><div class="s" id="k-wl-s"></div></div>
    <div class="kpi"><div class="l">Unfinished checkouts</div><div class="v" id="k-co">–</div><div class="s" id="k-co-s"></div></div>
    <div class="kpi"><div class="l">Refunded</div><div class="v" id="k-ref">–</div><div class="s" id="k-ref-s"></div></div>
  </section>

  <div class="grid2">
    <section class="panel"><h2>New founders per day <small>last 30 days · UTC</small></h2>
      <div class="chart" id="chart"><svg id="svg" role="img" aria-label="Bar chart of new founders per day for the last 30 days"></svg><div class="tip" id="tip" hidden></div></div>
      <details class="tbl"><summary>View as table</summary><table id="chartTable"></table></details>
    </section>
    <section class="panel"><h2>Latest activity</h2><ul class="feed" id="feed"><li class="muted">Loading…</li></ul></section>
  </div>

  <div class="tools">
    <section class="panel"><h2>Verify a certificate</h2>
      <form class="row" id="vf"><label for="vid" style="position:absolute;left:-9999px">Founder ID or seat number</label>
        <input id="vid" placeholder="TH-0001-K7QM-3XRP or seat 12" autocomplete="off" spellcheck="false"><button class="btn" type="submit">Check</button></form>
      <div id="vres" aria-live="polite"></div>
    </section>
    <section class="panel"><h2>Download lists</h2>
      <div class="row"><a class="btn ghost" href="/api/export?list=founders">Founders (CSV)</a><a class="btn ghost" href="/api/export">Waitlist (CSV)</a><a class="btn ghost" href="/api/export?list=checkouts">Unfinished (CSV)</a></div>
      <p class="small muted">Opens in Excel or Google Sheets.</p>
    </section>
    <section class="panel"><h2>Print certificates</h2>
      <form class="row" id="pf" action="/admin/certificates" target="_blank"><label class="small">Seats</label><input name="from" type="number" min="1" value="1" style="max-width:90px" aria-label="From seat"><span>to</span><input name="to" type="number" min="1" value="50" style="max-width:90px" aria-label="To seat"><button class="btn" type="submit">Open</button></form>
      <p class="small muted">Opens one page with every active certificate in that range (up to 200). Print → Save as PDF to get them all in one file.</p>
    </section>
  </div>

  <div class="tabs" role="tablist">
    <button role="tab" aria-selected="true" data-tab="founders">Founders</button>
    <button role="tab" aria-selected="false" data-tab="waitlist">Waitlist</button>
    <button role="tab" aria-selected="false" data-tab="checkouts">Unfinished checkouts</button>
  </div>
  <div class="listbar">
    <input id="q" type="search" placeholder="Search name, email, phone, Founder ID or seat" aria-label="Search">
    <select id="status" aria-label="Show"><option value="active">Active</option><option value="refunded">Refunded</option><option value="test">Test orders</option><option value="all">All</option></select>
    <span class="small muted" id="count"></span>
  </div>
  <div id="list"></div>
  <div class="pager"><button class="btn ghost sm" id="prev" type="button">← Prev</button><span id="pg"></span><button class="btn ghost sm" id="next" type="button">Next →</button></div>
</main>
<div class="toast" id="toast" role="status" hidden></div>
<script>
const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const toDate = (s) => s ? new Date(String(s).replace(" ", "T") + (String(s).endsWith("Z") ? "" : "Z")) : null;
const when = (s) => { const d = toDate(s); return d ? d.toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "–"; };
const ago = (s) => { const d = toDate(s); if (!d) return ""; const m = Math.round((Date.now() - d) / 60000); return m < 1 ? "just now" : m < 60 ? m + " min ago" : m < 1440 ? Math.round(m / 60) + " h ago" : Math.round(m / 1440) + " d ago"; };
const fmt = (n) => Number(n).toLocaleString();
const seat = (n) => "No. " + String(n).padStart(4, "0");
const api = async (path, opts) => { const r = await fetch(path, opts); if (r.status === 401) { location.reload(); throw new Error("signed out"); } const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || "Something went wrong"); return d; };
const toast = (msg) => { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 6000); };

const state = { tab: "founders", page: 1, lastSeat: null, updated: 0 };
const withTest = () => $("#withTest").checked ? "1" : "0";

/* ---- numbers, chart, activity (refreshes every 10 s) ---- */
async function loadStats() {
  try {
    const s = await api("/api/admin/stats?test=" + withTest());
    state.updated = Date.now(); $("#dot").classList.remove("off");
    if (localStorage.getItem("th-admin-test") === null && !s.payments.live && !$("#withTest").checked && s.founders.test) { $("#withTest").checked = true; loadList(); return loadStats(); } // in test mode, show test orders by default
    const pm = $("#paymode"); pm.textContent = !s.payments.enabled ? "PayPal off" : s.payments.live ? "PayPal live" : "PayPal test mode"; pm.style.color = s.payments.live ? "var(--green)" : "var(--red)";
    $("#k-active").textContent = fmt(s.founders.active);
    $("#k-active-s").textContent = (s.founders.week ? "+" + s.founders.week + " this week" : "none this week yet") + (!s.withTest && s.founders.test ? " · " + s.founders.test + " test orders hidden" : "");
    $("#k-rev").textContent = "$" + fmt(s.revenue.amount);
    $("#k-today").textContent = fmt(s.founders.today); $("#k-week").textContent = fmt(s.founders.week) + " in the last 7 days";
    $("#k-wl").textContent = fmt(s.waitlist.total); $("#k-wl-s").textContent = "+" + s.waitlist.today + " today · +" + s.waitlist.week + " this week";
    $("#k-co").textContent = fmt(s.checkouts.unpaid); $("#k-co-s").textContent = s.checkouts.started7 ? Math.round(100 * s.checkouts.paid7 / s.checkouts.started7) + "% of last week's checkouts paid" : "started but not paid";
    $("#k-ref").textContent = fmt(s.founders.refunded); $("#k-ref-s").textContent = s.founders.notEmailed ? s.founders.notEmailed + " certificate email(s) not sent yet" : "all certificates emailed";
    drawChart(s.perDay); drawFeed(s.activity);
    if (state.lastSeat !== null && s.founders.lastSeat > state.lastSeat) {
      const f = s.activity.find(a => a.type === "founder");
      toast("New Founding Human" + (f ? ": " + seat(f.seat) + " " + (f.name || "") : "") + "!");
      if (state.tab === "founders") loadList();
    }
    state.lastSeat = s.founders.lastSeat;
  } catch (e) { if (e.message !== "signed out") { $("#dot").classList.add("off"); $("#upd").textContent = "Can't reach the server: " + e.message; } }
}
setInterval(() => { if (state.updated) $("#upd").textContent = "Live · updated " + Math.max(0, Math.round((Date.now() - state.updated) / 1000)) + "s ago"; }, 1000);
setInterval(() => { if (!document.hidden) loadStats(); }, 10000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) loadStats(); });

function drawChart(days) {
  const svg = $("#svg"), W = svg.clientWidth || 600, H = 220, pl = 30, pr = 6, pt = 14, pb = 26;
  const max = Math.max(4, ...days.map(d => d.n)), step = Math.ceil(max / 4), top = step * 4;
  const bw = (W - pl - pr) / days.length, gap = 2, y = v => pt + (H - pt - pb) * (1 - v / top);
  let g = "";
  for (let v = 0; v <= top; v += step) g += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="#E4DED2" stroke-width="1"/><text x="' + (pl - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end" font-family="IBM Plex Mono,monospace" font-size="11" fill="#5A554C">' + v + '</text>';
  days.forEach((d, i) => {
    const x = pl + i * bw + gap / 2, w = Math.max(1, bw - gap), h = y(0) - y(d.n), r = Math.min(4, w / 2, h);
    if (d.n) g += '<path d="M' + x + ',' + y(0) + 'V' + (y(d.n) + r) + 'Q' + x + ',' + y(d.n) + ' ' + (x + r) + ',' + y(d.n) + 'H' + (x + w - r) + 'Q' + (x + w) + ',' + y(d.n) + ' ' + (x + w) + ',' + (y(d.n) + r) + 'V' + y(0) + 'Z" fill="#C8402A"/>';
    g += '<rect class="hit" data-i="' + i + '" x="' + (pl + i * bw) + '" y="' + pt + '" width="' + bw + '" height="' + (H - pt - pb) + '" fill="transparent"/>';
    if ((i % 7 === 0 && i < days.length - 4) || i === days.length - 1) g += '<text x="' + (pl + i * bw + bw / 2) + '" y="' + (H - 8) + '" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="11" fill="#5A554C">' + new Date(d.d + "T00:00:00Z").toLocaleDateString(undefined, { day: "numeric", month: "short", timeZone: "UTC" }) + '</text>';
  });
  g += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(0) + '" y2="' + y(0) + '" stroke="#1B1A17" stroke-width="1.5"/>';
  svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.innerHTML = g;
  const tip = $("#tip");
  svg.querySelectorAll(".hit").forEach(el => {
    const show = () => { const d = days[+el.dataset.i]; tip.textContent = new Date(d.d + "T00:00:00Z").toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }) + ": " + d.n + " founder" + (d.n === 1 ? "" : "s"); tip.style.left = (+el.getAttribute("x") + bw / 2) / W * 100 + "%"; tip.style.top = y(d.n) + "px"; tip.hidden = false; };
    el.addEventListener("mouseenter", show); el.addEventListener("touchstart", show, { passive: true }); el.addEventListener("mouseleave", () => tip.hidden = true);
  });
  $("#chartTable").innerHTML = "<tr><th>Day</th><th>New founders</th></tr>" + days.slice().reverse().map(d => "<tr><td>" + d.d + "</td><td>" + d.n + "</td></tr>").join("");
}
function drawFeed(items) {
  const label = { founder: "Paid", refund: "Refund", waitlist: "Waitlist", checkout: "Started" };
  const text = a => a.type === "founder" ? esc(seat(a.seat)) + " " + esc(a.name || "") + (a.test ? ' <span class="st test">test</span>' : "")
    : a.type === "refund" ? esc(seat(a.seat)) + " " + esc(a.name || "") + " refunded"
    : a.type === "waitlist" ? esc(a.name) + (a.country ? ' <span class="muted">· ' + esc(a.country) + "</span>" : "")
    : esc(a.name) + ' <span class="muted">opened checkout</span>';
  $("#feed").innerHTML = items.length ? items.map(a => '<li><span class="ic ' + a.type + '">' + label[a.type] + "</span><span>" + text(a) + '</span><span class="t">' + ago(a.at) + "</span></li>").join("") : '<li class="muted">Nothing yet.</li>';
}

/* ---- verify ---- */
$("#vf").addEventListener("submit", async (e) => {
  e.preventDefault(); const out = $("#vres"); out.innerHTML = "Checking…";
  try {
    const d = await api("/api/admin/verify?id=" + encodeURIComponent($("#vid").value));
    if (d.state === "invalid") return out.innerHTML = '<div class="vres"><span class="tag bad">Not a Founder ID</span> Type an ID like TH-0001-K7QM-3XRP, or a seat number.</div>';
    if (d.state === "notfound") return out.innerHTML = '<div class="vres"><span class="tag bad">Not found</span> No founder has <b>' + esc(d.id) + "</b>. This badge or certificate is not real.</div>";
    const f = d.f;
    out.innerHTML = '<div class="vres">' + (d.state === "valid" ? '<span class="tag ok">✓ Real and active</span>' : '<span class="tag bad">✗ Refunded</span>') + (f.test ? ' <span class="st test">test</span>' : "") +
      "<p style=\\"margin:8px 0 4px\\"><b>" + esc(seat(f.seat)) + " · " + esc(f.name) + "</b><br>" + esc(f.founder_id) + '<br><span class="small">' + esc(f.email) + " · " + esc(f.phone || "no phone") + "<br>Paid " + esc(when(f.paid_at)) + (f.refunded_at ? " · refunded " + esc(when(f.refunded_at)) : "") + "</span></p>" +
      (f.status === "paid" ? '<div class="row"><a class="btn sm" target="_blank" rel="noopener" href="/certificate?c=' + esc(f.cert_token) + '">Certificate</a><a class="btn ghost sm" href="/badge.svg?c=' + esc(f.cert_token) + '" download="founding-human-' + String(f.seat).padStart(4, "0") + '.svg">Badge</a></div>' : "") + "</div>";
  } catch (err) { out.innerHTML = '<div class="vres">' + esc(err.message) + "</div>"; }
});

/* ---- lists ---- */
const cols = {
  founders: (r) => '<tr><td class="m" data-l="Seat"><b>' + esc(seat(r.seat)) + '</b></td><td data-l="Name"><b>' + esc(r.name) + '</b><br><span class="small muted">' + esc(r.founder_id) + '</span></td>' +
    '<td data-l="Contact">' + esc(r.email) + '<br><span class="small muted">' + esc(r.phone || "") + (r.payer_email && r.payer_email !== r.email ? " · PayPal: " + esc(r.payer_email) : "") + "</span></td>" +
    '<td class="m" data-l="Paid">' + esc(when(r.paid_at)) + "<br>" + esc(r.total) + "</td>" +
    '<td data-l="Status"><span class="st ' + esc(r.status) + '">' + esc(r.status) + "</span>" + (r.test ? ' <span class="st test">test</span>' : "") + '<br><span class="small muted">' + (r.email_sent_at ? "emailed" : "not emailed") + "</span></td>" +
    '<td><div class="acts">' + (r.status === "paid" ? '<a class="btn sm" target="_blank" rel="noopener" href="/certificate?c=' + esc(r.cert_token) + '">Certificate</a><a class="btn ghost sm" href="/badge.svg?c=' + esc(r.cert_token) + '" download="founding-human-' + String(r.seat).padStart(4, "0") + '.svg">Badge</a>' : "") +
    '<a class="btn ghost sm" target="_blank" rel="noopener" href="/verify?id=' + esc(r.founder_id) + '">Verify</a>' + (r.status === "paid" ? '<button class="btn ghost sm" type="button" data-resend="' + r.seat + '">Resend email</button>' : "") + "</div></td></tr>",
  waitlist: (r) => '<tr><td class="m" data-l="#">' + r.id + '</td><td data-l="Name"><b>' + esc(r.name || "–") + '</b></td><td data-l="Email">' + esc(r.email) + '</td><td data-l="Country">' + esc(r.country || "–") + '</td><td class="m" data-l="Joined">' + esc(when(r.created_at)) + "</td></tr>",
  checkouts: (r) => '<tr><td data-l="Name"><b>' + esc(r.name) + '</b></td><td data-l="Email"><a href="mailto:' + esc(r.email) + '">' + esc(r.email) + '</a></td><td data-l="Phone">' + esc(r.phone) + '</td><td class="m" data-l="Started">' + esc(when(r.created_at)) + "</td></tr>",
};
const heads = { founders: ["Seat", "Founder", "Contact", "Paid", "Status", ""], waitlist: ["#", "Name", "Email", "Country", "Joined"], checkouts: ["Name", "Email", "Phone", "Started"] };
async function loadList() {
  const t = state.tab, qs = new URLSearchParams({ q: $("#q").value, page: state.page, test: withTest(), status: $("#status").value });
  try {
    const d = await api("/api/admin/" + t + "?" + qs);
    $("#count").textContent = fmt(d.total) + (t === "founders" ? " founders" : t === "waitlist" ? " on the waitlist" : " unfinished");
    $("#list").innerHTML = d.rows.length ? '<table class="list"><thead><tr>' + heads[t].map(h => "<th>" + h + "</th>").join("") + "</tr></thead><tbody>" + d.rows.map(cols[t]).join("") + "</tbody></table>" : '<div class="empty panel">Nothing here yet.</div>';
    $("#pg").textContent = "Page " + d.page + " of " + d.pages; $("#prev").disabled = d.page <= 1; $("#next").disabled = d.page >= d.pages;
  } catch (e) { $("#list").innerHTML = '<div class="empty panel">' + esc(e.message) + "</div>"; }
}
$("#list").addEventListener("click", async (e) => {
  const b = e.target.closest("[data-resend]"); if (!b) return;
  b.disabled = true; b.textContent = "Sending…";
  try { const d = await api("/api/admin/resend", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ seat: +b.dataset.resend }) }); b.textContent = "Sent ✓"; toast("Certificate email sent to " + d.to); }
  catch (err) { b.textContent = "Resend email"; b.disabled = false; toast(err.message); }
});
document.querySelectorAll(".tabs button").forEach(b => b.addEventListener("click", () => {
  document.querySelectorAll(".tabs button").forEach(x => x.setAttribute("aria-selected", x === b)); state.tab = b.dataset.tab; state.page = 1;
  $("#status").hidden = state.tab !== "founders"; $("#q").value = ""; loadList();
}));
let qt; $("#q").addEventListener("input", () => { clearTimeout(qt); qt = setTimeout(() => { state.page = 1; loadList(); }, 250); });
$("#status").addEventListener("change", () => { state.page = 1; loadList(); });
$("#prev").addEventListener("click", () => { state.page--; loadList(); }); $("#next").addEventListener("click", () => { state.page++; loadList(); });
$("#withTest").addEventListener("change", () => { localStorage.setItem("th-admin-test", withTest()); loadStats(); loadList(); });
$("#logout").addEventListener("click", async () => { await fetch("/api/admin/logout", { method: "POST" }); location.reload(); });
addEventListener("resize", () => { clearTimeout(drawChart.t); drawChart.t = setTimeout(loadStats, 200); });
$("#withTest").checked = localStorage.getItem("th-admin-test") === "1";
loadStats(); loadList();
</script>`;
