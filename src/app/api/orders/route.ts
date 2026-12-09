import { randomUUID } from "node:crypto";
import { hasAdminSession } from "@/lib/admin-session";
import { readServerCatalog, recordStockMovements, writeServerCatalog } from "@/lib/catalog-server";
import { calculateTotalStock, findProductVariant } from "@/lib/inventory";
import { DEFAULT_SETTINGS, SHIPPING_FLAT } from "@/lib/defaults";
import { sendSmtpMail } from "@/lib/mailer";
import { getOrdersCollection, getSettingsCollection } from "@/lib/mongodb";
import {
  buildOrderEmailHtml,
  buildOrderEmailText,
  getStatusEmailDetails,
} from "@/lib/order-email-template";
import { sendOwnerNotification } from "@/lib/owner-notification";
import type { CartItem, CustomerInfo, Order, OrderItem, Product } from "@/lib/types";

export const runtime = "nodejs";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isCartItem(value: unknown): value is CartItem {
  if (!isRecord(value)) return false;
  return (
    typeof value["productId"] === "string" &&
    typeof value["size"] === "string" &&
    typeof value["color"] === "string" &&
    Number.isSafeInteger(value["qty"]) &&
    (value["variantId"] === undefined || typeof value["variantId"] === "string")
  );
}

function isCartItems(value: unknown): value is CartItem[] {
  return Array.isArray(value) && value.every(isCartItem);
}

function normalizeCustomer(value: unknown): CustomerInfo | null {
  if (!isRecord(value)) return null;
  const fields = ["name", "email", "phone", "address", "city", "state", "pincode"] as const;
  if (!fields.every((field) => typeof value[field] === "string")) return null;

  const customer: CustomerInfo = {
    name: String(value["name"]).trim(),
    email: String(value["email"]).trim().toLowerCase(),
    phone: String(value["phone"]).trim(),
    address: String(value["address"]).trim(),
    city: String(value["city"]).trim(),
    state: String(value["state"]).trim(),
    pincode: String(value["pincode"]).trim(),
  };
  if (
    customer.name.length < 2 ||
    customer.name.length > 100 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email) ||
    customer.email.length > 254 ||
    !/^(?:\+91[-\s]?)?[6-9]\d{9}$/.test(customer.phone) ||
    !customer.address ||
    customer.address.length > 500 ||
    !customer.city ||
    customer.city.length > 100 ||
    !customer.state ||
    customer.state.length > 100 ||
    !/^[1-9]\d{5}$/.test(customer.pincode)
  ) {
    return null;
  }
  return customer;
}

function getOrderImage(product: Product, color: string): string {
  const colorImage = Object.entries(product.colorImages ?? {}).find(
    ([name]) => name.trim().toLowerCase() === color.trim().toLowerCase(),
  )?.[1];
  return colorImage || product.images.find(Boolean) || "";
}

