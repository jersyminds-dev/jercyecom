import { hasAdminSession } from "@/lib/admin-session";
import { sendSmtpMail } from "@/lib/mailer";
import { getCustomOrdersCollection } from "@/lib/mongodb";
import {
  buildCustomOrderStatusEmailHtml,
  buildCustomOrderStatusEmailText,
  getStatusEmailDetails,
} from "@/lib/order-email-template";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/types";

export const runtime = "nodejs";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await hasAdminSession())) {
    return Response.json({ error: "Admin sign-in is required." }, { status: 401 });
  }
  const { id } = await context.params;
  let body: { status?: OrderStatus };
  try {
    body = (await request.json()) as { status?: OrderStatus };
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!body.status || !ORDER_STATUSES.includes(body.status)) {
    return Response.json({ error: "Invalid order status." }, { status: 400 });
  }

  const col = await getCustomOrdersCollection();
  const existing = await col.findOne({ id });
  if (!existing) {
    return Response.json({ error: "Custom order not found." }, { status: 404 });
  }

  await col.updateOne({ id }, { $set: { status: body.status } });

  let customerNotified = false;
  if (existing.status !== body.status && existing.customer?.email) {
    const updatedOrder = { ...existing, status: body.status };
    const statusDetails = getStatusEmailDetails(
      body.status,
      existing.customer.name || "Customer",
      id,
    );
    const origin = new URL(request.url).origin;
    const trackUrl = `${origin}/track-order`;

    try {
      customerNotified = await sendSmtpMail({
        to: existing.customer.email,
        subject: statusDetails.subject,
        html: buildCustomOrderStatusEmailHtml(updatedOrder, {
          heading: statusDetails.heading,
          intro: statusDetails.intro,
          trackUrl,
          badgeBg: statusDetails.badgeBg,
          badgeText: statusDetails.badgeText,
        }),
        text: buildCustomOrderStatusEmailText(updatedOrder, statusDetails.intro, trackUrl),
      });
    } catch (error) {
      console.error("[custom-orders PATCH] Status update email error:", error);
    }
  }

  return Response.json({ id, status: body.status, customerNotified });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await hasAdminSession())) {
    return Response.json({ error: "Admin sign-in is required." }, { status: 401 });
  }
  const { id } = await context.params;
  const col = await getCustomOrdersCollection();
  await col.deleteOne({ id });
  return Response.json({ deleted: true });
}
