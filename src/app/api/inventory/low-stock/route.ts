import { hasAdminSession } from "@/lib/admin-session";
import { readServerCatalog } from "@/lib/catalog-server";
import { getVariantStatus } from "@/lib/inventory";
import { getInventoryMovementsCollection } from "@/lib/mongodb";

export const runtime = "nodejs";

export async function GET(request: Request) {
  if (!(await hasAdminSession())) {
    return Response.json({ error: "Admin sign-in is required." }, { status: 401 });
  }

  try {
    const url = new URL(request.url);
    const productId = url.searchParams.get("productId") ?? "";

    const { catalog } = await readServerCatalog();
    const lowStock = catalog.products.flatMap((product) =>
      (product.variants ?? [])
        .filter((v) => v.isActive && v.stockQuantity <= (v.lowStockThreshold ?? 5))
        .map((v) => ({
          productId: product.id,
          productName: product.name,
          categorySlug: product.categorySlug,
          variantId: v.id,
          sku: v.sku,
          size: v.size,
          color: v.color,
          stockQuantity: v.stockQuantity,
          lowStockThreshold: v.lowStockThreshold ?? 5,
          status: getVariantStatus(v),
        })),
    );

    const movementsCol = await getInventoryMovementsCollection();
    const movements = await movementsCol
      .find(productId ? { productId } : {})
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray();

    return Response.json({ lowStock, movements });
  } catch (error) {
    console.error("GET /api/inventory/low-stock error:", error instanceof Error ? error.name : error);
    return Response.json({ error: "Could not load inventory alerts." }, { status: 503 });
  }
}
