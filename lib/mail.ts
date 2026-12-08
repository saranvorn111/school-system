import "server-only";
import nodemailer from "nodemailer";

type Mail = { to: string; subject: string; text: string; html?: string };

/**
 * Sends an email through the SMTP server in the SMTP_* settings.
 *
 * Without SMTP_HOST (normal for local development) nothing is sent: the message
 * is printed in the `bun dev` terminal instead, so you can still click the link.
 */
const transport = process.env.SMTP_HOST
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT ?? 587),
      secure: process.env.SMTP_SECURE === "true",
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined,
    })
  : null;

export async function sendMail(mail: Mail) {
  if (!transport) {
    if (process.env.NODE_ENV === "production") throw new Error("SMTP_HOST is not set, so email can't be sent.");
    console.info(`\n[mail] (not sent, SMTP_HOST is not set)\nTo: ${mail.to}\nSubject: ${mail.subject}\n\n${mail.text}\n`);
    return;
  }
  await transport.sendMail({ from: process.env.MAIL_FROM ?? "School Portal <no-reply@school.local>", ...mail });
}

/** Absolute address of the app, for links in emails. */
export const appUrl = () => (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
