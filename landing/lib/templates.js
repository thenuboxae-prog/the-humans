// Emails, the Founding Human certificate page and the badge image.
export const SITE = () => (process.env.SITE_URL || "https://jointhehumans.com").replace(/\/+$/, "");
export const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const seatNo = (n) => String(n).padStart(4, "0");
const firstName = (name) => (String(name || "").trim().split(/\s+/)[0] || "human");
const niceDate = (d) => new Date(String(d).replace(" ", "T") + (String(d).includes("Z") ? "" : "Z")).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/* ---------------- badge (SVG) ---------------- */
export function badgeSvg(seat) {
  const n = seatNo(seat);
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
  </g>
</svg>`;
}

/* ---------------- certificate page ---------------- */
export function certificatePage(f) {
  const n = seatNo(f.seat), name = f.name?.trim() || "A Founding Human", url = `${SITE()}/certificate?c=${f.cert_token}`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Founding Human No. ${n} · The Humans</title><meta name="robots" content="noindex">
<meta property="og:title" content="${esc(name)} is Founding Human No. ${n} of The Humans">
<meta property="og:description" content="One of the first people to help build The Humans, a community of verified real people.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo+Black&family=Caveat:wght@700&family=IBM+Plex+Mono:wght@400;600&family=Newsreader:ital,opsz,wght@0,6..72,400;1,6..72,400&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box}body{margin:0;background:#E9E4D8;color:#1B1A17;font-family:'Newsreader',Georgia,serif;padding:32px 16px 48px}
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
.meta{text-align:right;font:clamp(10px,1.2vw,13px) 'IBM Plex Mono',monospace;color:#5A554C;line-height:1.6}
.stamp{width:19%;min-width:90px;flex:none;margin-bottom:-2%}
.stamp svg{width:100%;height:auto;display:block}
@media (max-width:640px){.cert{aspect-ratio:auto;padding:16px}.inner{padding:22px 14px}.body{max-width:100%}.stamp{width:120px;margin:0;order:-1}.foot{flex-direction:column;align-items:center;gap:14px;margin-top:22px}.sig,.meta{text-align:center}}
@media print{@page{size:A4 landscape;margin:0}body{background:#fff;padding:0}.tools{display:none}.cert{box-shadow:none;max-width:none;width:297mm;height:210mm;border:0}}
</style></head><body>
<div class="tools"><button onclick="print()">Print / Save as PDF</button><a class="ghost" href="/badge.svg?c=${f.cert_token}" download="founding-human-${n}.svg">Download badge (SVG)</a><button class="ghost" id="png">Download badge (PNG)</button></div>
<main class="cert">
  <div class="inner">
    <div class="logo">the humans<i>.</i></div>
    <div class="kicker">Certificate of Founding Membership</div>
    <div class="title">Founding Human</div>
    <div class="this">This certifies that</div>
    <div class="name">${esc(name)}</div>
    <p class="body">is <b>Founding Human No.&nbsp;${n}</b>, one of the first people to believe in and help build The Humans: a community of verified real people. No bots, no AI posts, no ads. Just humans.</p>
    <div class="foot">
      <div class="sig"><span class="hand">The founder</span>Founder, The Humans</div>
      <div class="stamp" aria-hidden="true">${badgeSvg(f.seat).replace(/width="1200" height="1200"/, "").replace(/<rect[^>]*\/>/, "")}</div>
      <div class="meta">Seat No. ${n}<br>Joined ${esc(niceDate(f.paid_at))}<br>${esc(SITE().replace(/^https?:\/\//, ""))}</div>
    </div>
  </div>
</main>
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
<div style="font-family:'Courier New',monospace;font-weight:700;font-size:18px;color:#1B1A17;margin-top:6px">No. ${n}</div></td></tr></table>`;
  const html = shell(`<tr><td style="padding:30px 28px 10px">
<p style="margin:0 0 6px;font-family:'Courier New',monospace;font-size:12px;letter-spacing:2px;color:#C8402A">WELCOME, FOUNDING HUMAN</p>
<h1 style="margin:0 0 20px;font-family:'Arial Black',Arial,sans-serif;font-size:30px;line-height:1.1;color:#1B1A17">You're Founding Human No.&nbsp;${n}.</h1>
${badge}
${p(`Hi ${esc(firstName(f.name))},`)}
${p("Thank you. Truly. You just became one of the first people to help build The Humans, a place where real people talk, help and back each other. This seat number is yours for life.")}
${p("<b>Your certificate is ready.</b> Open it to print it, save it as a PDF, or download your badge to share:")}
${button(cert, "View my Founding Human certificate →")}
${p("<b>What happens next</b><br>· Your year of membership starts when the platform opens to you, not today.<br>· Founders get in first, vote on what we build, and help shape the rules.<br>· We'll email you with every big step. No spam.")}
${p("Changed your mind? Reply within 30 days of launch for a full refund. No forms, no arguments.")}
${p("Just reply to this email if you ever want to talk. A real person reads every message.")}
<p style="margin:18px 0 22px;font-family:Georgia,serif;font-size:20px;color:#C8402A;font-style:italic">See you inside,<br>The founder</p>
</td></tr>`);
  const text = `You're Founding Human No. ${n}.\n\nHi ${firstName(f.name)},\n\nThank you. You just became one of the first people to help build The Humans. This seat number is yours for life.\n\nYour certificate: ${cert}\n\nWhat happens next:\n- Your year of membership starts when the platform opens to you, not today.\n- Founders get in first, vote on what we build, and help shape the rules.\n- We'll email you with every big step.\n\nChanged your mind? Reply within 30 days of launch for a full refund.\n\nSee you inside,\nThe founder\n${SITE()}`;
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
  const rows = [["Seat", `No. ${seatNo(f.seat)}`], ["Name", f.name || "-"], ["Email", f.email], ["Paid", `${f.total} ${f.currency}`], ["Order", f.order_number], ["Certificate", `${SITE()}/certificate?c=${f.cert_token}`]];
  return { subject: `New Founding Human: No. ${seatNo(f.seat)} ${f.name || f.email}`,
    html: `<p style="font-family:Georgia,serif;font-size:20px"><b>New Founding Human</b></p>${alertTable(rows)}`, text: rows.map(([k, v]) => `${k}: ${v}`).join("\n") };
}
