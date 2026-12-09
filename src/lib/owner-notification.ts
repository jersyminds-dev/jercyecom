import { DEFAULT_SETTINGS } from "./defaults";
import { isSmtpConfigured, sendSmtpMail } from "./mailer";
import { getSettingsCollection } from "./mongodb";

interface OwnerNotification {
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
}

export async function sendOwnerNotification(notification: OwnerNotification): Promise<boolean> {
  let recipient = (process.env["SMTP_USER"] ?? "").trim();
  try {
    const collection = await getSettingsCollection();
    const savedSettings = await collection.findOne({ _id: "store-settings" });
    const configured = (savedSettings?.contactEmail ?? DEFAULT_SETTINGS.contactEmail).trim();
    if (configured) recipient = configured;
  } catch (error) {
    console.error(
      "Could not load owner notification recipient:",
      error instanceof Error ? error.name : error,
    );
  }
  if (!recipient) return false;

  if (isSmtpConfigured()) {
    return sendSmtpMail({
      to: recipient,
      subject: notification.subject,
      text: notification.text,
      ...(notification.html ? { html: notification.html } : {}),
      ...(notification.replyTo ? { replyTo: notification.replyTo } : {}),
    });
  }

  const apiKey = process.env["RESEND_API_KEY"];
  const from = process.env["RESEND_FROM_EMAIL"];
  if (!apiKey || !from) return false;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [recipient],
      ...(notification.replyTo ? { reply_to: notification.replyTo } : {}),
      subject: notification.subject,
      text: notification.text,
    }),
  }).catch((error: unknown) => {
    console.error(
      "Owner notification request failed:",
      error instanceof Error ? error.name : error,
    );
    return null;
  });

  if (!response?.ok) {
    console.error("Owner notification provider returned an error.");
    return false;
  }
  return true;
}
