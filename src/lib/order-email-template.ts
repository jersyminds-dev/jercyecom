import type { CustomOrder, Order, OrderStatus } from "./types";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatINR(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function getStatusEmailDetails(
  status: OrderStatus,
  customerName: string,
  orderId: string,
): {
  subject: string;
  heading: string;
  intro: string;
  badgeBg: string;
  badgeText: string;
} {
  switch (status) {
    case "Confirmed":
      return {
        subject: `Order Confirmed — ${orderId} | JERCYMINDS`,
        heading: "Your Order Is Confirmed",
        intro: `Hi ${customerName}, great news! Your JERCYMINDS order (${orderId}) has been confirmed by our team and will enter processing shortly.`,
        badgeBg: "#dcfce7",
        badgeText: "#15803d",
      };
    case "Processing":
      return {
        subject: `Order In Processing — ${orderId} | JERCYMINDS`,
        heading: "Your Order Is Being Prepared",
        intro: `Hi ${customerName}, your JERCYMINDS order (${orderId}) is currently being prepared and quality-checked by our team.`,
        badgeBg: "#dbeafe",
        badgeText: "#1d4ed8",
      };
    case "Dispatched":
      return {
        subject: `Order Dispatched — ${orderId} | JERCYMINDS`,
        heading: "Your Order Has Been Dispatched",
        intro: `Hi ${customerName}, your JERCYMINDS order (${orderId}) has been dispatched and is on its way to your delivery address.`,
        badgeBg: "#e0e7ff",
        badgeText: "#4338ca",
      };
    case "Delivered":
      return {
        subject: `Order Delivered — ${orderId} | JERCYMINDS`,
        heading: "Your Order Has Been Delivered",
        intro: `Hi ${customerName}, your JERCYMINDS order (${orderId}) has been marked as delivered. We hope you love your gear!`,
        badgeBg: "#d1fae5",
        badgeText: "#065f46",
      };
    case "Cancelled":
      return {
        subject: `Order Cancelled — ${orderId} | JERCYMINDS`,
        heading: "Your Order Has Been Cancelled",
        intro: `Hi ${customerName}, your JERCYMINDS order (${orderId}) has been cancelled. If you have any questions, simply reply to this email.`,
        badgeBg: "#fee2e2",
        badgeText: "#b91c1c",
      };
    case "Pending Confirmation":
    default:
      return {
        subject: `Order Status Update (${status}) — ${orderId} | JERCYMINDS`,
        heading: `Order Status: ${status}`,
        intro: `Hi ${customerName}, the status of your JERCYMINDS order (${orderId}) has been updated to ${status}.`,
        badgeBg: "#fef3c7",
        badgeText: "#92400e",
      };
  }
}

export function buildOrderEmailHtml(
  order: Order,
  options: {
    heading: string;
    intro: string;
    trackUrl?: string;
    badgeBg?: string;
    badgeText?: string;
  },
): string {
  const { customer } = order;
  const orderDate = new Date(order.createdAt).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const itemRows = order.items
    .map(
      (item) => `
      <tr>
        <td style="padding:12px 10px;border-bottom:1px solid #e2e8f0;">
          <div style="font-weight:600;color:#0f172a;font-size:14px;">${escapeHtml(item.name)}</div>
          <div style="color:#64748b;font-size:12px;margin-top:2px;">
            ${escapeHtml(item.color)} / ${escapeHtml(item.size)}${item.sku ? ` · SKU: ${escapeHtml(item.sku)}` : ""}
          </div>
        </td>
        <td style="padding:12px 10px;border-bottom:1px solid #e2e8f0;text-align:center;color:#0f172a;font-size:14px;">
          ${item.qty}
        </td>
        <td style="padding:12px 10px;border-bottom:1px solid #e2e8f0;text-align:right;color:#0f172a;font-size:14px;">
          ${formatINR(item.price)}
        </td>
        <td style="padding:12px 10px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:600;color:#0f172a;font-size:14px;">
          ${formatINR(item.price * item.qty)}
        </td>
      </tr>`,
    )
    .join("");

  const discountRow =
    (order.discount ?? 0) > 0
      ? `<tr>
          <td style="padding:4px 0;color:#16a34a;font-size:14px;">Discount</td>
          <td style="padding:4px 0;text-align:right;color:#16a34a;font-weight:600;font-size:14px;">-${formatINR(order.discount ?? 0)}</td>
        </tr>`
      : "";

  const trackButton = options.trackUrl
    ? `<div style="margin-top:24px;text-align:center;">
        <a href="${escapeHtml(options.trackUrl)}" style="display:inline-block;background:#0a5cff;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 24px;border-radius:8px;">
          Track Your Order
        </a>
      </div>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(options.heading)}</title>
</head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e2e8f0;">
          <tr>
            <td style="background:#111827;padding:24px 28px;">
              <div style="font-size:24px;font-weight:800;letter-spacing:2px;color:#ffffff;">
                JERCY<span style="color:#0a5cff;">MINDS</span>
              </div>
              <div style="font-size:12px;color:#94a3b8;margin-top:4px;letter-spacing:1px;text-transform:uppercase;">
                Custom Teamwear &amp; Premium Sportswear
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <h1 style="margin:0 0 8px;font-size:22px;font-weight:800;color:#0f172a;">
                ${escapeHtml(options.heading)}
              </h1>
              <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#475569;">
                ${escapeHtml(options.intro)}
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px 16px;margin-bottom:22px;">
                <tr>
                  <td style="font-size:12px;color:#64748b;">
                    <strong style="color:#0f172a;">Order ID:</strong> ${escapeHtml(order.id)}<br />
                    <strong style="color:#0f172a;">Date:</strong> ${escapeHtml(orderDate)}
                  </td>
                  <td align="right" valign="top">
                    <span style="display:inline-block;background:${options.badgeBg ?? "#dbeafe"};color:${options.badgeText ?? "#1d4ed8"};font-size:11px;font-weight:700;padding:5px 10px;border-radius:999px;text-transform:uppercase;">
                      ${escapeHtml(order.status)}
                    </span>
                  </td>
                </tr>
              </table>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
                <thead>
                  <tr style="background:#f8fafc;">
                    <th align="left" style="padding:10px;font-size:11px;text-transform:uppercase;color:#64748b;border-bottom:2px solid #e2e8f0;">Item</th>
                    <th align="center" style="padding:10px;font-size:11px;text-transform:uppercase;color:#64748b;border-bottom:2px solid #e2e8f0;">Qty</th>
                    <th align="right" style="padding:10px;font-size:11px;text-transform:uppercase;color:#64748b;border-bottom:2px solid #e2e8f0;">Price</th>
                    <th align="right" style="padding:10px;font-size:11px;text-transform:uppercase;color:#64748b;border-bottom:2px solid #e2e8f0;">Total</th>
                  </tr>
                </thead>
                <tbody>
                  ${itemRows}
                </tbody>
              </table>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:16px;">
                <tr>
                  <td style="padding:4px 0;color:#475569;font-size:14px;">Subtotal</td>
                  <td style="padding:4px 0;text-align:right;color:#0f172a;font-size:14px;">${formatINR(order.subtotal)}</td>
                </tr>
                ${discountRow}
                <tr>
                  <td style="padding:4px 0;color:#475569;font-size:14px;">Shipping</td>
                  <td style="padding:4px 0;text-align:right;color:#0f172a;font-size:14px;">${order.shipping === 0 ? "Free" : formatINR(order.shipping)}</td>
                </tr>
                <tr>
                  <td style="padding:10px 0 0;border-top:2px solid #e2e8f0;font-size:16px;font-weight:800;color:#0f172a;">Total</td>
                  <td style="padding:10px 0 0;border-top:2px solid #e2e8f0;text-align:right;font-size:18px;font-weight:800;color:#0a5cff;">${formatINR(order.total)}</td>
                </tr>
              </table>
              <div style="margin-top:24px;padding:14px 16px;border-radius:10px;border:1px solid #e2e8f0;background:#ffffff;">
                <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:#64748b;margin-bottom:6px;">
                  Delivery Details
                </div>
                <div style="font-size:14px;font-weight:700;color:#0f172a;">${escapeHtml(customer.name)}</div>
                <div style="font-size:13px;color:#475569;margin-top:2px;">
                  ${escapeHtml(customer.address)}, ${escapeHtml(customer.city)}, ${escapeHtml(customer.state)} - ${escapeHtml(customer.pincode)}
                </div>
                <div style="font-size:13px;color:#475569;margin-top:4px;">
                  Phone: ${escapeHtml(customer.phone)} · Email: ${escapeHtml(customer.email)}
                </div>
              </div>
              ${trackButton}
            </td>
          </tr>
          <tr>
            <td style="background:#f8fafc;padding:16px 28px;text-align:center;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;">
              Thank you for shopping with <strong>JERCYMINDS</strong>. If you have any questions, simply reply to this email.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildOrderEmailText(order: Order, intro: string, trackUrl?: string): string {
  const { customer } = order;
  return [
    intro,
    "",
    `Order ID: ${order.id}`,
    `Status: ${order.status}`,
    `Customer: ${customer.name}`,
    `Phone: ${customer.phone}`,
    `Email: ${customer.email}`,
    `Delivery Address: ${customer.address}, ${customer.city}, ${customer.state} - ${customer.pincode}`,
    "",
    "Items:",
    ...order.items.map(
      (item) =>
        `- ${item.qty} x ${item.name} (${item.color} / ${item.size})${item.sku ? ` [${item.sku}]` : ""} — ${formatINR(item.price * item.qty)}`,
    ),
    "",
    `Subtotal: ${formatINR(order.subtotal)}`,
    ...(order.discount ? [`Discount: -${formatINR(order.discount)}`] : []),
    `Shipping: ${order.shipping === 0 ? "Free" : formatINR(order.shipping)}`,
    `Total: ${formatINR(order.total)}`,
    ...(trackUrl ? ["", `Track your order: ${trackUrl}`] : []),
  ].join("\n");
}

export function buildCustomOrderStatusEmailHtml(
  order: CustomOrder,
  options: { heading: string; intro: string; trackUrl?: string; badgeBg?: string; badgeText?: string },
): string {
  const { customer } = order;
  const trackButton = options.trackUrl
    ? `<div style="margin-top:24px;text-align:center;">
        <a href="${escapeHtml(options.trackUrl)}" style="display:inline-block;background:#0a5cff;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 24px;border-radius:8px;">
          Track Your Request
        </a>
      </div>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e2e8f0;">
          <tr>
            <td style="background:#111827;padding:24px 28px;">
              <div style="font-size:24px;font-weight:800;letter-spacing:2px;color:#ffffff;">
                JERCY<span style="color:#0a5cff;">MINDS</span>
              </div>
              <div style="font-size:12px;color:#94a3b8;margin-top:4px;letter-spacing:1px;text-transform:uppercase;">
                Custom Teamwear &amp; Premium Sportswear
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <h1 style="margin:0 0 8px;font-size:22px;font-weight:800;color:#0f172a;">${escapeHtml(options.heading)}</h1>
              <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#475569;">${escapeHtml(options.intro)}</p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px 16px;">
                <tr>
                  <td style="font-size:13px;color:#475569;line-height:1.6;">
                    <strong style="color:#0f172a;">Request ID:</strong> ${escapeHtml(order.id)}<br />
                    <strong style="color:#0f172a;">Team:</strong> ${escapeHtml(order.teamName)} (${escapeHtml(order.jerseyType)})<br />
                    <strong style="color:#0f172a;">Colours:</strong> ${escapeHtml(order.primaryColor)} / ${escapeHtml(order.secondaryColor)}<br />
                    <strong style="color:#0f172a;">Quantity:</strong> ${order.totalQty} pieces · <strong style="color:#0f172a;">Estimated Total:</strong> ${formatINR(order.estimatedTotal)}
                  </td>
                  <td align="right" valign="top">
                    <span style="display:inline-block;background:${options.badgeBg ?? "#dbeafe"};color:${options.badgeText ?? "#1d4ed8"};font-size:11px;font-weight:700;padding:5px 10px;border-radius:999px;text-transform:uppercase;">
                      ${escapeHtml(order.status)}
                    </span>
                  </td>
                </tr>
              </table>
              <div style="margin-top:18px;font-size:13px;color:#475569;">
                <strong style="color:#0f172a;">Contact:</strong> ${escapeHtml(customer.name)} · ${escapeHtml(customer.phone)}
              </div>
              ${trackButton}
            </td>
          </tr>
          <tr>
            <td style="background:#f8fafc;padding:16px 28px;text-align:center;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;">
              Thank you for choosing <strong>JERCYMINDS</strong>. Reply to this email anytime for assistance.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildCustomOrderStatusEmailText(
  order: CustomOrder,
  intro: string,
  trackUrl?: string,
): string {
  return [
    intro,
    "",
    `Request ID: ${order.id}`,
    `Status: ${order.status}`,
    `Team: ${order.teamName} (${order.jerseyType})`,
    `Colours: ${order.primaryColor} / ${order.secondaryColor}`,
    `Quantity: ${order.totalQty} pieces`,
    `Estimated Total: ${formatINR(order.estimatedTotal)}`,
    ...(trackUrl ? ["", `Track your request: ${trackUrl}`] : []),
  ].join("\n");
}
