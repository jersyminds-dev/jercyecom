import nodemailer, { type Transporter } from "nodemailer";

export interface MailPayload {
  to: string;
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
}

let cachedTransporter: Transporter | null = null;

export function isSmtpConfigured(): boolean {
  return Boolean(
    process.env["SMTP_HOST"] &&
      process.env["SMTP_USER"] &&
      process.env["SMTP_PASS"],
  );
}

function getTransporter(): Transporter | null {
  if (!isSmtpConfigured()) return null;
  if (!cachedTransporter) {
    const port = Number(process.env["SMTP_PORT"] ?? "587") || 587;
    const secure = process.env["SMTP_SECURE"] === "true" || port === 465;
    cachedTransporter = nodemailer.createTransport({
      host: process.env["SMTP_HOST"],
      port,
      secure,
      auth: {
        user: process.env["SMTP_USER"],
        pass: process.env["SMTP_PASS"],
      },
    });
  }
  return cachedTransporter;
}

export async function sendSmtpMail(payload: MailPayload): Promise<boolean> {
  const transporter = getTransporter();
  if (!transporter) return false;

  const from = process.env["SMTP_FROM"] || process.env["SMTP_USER"];
  if (!from) return false;

  try {
    await transporter.sendMail({
      from,
      to: payload.to,
      subject: payload.subject,
      text: payload.text,
      ...(payload.html ? { html: payload.html } : {}),
      ...(payload.replyTo ? { replyTo: payload.replyTo } : {}),
    });
    return true;
  } catch (error) {
    console.error(
      "SMTP email delivery failed:",
      error instanceof Error ? error.message : error,
    );
    return false;
  }
}

