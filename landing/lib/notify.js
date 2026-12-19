// Emails you about each new waitlist sign-up, using Resend (resend.com, free plan).
// Vercel environment variables:
//   RESEND_API_KEY         your Resend API key (starts with "re_")
//   WAITLIST_NOTIFY_EMAIL  where sign-ups are sent (the email you signed up to Resend with)
//   WAITLIST_FROM_EMAIL    optional sender, e.g. "The Humans <hello@jointhehumans.com>" once your domain
//                          is verified in Resend. Default: Resend's test sender (onboarding@resend.dev),
//                          which can only send to your own Resend account email.

export function notifyConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.WAITLIST_NOTIFY_EMAIL);
}

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export async function notifySignup({ name, email, country, referrer, count }) {
  const who = name || email;
  const rows = [["Name", name || "-"], ["Email", email], ["Country", country || "-"], ["Came from", referrer || "-"], ["Joined", new Date().toUTCString()]];
  if (count) rows.push(["Total on waitlist", String(count)]);
  const html = `<div style="font-family:Georgia,serif;font-size:16px;color:#1B1A17">
<p style="font-size:20px;margin:0 0 12px"><b>New waitlist sign-up</b></p>
<table cellpadding="6" style="border-collapse:collapse">${rows.map(([k, v]) => `<tr><td style="color:#5A554C">${esc(k)}</td><td><b>${esc(v)}</b></td></tr>`).join("")}</table>
<p style="color:#5A554C;font-size:14px;margin-top:16px">Hit reply to write to them directly.</p></div>`;
  const text = rows.map(([k, v]) => `${k}: ${v}`).join("\n") + "\n\nHit reply to write to them directly.";

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.WAITLIST_FROM_EMAIL || "The Humans Waitlist <onboarding@resend.dev>",
      to: [process.env.WAITLIST_NOTIFY_EMAIL],
      reply_to: email,
      subject: `New waitlist sign-up: ${who}${country ? ` (${country})` : ""}`,
      html,
      text,
    }),
  });
  if (!res.ok) throw new Error(`Resend error ${res.status}: ${await res.text()}`);
}