export async function GET() {
  if (!(await hasAdminSession())) {
    return Response.json({ error: "Admin sign-in is required." }, { status: 401 });
  }

  try {
    const ordersCol = await getOrdersCollection();
    const orders = await ordersCol.find().sort({ createdAt: -1 }).limit(100).toArray();
    return Response.json({ orders });
  } catch (error) {
    console.error("GET /api/orders error:", error instanceof Error ? error.name : error);
    return Response.json({ error: "Could not load orders." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid order request." }, { status: 400 });
  }

  if (!isRecord(body) || !isCartItems(body["items"]) || body["items"].length === 0) {
    return Response.json({ error: "Order items are required." }, { status: 400 });
  }
  const customer = normalizeCustomer(body["customer"]);
  if (!customer) {
    return Response.json(
      { error: "Check your contact and delivery details and try again." },
      { status: 400 },
    );
  }
  const requestedItems = body["items"];
  const orderId = `JZ-${randomUUID().toUpperCase()}`;
  const createdAt = new Date().toISOString();

  try {
    const ordersCol = await getOrdersCollection();
    const settingsCol = await getSettingsCollection();
    const settings = await settingsCol.findOne({ _id: "store-settings" });
    const freeShippingAbove = settings?.freeShippingAbove ?? DEFAULT_SETTINGS.freeShippingAbove;

    for (let attempt = 0; attempt < 3; attempt++) {
      const { catalog, revision } = await readServerCatalog();
      const updatedProducts = [...catalog.products];
      const movements: Parameters<typeof recordStockMovements>[0] = [];
      const orderItems: OrderItem[] = [];
      let catalogChanged = false;

      for (const item of requestedItems) {
        if (!Number.isSafeInteger(item.qty) || item.qty <= 0) {
          return Response.json(
            { error: "Cart quantities must be a positive whole number." },
            { status: 400 },
          );
        }

        const pIndex = updatedProducts.findIndex((product) => product.id === item.productId);
        if (pIndex === -1) {
          return Response.json(
            { error: "A selected product is no longer available." },
            { status: 404 },
          );
        }

        const product = updatedProducts[pIndex]!;
        const variants = product.variants ?? [];
        if (variants.length > 0) {
          const variant = findProductVariant(product, item.size, item.color, item.variantId);
          if (
            !variant ||
            !variant.isActive ||
            variant.size.trim().toLowerCase() !== item.size.trim().toLowerCase() ||
            variant.color.trim().toLowerCase() !== item.color.trim().toLowerCase()
          ) {
            return Response.json(
              {
                error: `Selected option (${item.color} / ${item.size}) for "${product.name}" is unavailable.`,
              },
              { status: 400 },
            );
          }
          if (variant.stockQuantity < item.qty) {
            return Response.json(
              {
                error: `Insufficient stock for ${product.name} (${variant.color} / ${variant.size}): requested ${item.qty}, available ${variant.stockQuantity}.`,
              },
              { status: 409 },
            );
          }

          const nextStock = variant.stockQuantity - item.qty;
          const nextVariants = variants.map((entry) =>
            entry.id === variant.id ? { ...entry, stockQuantity: nextStock } : entry,
          );
          updatedProducts[pIndex] = {
            ...product,
            variants: nextVariants,
            totalStock: calculateTotalStock(nextVariants),
            updatedAt: createdAt,
          };
          catalogChanged = true;
          movements.push({
            productId: product.id,
            productName: product.name,
            variantId: variant.id,
            sku: variant.sku,
            size: variant.size,
            color: variant.color,
            previousStock: variant.stockQuantity,
            changedQuantity: -item.qty,
            newStock: nextStock,
            transactionType: "Sale",
            reason: `Order ${orderId}`,
            userId: customer.email,
          });
          orderItems.push({
            productId: product.id,
            variantId: variant.id,
            sku: variant.sku,
            name: product.name,
            image: getOrderImage(product, variant.color),
            price: variant.salePrice,
            originalPrice: Math.max(variant.salePrice, variant.originalPrice),
            size: variant.size,
            color: variant.color,
            qty: item.qty,
          });
          continue;
        }

        if (typeof product.totalStock === "number") {
          if (product.totalStock < item.qty) {
            return Response.json(
              {
                error: `Insufficient stock for ${product.name}: requested ${item.qty}, available ${product.totalStock}.`,
              },
              { status: 409 },
            );
          }
          updatedProducts[pIndex] = {
            ...product,
            totalStock: product.totalStock - item.qty,
            updatedAt: createdAt,
          };
          catalogChanged = true;
        }
        orderItems.push({
          productId: product.id,
          ...(product.sku ? { sku: product.sku } : {}),
          name: product.name,
          image: getOrderImage(product, item.color),
          price: product.price,
          originalPrice: Math.max(product.price, product.comparePrice ?? product.price),
          size: item.size,
          color: item.color,
          qty: item.qty,
        });
      }

      const subtotal = orderItems.reduce((sum, item) => sum + item.price * item.qty, 0);
      const originalSubtotal = orderItems.reduce(
        (sum, item) => sum + (item.originalPrice ?? item.price) * item.qty,
        0,
      );
      const discount = Math.max(0, originalSubtotal - subtotal);
      const shipping =
        subtotal === 0
          ? 0
          : freeShippingAbove > 0 && subtotal >= freeShippingAbove
            ? 0
            : SHIPPING_FLAT;
      const order: Order = {
        id: orderId,
        createdAt,
        status: "Pending Confirmation",
        customer,
        items: orderItems,
        subtotal,
        originalSubtotal,
        discount,
        shipping,
        total: subtotal + shipping,
      };

      let savedRevision: number | undefined;
      if (catalogChanged) {
        const saved = await writeServerCatalog({ ...catalog, products: updatedProducts }, revision);
        if (!saved.ok) continue;
        savedRevision = saved.revision;
      }

      try {
        await ordersCol.insertOne(order);
      } catch (error) {
        if (savedRevision !== undefined) {
          try {
            const rollback = await writeServerCatalog(catalog, savedRevision);
            if (!rollback.ok) {
              console.error("Could not restore stock after the order failed to save.");
            }
          } catch (rollbackError) {
            console.error(
              "Could not restore stock after the order failed to save:",
              rollbackError instanceof Error ? rollbackError.name : rollbackError,
            );
          }
        }
        throw error;
      }

      let movementsRecorded = true;
      try {
        await recordStockMovements(movements);
      } catch (error) {
        movementsRecorded = false;
        console.error(
          "Order saved, but stock movement history could not be recorded:",
          error instanceof Error ? error.name : error,
        );
      }

      const origin = new URL(request.url).origin;
      const trackUrl = `${origin}/track-order`;
      const customerStatusDetails = getStatusEmailDetails(
        order.status,
        customer.name,
        order.id,
      );
      const customerHtml = buildOrderEmailHtml(order, {
        heading: customerStatusDetails.heading,
        intro: customerStatusDetails.intro,
        trackUrl,
        badgeBg: customerStatusDetails.badgeBg,
        badgeText: customerStatusDetails.badgeText,
      });
      const customerText = buildOrderEmailText(order, customerStatusDetails.intro, trackUrl);

      let customerNotified = false;
      if (customer.email) {
        try {
          customerNotified = await sendSmtpMail({
            to: customer.email,
            subject: customerStatusDetails.subject,
            html: customerHtml,
            text: customerText,
          });
        } catch (error) {
          console.error(
            "Customer confirmation email failed:",
            error instanceof Error ? error.name : error,
          );
        }
      }

      const ownerNotified = await sendOwnerNotification({
        replyTo: customer.email,
        subject: `New JERCYMINDS order ${order.id} — pending confirmation`,
        html: buildOrderEmailHtml(order, {
          heading: `New Order Received (${order.id})`,
          intro: `A new order was placed by ${customer.name} (${customer.email}, ${customer.phone}).`,
          trackUrl: `${origin}/admin`,
          badgeBg: "#FEF3C7",
          badgeText: "#92400E",
        }),
        text: [
          `Order ID: ${order.id}`,
          `Status: ${order.status}`,
          `Customer: ${customer.name}`,
          `Phone: ${customer.phone}`,
          `Email: ${customer.email}`,
          `Delivery address: ${customer.address}, ${customer.city}, ${customer.state} ${customer.pincode}`,
          "",
          "Items:",
          ...order.items.map(
            (item) =>
              `${item.qty} x ${item.name} (${item.color} / ${item.size}) — ${item.sku ?? "No SKU"} — ${item.price * item.qty}`,
          ),
          "",
          `Subtotal: ${order.subtotal}`,
          `Discount: ${order.discount}`,
          `Shipping: ${order.shipping}`,
          `Total: ${order.total}`,
          `Submitted: ${order.createdAt}`,
        ].join("\n"),
      });

      return Response.json(
        { order, products: updatedProducts, movementsRecorded, ownerNotified, customerNotified },
        { status: 201 },
      );
    }

    return Response.json(
      {
        error: "High checkout traffic caused a stock conflict. Please try placing the order again.",
      },
      { status: 409 },
    );
  } catch (error) {
    console.error("POST /api/orders error:", error instanceof Error ? error.name : error);
    return Response.json({ error: "Could not complete order." }, { status: 503 });
  }
}
