import { hasAdminSession } from "@/lib/admin-session";
import { readServerCatalog, recordStockMovements, writeServerCatalog } from "@/lib/catalog-server";
import { isCategoryActive, isSubcategoryActive } from "@/lib/category-helpers";
import {
  calculateTotalStock,
  deriveColorsFromVariants,
  deriveSizesFromVariants,
  slugifyProduct,
  validateProductVariants,
} from "@/lib/inventory";
import type { Product } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const { catalog } = await readServerCatalog();
  const product = catalog.products.find((p) => p.id === id || p.slug === id);
  if (!product) return Response.json({ error: "Product not found." }, { status: 404 });

  return Response.json({
    product: {
      ...product,
      totalStock: product.variants?.length
        ? calculateTotalStock(product.variants)
        : (product.totalStock ?? 0),
    },
  });
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await hasAdminSession())) {
    return Response.json({ error: "Admin sign-in is required." }, { status: 401 });
  }
  const { id } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid product request." }, { status: 400 });
  }
  if (typeof body !== "object" || body === null) {
    return Response.json({ error: "Invalid product payload." }, { status: 400 });
  }

  const { catalog, revision } = await readServerCatalog();
  const existing = catalog.products.find((p) => p.id === id);
  if (!existing) return Response.json({ error: "Product not found." }, { status: 404 });

  const raw = body as Partial<Product>;
  const name = typeof raw.name === "string" ? raw.name.trim() : existing.name;
  if (!name) return Response.json({ error: "Product name is required." }, { status: 400 });

  const categorySlugInput =
    typeof raw.categorySlug === "string" ? raw.categorySlug.trim() : existing.categorySlug;
  const categoryIdInput =
    typeof raw.categoryId === "string" ? raw.categoryId.trim() : (existing.categoryId ?? "");
  const subcategoryId =
    typeof raw.subcategoryId === "string"
      ? raw.subcategoryId.trim()
      : raw.subcategoryId === undefined
        ? (existing.subcategoryId ?? "")
        : "";

  const category = catalog.categories.find(
    (c) => (categoryIdInput && c.id === categoryIdInput) || (categorySlugInput && c.slug === categorySlugInput),
  );
  if (!category) return Response.json({ error: "Selected category does not exist." }, { status: 400 });
  if (category.id !== existing.categoryId && !isCategoryActive(category)) {
    return Response.json({ error: `Category "${category.name}" is inactive.` }, { status: 400 });
  }
  if (subcategoryId) {
    const sub = catalog.subcategories.find((s) => s.id === subcategoryId);
    if (!sub || sub.categoryId !== category.id) {
      return Response.json(
        { error: "Selected subcategory does not belong to the chosen category." },
        { status: 400 },
      );
    }
    if (subcategoryId !== existing.subcategoryId && !isSubcategoryActive(sub)) {
      return Response.json({ error: `Subcategory "${sub.name}" is inactive.` }, { status: 400 });
    }
  }

  const variants = Array.isArray(raw.variants) ? raw.variants : (existing.variants ?? []);
  if (raw.hasSizes && variants.length === 0) {
    return Response.json(
      { error: "At least one valid variant is required when size-wise inventory is enabled." },
      { status: 400 },
    );
  }
  const variantError = validateProductVariants(variants, catalog.products, existing.id);
  if (variantError) return Response.json({ error: variantError }, { status: 400 });

  const existingById = new Map((existing.variants ?? []).map((v) => [v.id, v]));
  const movements: Parameters<typeof recordStockMovements>[0] = [];
  for (const v of variants) {
    const prev = existingById.get(v.id);
    if (!prev && v.stockQuantity > 0) {
      movements.push({
        productId: existing.id,
        productName: name,
        variantId: v.id,
        sku: v.sku,
        size: v.size,
        color: v.color,
        previousStock: 0,
        changedQuantity: v.stockQuantity,
        newStock: v.stockQuantity,
        transactionType: "Initial Stock",
        reason: "Variant added during product edit",
      });
    } else if (prev && prev.stockQuantity !== v.stockQuantity) {
      movements.push({
        productId: existing.id,
        productName: name,
        variantId: v.id,
        sku: v.sku,
        size: v.size,
        color: v.color,
        previousStock: prev.stockQuantity,
        changedQuantity: v.stockQuantity - prev.stockQuantity,
        newStock: v.stockQuantity,
        transactionType: "Manual Adjustment",
        reason: "Stock updated in product editor",
      });
    }
  }

  const updated: Product = {
    ...existing,
    ...raw,
    id: existing.id,
    slug: slugifyProduct(name) || existing.id,
    name,
    categoryId: category.id,
    categorySlug: category.slug,
    ...(subcategoryId ? { subcategoryId } : {}),
    sizes: deriveSizesFromVariants(variants, Array.isArray(raw.sizes) ? raw.sizes : existing.sizes),
    colors: deriveColorsFromVariants(
      variants,
      Array.isArray(raw.colors) ? raw.colors : existing.colors,
    ),
    variants,
    totalStock:
      variants.length > 0
        ? calculateTotalStock(variants)
        : Math.max(0, Math.floor(raw.totalStock ?? existing.totalStock ?? 0)),
    updatedAt: new Date().toISOString(),
  };
  if (!subcategoryId) delete updated.subcategoryId;

  const saved = await writeServerCatalog(
    {
      ...catalog,
      products: catalog.products.map((p) => (p.id === existing.id ? updated : p)),
    },
    revision,
  );
  if (!saved.ok) {
    return Response.json({ error: "Catalog changed concurrently. Try again." }, { status: 409 });
  }

  await recordStockMovements(movements);
  return Response.json({ product: updated, revision: saved.revision });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await hasAdminSession())) {
    return Response.json({ error: "Admin sign-in is required." }, { status: 401 });
  }
  const { id } = await context.params;
  const { catalog, revision } = await readServerCatalog();
  const existing = catalog.products.find((p) => p.id === id);
  if (!existing) return Response.json({ error: "Product not found." }, { status: 404 });

  const saved = await writeServerCatalog(
    { ...catalog, products: catalog.products.filter((p) => p.id !== id) },
    revision,
  );
  if (!saved.ok) {
    return Response.json({ error: "Catalog changed concurrently. Try again." }, { status: 409 });
  }

  return Response.json({ deleted: true, revision: saved.revision });
}
