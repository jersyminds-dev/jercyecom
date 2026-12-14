import { hasAdminSession } from "@/lib/admin-session";
import { readServerCatalog, writeServerCatalog } from "@/lib/catalog-server";
import {
  calculateTotalStock,
  deriveColorsFromVariants,
  deriveSizesFromVariants,
  validateProductVariants,
} from "@/lib/inventory";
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
    sizes: deriveSizesFromVariants(updatedVariants, product.sizes),
    colors: deriveColorsFromVariants(updatedVariants, product.colors),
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

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string; variantId: string }> },
) {
  if (!(await hasAdminSession())) {
    return Response.json({ error: "Admin sign-in is required." }, { status: 401 });
  }
  const { id, variantId } = await context.params;
  const { catalog, revision } = await readServerCatalog();
  const product = catalog.products.find((item) => item.id === id);
  if (!product) return Response.json({ error: "Product not found." }, { status: 404 });

  const variants = product.variants ?? [];
  if (!variants.some((variant) => variant.id === variantId)) {
    return Response.json({ error: "Variant not found." }, { status: 404 });
  }
  if (product.hasSizes && variants.length === 1) {
    return Response.json(
      { error: "A size-wise product must keep at least one variant. Edit the product to remove size-wise inventory." },
      { status: 409 },
    );
  }

  const updatedVariants = variants.filter((variant) => variant.id !== variantId);
  const updatedProduct = {
    ...product,
    variants: updatedVariants,
    sizes: deriveSizesFromVariants(updatedVariants, product.sizes),
    colors: deriveColorsFromVariants(updatedVariants, product.colors),
    totalStock: calculateTotalStock(updatedVariants),
    updatedAt: new Date().toISOString(),
  };
  const saved = await writeServerCatalog(
    {
      ...catalog,
      products: catalog.products.map((item) =>
        item.id === product.id ? updatedProduct : item,
      ),
    },
    revision,
  );
  if (!saved.ok) {
    return Response.json({ error: "Catalog changed concurrently. Try again." }, { status: 409 });
  }

  return Response.json({ deletedId: variantId, totalStock: updatedProduct.totalStock, revision: saved.revision });
}
