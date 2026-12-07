import { randomUUID } from "node:crypto";
import { hasAdminSession } from "@/lib/admin-session";
import { getContactMessagesCollection, getSettingsCollection } from "@/lib/mongodb";
import { DEFAULT_SETTINGS } from "@/lib/defaults";
import type { ContactMessage } from "@/lib/types";

export const runtime = "nodejs";

interface ContactRequest {
  name: string;
  phone: string;
  email: string;
  description: string;
}

function isContactRequest(value: unknown): value is ContactRequest {
  if (typeof value !== "object" || value === null) return false;
  const data = value as Record<string, unknown>;
  return (
    typeof data["name"] === "string" &&
    typeof data["phone"] === "string" &&
    typeof data["email"] === "string" &&
    typeof data["description"] === "string"
  );
}

export async function GET() {
  if (!(await hasAdminSession())) {
    return Response.json({ error: "Admin sign-in is required." }, { status: 401 });
  }

  try {
    const collection = await getContactMessagesCollection();
    const messages = await collection.find().sort({ createdAt: -1 }).limit(200).toArray();
    return Response.json({ messages });
  } catch (error) {
    console.error("GET /api/contact error:", error instanceof Error ? error.name : error);
    return Response.json({ error: "Could not load contact messages." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Please submit a valid contact form." }, { status: 400 });
  }
  if (!isContactRequest(body)) {
    return Response.json({ error: "Please complete all contact form fields." }, { status: 400 });
  }

  const contact: ContactRequest = {
    name: body.name.trim(),
    phone: body.phone.trim(),
    email: body.email.trim(),
    description: body.description.trim(),
  };
  if (
    !contact.name ||
    contact.name.length > 100 ||
    !contact.phone ||
    contact.phone.length > 30 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email) ||
    contact.email.length > 254 ||
    !contact.description ||
    contact.description.length > 3000
  ) {
    return Response.json({ error: "Check the form fields and try again." }, { status: 400 });
  }

  const message: ContactMessage = {
    id: `contact-${randomUUID()}`,
    ...contact,
    createdAt: new Date().toISOString(),
  };

  try {
    const collection = await getContactMessagesCollection();
    await collection.insertOne(message);
  } catch (error) {
    console.error(
      "POST /api/contact storage error:",
      error instanceof Error ? { name: error.name, message: error.message } : typeof error,
    );
    return Response.json(
      { error: "We could not save your message. Please try again later." },
      { status: 503 },
    );
  }

  const emailSent = await sendContactNotification(contact);
  return Response.json({ success: true, emailSent }, { status: 201 });
}

async function sendContactNotification(contact: ContactRequest): Promise<boolean> {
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
      "Could not load contact email setting:",
      error instanceof Error ? error.name : error,
    );
    return false;
  }
  if (!recipient) return false;

  const emailResponse = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [recipient],
      reply_to: contact.email,
      subject: `Contact request from ${contact.name}`,
      text: [
        `Name: ${contact.name}`,
        `Contact number: ${contact.phone}`,
        `Email: ${contact.email}`,
        "",
        "Message:",
        contact.description,
      ].join("\n"),
    }),
  }).catch((error: unknown) => {
    console.error(
      "Contact form email request failed:",
      error instanceof Error ? error.name : error,
    );
    return null;
  });

  if (!emailResponse?.ok) {
    console.error("Contact form email provider returned an error.");
    return false;
  }
  return true;
}
