// Sends email through your own mailbox (Hostinger "Emails", e.g. hello@jointhehumans.com).
// Env: SMTP_HOST (smtp.hostinger.com), SMTP_PORT (465), SMTP_USER (hello@jointhehumans.com), SMTP_PASS,
//      MAIL_FROM (optional, default "The Humans <SMTP_USER>"), NOTIFY_EMAIL (where alerts about sign-ups go)
import nodemailer from "nodemailer";

let transport;

export function mailConfigured() {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
}

export async function sendMail({ to, subject, html, text, replyTo }) {
  if (!transport) {
    const port = Number(process.env.SMTP_PORT) || 465;
    transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.hostinger.com",
      port,
      secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  const from = process.env.MAIL_FROM || `The Humans <${process.env.SMTP_USER}>`;
  return transport.sendMail({ from, to, subject, html, text, replyTo });
}
