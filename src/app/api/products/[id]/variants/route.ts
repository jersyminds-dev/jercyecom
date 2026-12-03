import { readServerCatalog } from "@/lib/catalog-server";
import { calculateTotalStock } from "@/lib/inventory";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const { catalog } = await readServerCatalog();
  const product = catalog.products.find((p) => p.id === id || p.slug === id);
  if (!product) return Response.json({ error: "Product not found." }, { status: 404 });

  const variants = product.variants ?? [];
  return Response.json({
    productId: product.id,
    productName: product.name,
    variants,
    totalStock: calculateTotalStock(variants),
  });
}
