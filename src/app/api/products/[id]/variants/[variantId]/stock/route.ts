import { hasAdminSession } from "@/lib/admin-session";
import { readServerCatalog, recordStockMovements, writeServerCatalog } from "@/lib/catalog-server";
import { calculateTotalStock } from "@/lib/inventory";
import type { StockTransactionType } from "@/lib/types";

export const runtime = "nodejs";

const VALID_TX_TYPES = new Set<StockTransactionType>([
  "Initial Stock",
  "Purchase",
  "Sale",
  "Customer Return",
  "Damaged Stock",
  "Manual Adjustment",
  "Stock Correction",
]);

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; variantId: string }> },
) {
  if (!(await hasAdminSession())) {
    return Response.json({ error: "Admin sign-in is required." }, { status: 401 });
  }
  const { id, variantId } = await context.params;

  let body: {
    quantityChange?: number;
    newStock?: number;
    transactionType?: StockTransactionType;
    reason?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ error: "Invalid stock adjustment payload." }, { status: 400 });
  }

  const transactionType = body.transactionType ?? "Manual Adjustment";
    if (!VALID_TX_TYPES.has(transactionType)) {
      return Response.json({ error: "Invalid stock transaction type." }, { status: 400 });
    }
    const reason = (body.reason ?? "").trim() || "Admin SKU stock adjustment";

    const { catalog, revision } = await readServerCatalog();
    const product = catalog.products.find((p) => p.id === id);
    if (!product) return Response.json({ error: "Product not found." }, { status: 404 });

    const variants = product.variants ?? [];
    const target = variants.find((v) => v.id === variantId);
    if (!target) return Response.json({ error: "Variant not found." }, { status: 404 });

    const previousStock = target.stockQuantity;
    let nextStock = previousStock;

    if (typeof body.newStock === "number") {
      if (!Number.isInteger(body.newStock) || body.newStock < 0) {
        return Response.json({ error: "Stock quantity must be a non-negative integer." }, { status: 400 });
      }
      nextStock = body.newStock;
    } else if (typeof body.quantityChange === "number") {
      if (!Number.isInteger(body.quantityChange)) {
        return Response.json({ error: "Quantity change must be a whole number." }, { status: 400 });
      }
      nextStock = previousStock + body.quantityChange;
    } else {
      return Response.json({ error: "Provide either newStock or quantityChange." }, { status: 400 });
    }

    if (nextStock < 0) {
      return Response.json(
        { error: `Insufficient stock: cannot reduce ${target.sku} below 0.` },
        { status: 400 },
      );
    }

    const updatedVariants = variants.map((v) =>
      v.id === variantId ? { ...v, stockQuantity: nextStock } : v,
    );
    const totalStock = calculateTotalStock(updatedVariants);
    const updatedProduct = {
      ...product,
      variants: updatedVariants,
      totalStock,
      updatedAt: new Date().toISOString(),
    };

    const saved = await writeServerCatalog(
      {
        ...catalog,
        products: catalog.products.map((p) => (p.id === product.id ? updatedProduct : p)),
      },
      revision,
    );
    if (!saved.ok) {
      return Response.json({ error: "Catalog changed concurrently. Try again." }, { status: 409 });
    }

    await recordStockMovements([
      {
        productId: product.id,
        productName: product.name,
        variantId: target.id,
        sku: target.sku,
        size: target.size,
        color: target.color,
        previousStock,
        changedQuantity: nextStock - previousStock,
        newStock: nextStock,
        transactionType,
        reason,
      },
    ]);

    return Response.json({
      variant: updatedVariants.find((v) => v.id === variantId),
      totalStock,
      revision: saved.revision,
    });
  }
