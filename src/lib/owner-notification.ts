import { DEFAULT_SETTINGS } from "./defaults";
import { getSettingsCollection } from "./mongodb";

interface OwnerNotification {
  subject: string;
  text: string;
  replyTo?: string;
}

export async function sendOwnerNotification(notification: OwnerNotification): Promise<boolean> {
  const apiKey = process.env["RESEND_API_KEY"];
  const from = process.env["RESEND_FROM_EMAIL"];
  if (!apiKey || !from) return false;

  let recipient: string;
  try {
    const collection = await getSettingsCollection();
    const savedSettings = await collection.findOne({ _id: "store-settings" });
    recipient = (savedSettings?.contactEmail ?? DEFAULT_SETTINGS.contactEmail).trim();
  } catch (error) {
    console.error(
      "Could not load owner notification recipient:",
      error instanceof Error ? error.name : error,
    );
    return false;
  }
  if (!recipient) return false;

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
