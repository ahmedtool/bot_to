import nodemailer from "nodemailer";

/**
 * Outgoing mail (server only).
 * - With SMTP_HOST set (e.g. smtp-relay.brevo.com): that server, port SMTP_PORT (587), STARTTLS.
 * - Otherwise: Gmail with an App Password (the original setup).
 * SMTP_USER/SMTP_PASS are the login; the visible sender is SMTP_FROM (falls back to SMTP_USER).
 */
export function mailer(): { transporter: nodemailer.Transporter; from: string } | null {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!user || !pass) return null;
  const host = process.env.SMTP_HOST;
  const transporter = host
    ? nodemailer.createTransport({ host, port: Number(process.env.SMTP_PORT) || 587, secure: Number(process.env.SMTP_PORT) === 465, auth: { user, pass } })
    : nodemailer.createTransport({ service: "gmail", auth: { user, pass } });
  return { transporter, from: process.env.SMTP_FROM || user };
}
