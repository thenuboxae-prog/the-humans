// Emails, the Founding Human certificate page and the badge image.
export const SITE = () => (process.env.SITE_URL || "https://jointhehumans.com").replace(/\/+$/, "");
export const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const seatNo = (n) => String(n).padStart(4, "0");
export const verifyUrl = (id) => `${SITE()}/verify?id=${encodeURIComponent(id)}`;
const host = () => SITE().replace(/^https?:\/\//, "");
const firstName = (name) => (String(name || "").trim().split(/\s+/)[0] || "human");
const niceDate = (d) => new Date(String(d).replace(" ", "T") + (String(d).includes("Z") ? "" : "Z")).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

// "Priya Sharma" -> "Priya S." (the public verify page never shows full names or emails)
const publicName = (name) => { const w = String(name || "").trim().split(/\s+/).filter(Boolean); return w.length ? w[0] + (w.length > 1 ? ` ${w[w.length - 1][0].toUpperCase()}.` : "") : "A Founding Human"; };

/* ---------------- badge (SVG) ---------------- */
export function badgeSvg(f) {
  const n = seatNo(f.seat), id = f.founder_id || "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200" viewBox="0 0 600 600">
  <rect width="600" height="600" fill="#F2EEE5"/>
  <g transform="rotate(-8 300 300)">
    <circle cx="300" cy="300" r="250" fill="#FBF9F4" stroke="#C8402A" stroke-width="12"/>
    <circle cx="300" cy="300" r="222" fill="none" stroke="#C8402A" stroke-width="3" stroke-dasharray="10 8"/>
    <defs><path id="ring" d="M300,300 m-190,0 a190,190 0 1,1 380,0 a190,190 0 1,1 -380,0"/></defs>
    <text font-family="'IBM Plex Mono','Courier New',monospace" font-size="24" font-weight="700" letter-spacing="6" fill="#C8402A">
      <textPath href="#ring" startOffset="0">THE HUMANS · VERIFIED REAL PERSON · THE HUMANS · VERIFIED REAL PERSON ·</textPath>
    </text>
    <text x="300" y="232" text-anchor="middle" font-family="'IBM Plex Mono','Courier New',monospace" font-size="22" font-weight="700" letter-spacing="5" fill="#C8402A">★ 2027 ★</text>
    <text x="300" y="300" text-anchor="middle" font-family="'Archivo Black','Arial Black',Impact,sans-serif" font-weight="900" font-size="62" fill="#C8402A">FOUNDING</text>
    <text x="300" y="362" text-anchor="middle" font-family="'Archivo Black','Arial Black',Impact,sans-serif" font-weight="900" font-size="62" fill="#C8402A">HUMAN</text>
    <text x="300" y="416" text-anchor="middle" font-family="'IBM Plex Mono','Courier New',monospace" font-size="34" font-weight="700" fill="#1B1A17">No. ${n}</text>
    ${id ? `<text x="300" y="450" text-anchor="middle" font-family="'IBM Plex Mono','Courier New',monospace" font-size="17" font-weight="700" letter-spacing="1" fill="#1B1A17">${esc(id)}</text>` : ""}
  </g>
  ${id ? `<text class="verify" x="300" y="588" text-anchor="middle" font-family="'IBM Plex Mono','Courier New',monospace" font-size="13" fill="#5A554C">Check it's real: ${esc(host())}/verify</text>` : ""}
</svg>`;
}

/* ---------------- certificate page ---------------- */
const CERT_FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo+Black&family=Caveat:wght@700&family=IBM+Plex+Mono:wght@400;600&family=Newsreader:ital,opsz,wght@0,6..72,400;1,6..72,400&display=swap" rel="stylesheet">`;
const CERT_CSS = `*{box-sizing:border-box}body{margin:0;background:#E9E4D8;color:#1B1A17;font-family:'Newsreader',Georgia,serif;padding:32px 16px 48px}
.tools{max-width:1000px;margin:0 auto 20px;display:flex;flex-wrap:wrap;gap:10px;justify-content:center}
.tools button,.tools a{font:600 15px 'IBM Plex Mono',monospace;background:#1B1A17;color:#F2EEE5;border:2px solid #1B1A17;padding:12px 18px;min-height:46px;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}
.tools .ghost{background:transparent;color:#1B1A17}
.cert{max-width:1000px;margin:0 auto;aspect-ratio:1.414/1;background:#FBF9F4;border:2px solid #1B1A17;box-shadow:10px 10px 0 #1B1A17;padding:4.5%;position:relative;display:flex;flex-direction:column}
.inner{flex:1;border:2px dashed #C8402A;padding:4% 5%;display:flex;flex-direction:column;align-items:center;text-align:center;position:relative}
.logo{font-family:'Archivo Black',sans-serif;font-size:clamp(18px,2.6vw,28px);letter-spacing:-.5px}.logo i{font-style:normal;color:#C8402A}
.kicker{font:600 clamp(10px,1.3vw,14px) 'IBM Plex Mono',monospace;letter-spacing:3px;text-transform:uppercase;margin-top:3%}
.title{font-family:'Archivo Black',sans-serif;font-size:clamp(26px,5vw,58px);letter-spacing:-1.5px;line-height:1;margin-top:1.5%}
.this{font-style:italic;font-size:clamp(14px,2vw,22px);color:#5A554C;margin-top:3%}
.name{font-family:'Caveat',cursive;font-weight:700;font-size:clamp(40px,8vw,96px);line-height:1;color:#1B1A17;margin-top:1%;border-bottom:2px solid #1B1A17;padding:0 4% 1%}
.body{font-size:clamp(13px,1.8vw,20px);line-height:1.5;max-width:70%;margin-top:3%;color:#3A372F}
.body b{font-family:'Archivo Black',sans-serif;font-weight:400;color:#C8402A}
.foot{margin-top:auto;width:100%;display:flex;justify-content:space-between;align-items:flex-end;gap:4%}
.sig,.meta{flex:1}.sig{text-align:left;font:clamp(10px,1.2vw,13px) 'IBM Plex Mono',monospace;color:#5A554C}
.sig .hand{font-family:'Caveat',cursive;font-weight:700;font-size:clamp(24px,3.6vw,42px);color:#C8402A;display:block;border-bottom:1.5px solid #1B1A17;padding-right:30px;margin-bottom:4px}
.meta{text-align:right;font:clamp(10px,1.2vw,13px) 'IBM Plex Mono',monospace;color:#5A554C;line-height:1.6;display:flex;justify-content:flex-end;align-items:flex-end;gap:10px}
.meta b{color:#1B1A17;font-weight:600}.meta .nw{white-space:nowrap}.qr{width:clamp(56px,8vw,84px);flex:none}.qr svg{width:100%;height:auto;display:block}
.stamp{width:19%;min-width:90px;flex:none;margin-bottom:-2%}
.stamp svg{width:100%;height:auto;display:block}
@media (max-width:640px){.cert{aspect-ratio:auto;padding:16px}.inner{padding:22px 14px}.body{max-width:100%}.stamp{width:120px;margin:0;order:-1}.foot{flex-direction:column;align-items:center;gap:14px;margin-top:22px}.sig,.meta{text-align:center}.meta{flex-direction:column-reverse;align-items:center}}
@media print{@page{size:A4 landscape;margin:0}body{background:#fff;padding:0}.tools{display:none}.cert{box-shadow:none;max-width:none;width:297mm;height:210mm;border:0}}
`;
function certMain(f, qrSvg = "") {
  const n = seatNo(f.seat), name = f.name?.trim() || "A Founding Human", id = esc(f.founder_id || "");
  return `<main class="cert">
  <div class="inner">
    <div class="logo">the humans<i>.</i></div>
    <div class="kicker">Certificate of Founding Membership</div>
    <div class="title">Founding Human</div>
    <div class="this">This certifies that</div>
    <div class="name">${esc(name)}</div>
    <p class="body">is <b>Founding Human No.&nbsp;${n}</b>, one of the first people to believe in and help build The Humans: a community of verified real people. No bots, no AI posts, no ads. Just humans.</p>
    <div class="foot">
      <div class="sig"><span class="hand">The founder</span>Founder, The Humans</div>
      <div class="stamp" aria-hidden="true">${badgeSvg(f).replace(/width="1200" height="1200"/, "").replace(/<rect[^>]*\/>/, "").replace(/<text class="verify"[^>]*>[^<]*<\/text>/, "")}</div>
      <div class="meta"><div><span class="nw">Seat No. ${n}</span><br><span class="nw">Founder ID</span><br><b class="nw">${id}</b><br><span class="nw">Joined ${esc(niceDate(f.paid_at))}</span><br><span class="nw">${esc(host())}/verify</span></div>${qrSvg ? `<div class="qr" title="Scan to verify">${qrSvg}</div>` : ""}</div>
    </div>
  </div>
</main>`;
}

// Many certificates in one page, one per A4 sheet: print it once to get them all as a single PDF (admin only).
export function certificatesPrintPage(list) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${list.length} Founding Human certificates · The Humans</title><meta name="robots" content="noindex">${CERT_FONTS}
<style>${CERT_CSS}
.cert{margin-bottom:40px}@media print{.cert{margin:0;break-after:page}.cert:last-of-type{break-after:auto}}</style></head><body>
<div class="tools"><button onclick="print()">Print all / Save as one PDF (${list.length})</button></div>
${list.map(({ f, qr }) => certMain(f, qr)).join("\n")}
</body></html>`;
}

export function certificatePage(f, qrSvg = "") {
  const n = seatNo(f.seat), name = f.name?.trim() || "A Founding Human", id = esc(f.founder_id || "");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Founding Human No. ${n} · The Humans</title><meta name="robots" content="noindex">
<meta property="og:title" content="${esc(name)} is Founding Human No. ${n} of The Humans">
<meta property="og:description" content="One of the first people to help build The Humans, a community of verified real people.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo+Black&family=Caveat:wght@700&family=IBM+Plex+Mono:wght@400;600&family=Newsreader:ital,opsz,wght@0,6..72,400;1,6..72,400&display=swap" rel="stylesheet">
<style>
${CERT_CSS}
</style></head><body>
<div class="tools"><button onclick="print()">Print / Save as PDF</button><a class="ghost" href="/badge.svg?c=${f.cert_token}" download="founding-human-${n}.svg">Download badge (SVG)</a><button class="ghost" id="png">Download badge (PNG)</button></div>
${certMain(f, qrSvg)}
<script>
document.getElementById("png").onclick = async () => {
  const svg = await (await fetch("/badge.svg?c=${f.cert_token}")).text();
  const img = new Image();
  img.onload = () => { const c = document.createElement("canvas"); c.width = c.height = 1200; c.getContext("2d").drawImage(img, 0, 0, 1200, 1200);
    c.toBlob(b => { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "founding-human-${n}.png"; a.click(); }); };
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
};
</script>
</body></html>`;
}

export const notFoundPage = (msg) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>The Humans</title></head>
<body style="font-family:Georgia,serif;background:#F2EEE5;color:#1B1A17;display:grid;place-items:center;min-height:100vh;margin:0;padding:20px;text-align:center">
<div><p style="font-size:22px">${esc(msg)}</p><p><a href="/" style="color:#C8402A">Go to The Humans</a></p></div></body></html>`;

/* ---------------- emails ---------------- */
const shell = (inner) => `<!doctype html><html><body style="margin:0;padding:0;background:#F2EEE5">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F2EEE5"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FBF9F4;border:2px solid #1B1A17">
<tr><td style="padding:22px 28px;border-bottom:2px solid #1B1A17;font-family:'Arial Black',Arial,sans-serif;font-size:22px;color:#1B1A17">the humans<span style="color:#C8402A">.</span></td></tr>
${inner}
<tr><td style="padding:18px 28px;border-top:2px solid #1B1A17;font-family:'Courier New',monospace;font-size:12px;color:#5A554C">Made by humans, for humans · <a href="${SITE()}" style="color:#5A554C">${esc(SITE().replace(/^https?:\/\//, ""))}</a></td></tr>
</table></td></tr></table></body></html>`;
const p = (t) => `<p style="margin:0 0 14px;font-family:Georgia,serif;font-size:17px;line-height:1.55;color:#3A372F">${t}</p>`;
const button = (href, label) => `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 18px"><tr><td style="background:#1B1A17"><a href="${href}" style="display:inline-block;padding:15px 22px;font-family:'Courier New',monospace;font-weight:700;font-size:15px;color:#F2EEE5;text-decoration:none">${label}</a></td></tr></table>`;

export function founderEmail(f) {
  const n = seatNo(f.seat), cert = `${SITE()}/certificate?c=${f.cert_token}`;
  const badge = `<table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:6px auto 22px"><tr><td align="center" style="width:190px;height:190px;border:5px solid #C8402A;border-radius:50%;background:#FBF9F4">
<div style="font-family:'Courier New',monospace;font-weight:700;font-size:12px;letter-spacing:3px;color:#C8402A">★ 2027 ★</div>
<div style="font-family:'Arial Black',Arial,sans-serif;font-size:26px;line-height:1.05;color:#C8402A;margin-top:4px">FOUNDING<br>HUMAN</div>
<div style="font-family:'Courier New',monospace;font-weight:700;font-size:18px;color:#1B1A17;margin-top:6px">No. ${n}</div></td></tr></table>
<p style="margin:0 0 22px;text-align:center;font-family:'Courier New',monospace;font-size:14px;color:#5A554C">Your Founder ID<br><b style="font-size:18px;color:#1B1A17;letter-spacing:1px">${esc(f.founder_id)}</b></p>`;
  const html = shell(`<tr><td style="padding:30px 28px 10px">
<p style="margin:0 0 6px;font-family:'Courier New',monospace;font-size:12px;letter-spacing:2px;color:#C8402A">WELCOME, FOUNDING HUMAN</p>
<h1 style="margin:0 0 20px;font-family:'Arial Black',Arial,sans-serif;font-size:30px;line-height:1.1;color:#1B1A17">You're Founding Human No.&nbsp;${n}.</h1>
${badge}
${p(`Hi ${esc(firstName(f.name))},`)}
${p("Thank you. Truly. You just became one of the first people to help build The Humans, a place where real people talk, help and back each other. This seat number is yours for life.")}
${p("<b>Your certificate is ready.</b> Open it to print it, save it as a PDF, or download your badge to share:")}
${button(cert, "View my Founding Human certificate →")}
${p(`<b>Your Founder ID is unique to you.</b> It's printed on your certificate and badge, and anyone can check it's real at <a href="${verifyUrl(f.founder_id)}" style="color:#C8402A">${esc(host())}/verify</a>. A badge without a valid ID isn't a real Founding Human badge.`)}
${p("<b>What happens next</b><br>· Your year of membership starts when the platform opens to you, not today.<br>· Founders get in first, vote on what we build, and help shape the rules.<br>· We'll email you with every big step. No spam.")}
${p("Changed your mind? Reply within 30 days of launch for a full refund. No forms, no arguments.")}
${p("Just reply to this email if you ever want to talk. A real person reads every message.")}
<p style="margin:18px 0 22px;font-family:Georgia,serif;font-size:20px;color:#C8402A;font-style:italic">See you inside,<br>The founder</p>
</td></tr>`);
  const text = `You're Founding Human No. ${n}.\n\nHi ${firstName(f.name)},\n\nThank you. You just became one of the first people to help build The Humans. This seat number is yours for life.\n\nYour Founder ID: ${f.founder_id}\nAnyone can check it's real: ${verifyUrl(f.founder_id)}\n\nYour certificate: ${cert}\n\nWhat happens next:\n- Your year of membership starts when the platform opens to you, not today.\n- Founders get in first, vote on what we build, and help shape the rules.\n- We'll email you with every big step.\n\nChanged your mind? Reply within 30 days of launch for a full refund.\n\nSee you inside,\nThe founder\n${SITE()}`;
  return { subject: `Welcome, Founding Human No. ${n}`, html, text };
}

export function waitlistWelcomeEmail({ name }) {
  const html = shell(`<tr><td style="padding:30px 28px 10px">
<p style="margin:0 0 6px;font-family:'Courier New',monospace;font-size:12px;letter-spacing:2px;color:#C8402A">YOU'RE ON THE LIST</p>
<h1 style="margin:0 0 20px;font-family:'Arial Black',Arial,sans-serif;font-size:28px;line-height:1.1;color:#1B1A17">Welcome, human.</h1>
${p(`Hi ${esc(firstName(name))},`)}
${p("Thanks for joining the waitlist for The Humans: a community of verified real people. No bots, no AI posts, no ads.")}
${p("Founding seats are open now and closing soon. Founders get a numbered seat and badge for life, a vote on what we build, and the best price it will ever be.")}
${button(`${SITE()}/#join`, "Become a Founding Human →")}
${p("Reply any time. A real person reads every message.")}
<p style="margin:18px 0 22px;font-family:Georgia,serif;font-size:20px;color:#C8402A;font-style:italic">The founder</p>
</td></tr>`);
  return { subject: "You're on the list. Welcome, human.", html, text: `Hi ${firstName(name)},\n\nThanks for joining the waitlist for The Humans. Founding seats are open now and closing soon:\n${SITE()}/#join\n\nThe founder` };
}

function alertTable(rows) {
  return `<table cellpadding="6" style="border-collapse:collapse;font-family:Georgia,serif;font-size:16px">${rows.map(([k, v]) => `<tr><td style="color:#5A554C">${esc(k)}</td><td><b>${esc(v)}</b></td></tr>`).join("")}</table>`;
}
export function waitlistAlert({ name, email, country, referrer, count }) {
  const rows = [["Name", name || "-"], ["Email", email], ["Country", country || "-"], ["Came from", referrer || "-"], ["Total on waitlist", String(count || "-")]];
  return { subject: `New waitlist sign-up: ${name || email}${country ? ` (${country})` : ""}`,
    html: `<p style="font-family:Georgia,serif;font-size:20px"><b>New waitlist sign-up</b></p>${alertTable(rows)}<p style="font-family:Georgia,serif;color:#5A554C">Reply to write to them directly.</p>`,
    text: rows.map(([k, v]) => `${k}: ${v}`).join("\n") };
}
export function founderAlert(f) {
  const rows = [["Seat", `No. ${seatNo(f.seat)}`], ["Founder ID", f.founder_id || "-"], ["Name", f.name || "-"], ["Email", f.email], ["Phone", f.phone || "-"],
    ...(f.payer_email && f.payer_email !== f.email ? [["PayPal account", f.payer_email]] : []), ["Paid", `${f.total} ${f.currency}`], ["Order", f.order_number], ["Certificate", `${SITE()}/certificate?c=${f.cert_token}`]];
  return { subject: `New Founding Human: No. ${seatNo(f.seat)} ${f.name || f.email}`,
    html: `<p style="font-family:Georgia,serif;font-size:20px"><b>New Founding Human</b></p>${alertTable(rows)}`, text: rows.map(([k, v]) => `${k}: ${v}`).join("\n") };
}

/* ---------------- public verify page ---------------- */
export function verifyPage({ state, input = "", f }) {
  const n = f ? seatNo(f.seat) : "";
  const results = {
    valid: `<div class="res ok"><div class="tag">✓ Verified</div><h2>${esc(publicName(f?.name))} is Founding Human No.&nbsp;${n}</h2>
      <p>Founder ID <b>${esc(f?.founder_id)}</b> is real and active. Joined ${esc(f ? niceDate(f.paid_at) : "")}.</p>
      <p class="small">Check that the name and seat number on the badge match the ones shown here.</p></div>`,
    refunded: `<div class="res bad"><div class="tag">✗ Not active</div><h2>This Founder ID is no longer valid</h2><p>Seat No.&nbsp;${n} was refunded, so this badge doesn't belong to a current Founding Human.</p></div>`,
    notfound: `<div class="res bad"><div class="tag">✗ Not found</div><h2>No Founding Human has this ID</h2><p>We couldn't find <b>${esc(input)}</b>. Check you typed it correctly. If you did, this badge is not real.</p></div>`,
    invalid: `<div class="res bad"><div class="tag">✗ Not a Founder ID</div><h2>That doesn't look like a Founder ID</h2><p>A Founder ID looks like <b>TH-0001-K7QM-3XRP</b>. It's printed on every Founding Human certificate and badge.</p></div>`,
    slow: `<div class="res bad"><div class="tag">Slow down</div><h2>Too many checks</h2><p>Please wait a few minutes and try again.</p></div>`,
    down: `<div class="res bad"><div class="tag">Try later</div><h2>We can't check right now</h2><p>Please try again in a little while.</p></div>`,
  };
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Verify a Founding Human · The Humans</title>${state === "form" ? "" : '<meta name="robots" content="noindex">'}
<meta name="description" content="Check that a Founding Human badge or certificate from The Humans is real.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo+Black&family=IBM+Plex+Mono:wght@400;600&family=Newsreader:opsz,wght@6..72,400&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box}body{margin:0;background:#F2EEE5;color:#1B1A17;font-family:'Newsreader',Georgia,serif;font-size:18px;line-height:1.5}
.wrap{max-width:640px;margin:0 auto;padding:28px 18px 60px}
.logo{font-family:'Archivo Black',sans-serif;font-size:24px;color:#1B1A17;text-decoration:none}.logo i{font-style:normal;color:#C8402A}
.eyebrow{font:600 13px 'IBM Plex Mono',monospace;letter-spacing:2px;text-transform:uppercase;color:#C8402A;margin:40px 0 8px}
h1{font-family:'Archivo Black',sans-serif;font-weight:400;font-size:clamp(32px,7vw,48px);line-height:1.02;letter-spacing:-1px;margin:0 0 14px}
form{display:flex;gap:10px;flex-wrap:wrap;margin:22px 0 8px}
input{flex:1 1 260px;min-height:52px;font:600 18px 'IBM Plex Mono',monospace;padding:12px 14px;border:2px solid #1B1A17;background:#FBF9F4;color:#1B1A17;text-transform:uppercase;letter-spacing:1px}
input:focus{outline:3px solid #C8402A;outline-offset:2px}
button{min-height:52px;font:600 16px 'IBM Plex Mono',monospace;background:#1B1A17;color:#F2EEE5;border:2px solid #1B1A17;padding:12px 20px;cursor:pointer}
.res{border:2px solid #1B1A17;background:#FBF9F4;padding:22px;margin-top:26px;box-shadow:6px 6px 0 #1B1A17}
.res h2{font-family:'Archivo Black',sans-serif;font-weight:400;font-size:24px;line-height:1.15;margin:10px 0}
.res p{margin:8px 0}.small{font-size:15px;color:#5A554C}
.tag{display:inline-block;font:600 14px 'IBM Plex Mono',monospace;letter-spacing:1px;text-transform:uppercase;padding:6px 10px;border:2px solid currentColor}
.ok .tag{color:#1F6B3A}.bad .tag{color:#C8402A}
.how{margin-top:34px;font-size:16px;color:#3A372F}.how b{font-family:'IBM Plex Mono',monospace}
a{color:#C8402A}
</style></head><body><div class="wrap">
<a class="logo" href="/">the humans<i>.</i></a>
<p class="eyebrow">Badge check</p>
<h1>Is this Founding Human real?</h1>
<p>Every Founding Human gets a unique Founder ID, printed on their certificate and badge. Type it in to check it.</p>
<form method="get" action="/verify"><label for="id" style="position:absolute;left:-9999px">Founder ID</label>
<input id="id" name="id" placeholder="TH-0001-K7QM-3XRP" value="${esc(input)}" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40" required>
<button type="submit">Check →</button></form>
${results[state] || ""}
<div class="how"><p><b>How it works.</b> Founder IDs are created by our system when a seat is paid for, and only exist in our records. Anyone can copy a picture of a badge, but they can't make up an ID that passes this check. Refunded seats stop passing straight away.</p>
<p>Want your own? <a href="/#join">Become a Founding Human →</a></p></div>
</div></body></html>`;
}
