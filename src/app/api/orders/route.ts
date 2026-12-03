import { readServerCatalog, recordStockMovements, writeServerCatalog } from "@/lib/catalog-server";
import { calculateTotalStock, findProductVariant } from "@/lib/inventory";
import { getOrdersCollection } from "@/lib/mongodb";
import type { Order } from "@/lib/types";

export const runtime = "nodejs";

export async function GET() {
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
  let body: { order?: Order };
  try {
    body = (await request.json()) as { order?: Order };
  } catch {
    return Response.json({ error: "Invalid order request." }, { status: 400 });
  }

  const order = body.order;
  if (!order || !order.id || !Array.isArray(order.items) || order.items.length === 0) {
    return Response.json({ error: "Order items are required." }, { status: 400 });
  }

  try {
    const ordersCol = await getOrdersCollection();
    // Prevent duplicate stock deductions if the same order confirmation is retried
    const existingOrder = await ordersCol.findOne({ id: order.id });
    if (existingOrder) {
      return Response.json({ order: existingOrder, duplicate: true });
    }

    // Retry up to 3 times on optimistic concurrency conflicts
    for (let attempt = 0; attempt < 3; attempt++) {
      const { catalog, revision } = await readServerCatalog();
      const updatedProducts = [...catalog.products];
      const movements: Parameters<typeof recordStockMovements>[0] = [];

      for (const item of order.items) {
        if (!Number.isInteger(item.qty) || item.qty <= 0) {
          return Response.json({ error: `Invalid quantity for ${item.name}.` }, { status: 400 });
        }

        const pIndex = updatedProducts.findIndex((p) => p.id === item.productId);
        if (pIndex === -1) {
          return Response.json({ error: `Product "${item.name}" was not found.` }, { status: 404 });
        }

        const product = updatedProducts[pIndex]!;
        const variants = product.variants ?? [];
        if (variants.length === 0) continue; // Legacy product without size-wise variants

        const variant = findProductVariant(product, item.size, item.color, item.variantId);
        if (!variant || !variant.isActive) {
          return Response.json(
            { error: `Selected option (${item.color} / ${item.size}) for "${product.name}" is unavailable.` },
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
        const nextVariants = variants.map((v) =>
          v.id === variant.id ? { ...v, stockQuantity: nextStock } : v,
        );
        updatedProducts[pIndex] = {
          ...product,
          variants: nextVariants,
          totalStock: calculateTotalStock(nextVariants),
          updatedAt: new Date().toISOString(),
        };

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
          reason: `Order ${order.id}`,
          userId: order.customer.email || "customer",
        });
      }

      if (movements.length > 0) {
        const saved = await writeServerCatalog({ ...catalog, products: updatedProducts }, revision);
        if (!saved.ok) continue;
      }

      await ordersCol.insertOne({ ...order });
      await recordStockMovements(movements);

      return Response.json({
        order,
        products: updatedProducts,
        movementsRecorded: movements.length,
      });
    }

    return Response.json(
      { error: "High checkout traffic caused a stock conflict. Please try placing the order again." },
      { status: 409 },
    );
  } catch (error) {
    console.error("POST /api/orders error:", error instanceof Error ? error.name : error);
    return Response.json({ error: "Could not complete order." }, { status: 503 });
  }
}
