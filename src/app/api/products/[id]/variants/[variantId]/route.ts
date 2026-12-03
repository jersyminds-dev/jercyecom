import { hasAdminSession } from "@/lib/admin-session";
import { readServerCatalog, writeServerCatalog } from "@/lib/catalog-server";
import { calculateTotalStock, validateProductVariants } from "@/lib/inventory";
import type { ProductVariant } from "@/lib/types";

export const runtime = "nodejs";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; variantId: string }> },
) {
  if (!(await hasAdminSession())) {
    return Response.json({ error: "Admin sign-in is required." }, { status: 401 });
  }
  const { id, variantId } = await context.params;

  let patch: Partial<ProductVariant>;
  try {
    patch = (await request.json()) as Partial<ProductVariant>;
  } catch {
    return Response.json({ error: "Invalid variant update payload." }, { status: 400 });
  }

  const { catalog, revision } = await readServerCatalog();
  const product = catalog.products.find((p) => p.id === id);
  if (!product) return Response.json({ error: "Product not found." }, { status: 404 });

  const variants = product.variants ?? [];
  const target = variants.find((v) => v.id === variantId);
  if (!target) return Response.json({ error: "Variant not found." }, { status: 404 });

  const updatedVariants = variants.map((v) =>
    v.id === variantId
      ? {
          ...v,
          ...patch,
          id: v.id,
        }
      : v,
  );

  const err = validateProductVariants(updatedVariants, catalog.products, product.id);
  if (err) return Response.json({ error: err }, { status: 400 });

  const updatedProduct = {
    ...product,
    variants: updatedVariants,
    totalStock: calculateTotalStock(updatedVariants),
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
    return Response.json({ error: "Catalog changed concurrently." }, { status: 409 });
  }

  return Response.json({
    variant: updatedVariants.find((v) => v.id === variantId),
    totalStock: updatedProduct.totalStock,
    revision: saved.revision,
  });
}
