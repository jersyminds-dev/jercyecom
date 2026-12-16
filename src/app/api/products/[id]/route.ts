import { hasAdminSession } from "@/lib/admin-session";
import { readServerCatalog, recordStockMovements, writeServerCatalog } from "@/lib/catalog-server";
import { isCategoryActive, isSubcategoryActive } from "@/lib/category-helpers";
import {
  calculateTotalStock,
  deriveColorsFromVariants,
  deriveSizesFromVariants,
  slugifyProduct,
  validateProductPrice,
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

  const variants = product.variants ?? [];
  return Response.json({
    productId: product.id,
    productName: product.name,
    variants,
    totalStock: calculateTotalStock(variants),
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

  const raw = body as Partial<Product>;
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  const categorySlug = typeof raw.categorySlug === "string" ? raw.categorySlug.trim() : "";
  const subcategoryId =
    typeof raw.subcategoryId === "string" ? raw.subcategoryId.trim() : "";
  if (!name) return Response.json({ error: "Product name is required." }, { status: 400 });
  if (!categorySlug) return Response.json({ error: "Category is required." }, { status: 400 });

  const { catalog, revision } = await readServerCatalog();
  const existing = catalog.products.find((p) => p.id === id || p.slug === id);
  if (!existing) return Response.json({ error: "Product not found." }, { status: 404 });

  const category = catalog.categories.find((c) => c.slug === categorySlug);
  if (!category) return Response.json({ error: "Selected category does not exist." }, { status: 400 });
  if (!isCategoryActive(category)) {
    return Response.json(
      { error: `Category "${category.name}" is inactive.` },
      { status: 400 },
    );
  }
  if (subcategoryId) {
    const subcategory = catalog.subcategories.find((s) => s.id === subcategoryId);
    if (!subcategory || subcategory.categoryId !== category.id) {
      return Response.json(
        { error: "Selected subcategory does not belong to the chosen category." },
        { status: 400 },
      );
    }
    if (!isSubcategoryActive(subcategory)) {
      return Response.json(
        { error: `Subcategory "${subcategory.name}" is inactive.` },
        { status: 400 },
      );
    }
  }

  const variants = Array.isArray(raw.variants) ? raw.variants : [];
  if (raw.hasSizes && variants.length === 0) {
    return Response.json(
      { error: "At least one valid variant is required when size-wise inventory is enabled." },
      { status: 400 },
    );
  }

  const salePrice = Math.max(0, Number(raw.price) || 0);
  const originalPrice = Math.max(0, Number(raw.comparePrice ?? raw.price) || 0);
  const productPriceError = validateProductPrice(originalPrice, salePrice);
  if (productPriceError) {
    return Response.json({ error: `Product pricing: ${productPriceError}` }, { status: 400 });
  }

  const variantError = validateProductVariants(variants, catalog.products, existing.id);
  if (variantError) return Response.json({ error: variantError }, { status: 400 });

  const totalStock =
    variants.length > 0 ? calculateTotalStock(variants) : Math.max(0, Math.floor(raw.totalStock ?? 0));
  const now = new Date().toISOString();
  const product: Product = {
    ...raw,
    id: existing.id,
    slug: slugifyProduct(name) || existing.id,
    name,
    categoryId: category.id,
    categorySlug: category.slug,
    ...(subcategoryId ? { subcategoryId } : {}),
    price: salePrice,
    ...(originalPrice > salePrice
      ? { comparePrice: originalPrice }
      : originalPrice > 0
        ? { comparePrice: originalPrice }
        : {}),
    images: Array.isArray(raw.images) ? raw.images : [],
    description: typeof raw.description === "string" ? raw.description.trim() : "",
    fabric: typeof raw.fabric === "string" ? raw.fabric.trim() : "",
    sizeLength: typeof raw.sizeLength === "string" ? raw.sizeLength.trim() : "",
    model: typeof raw.model === "string" ? raw.model.trim() : "",
    sizes: deriveSizesFromVariants(variants, Array.isArray(raw.sizes) ? raw.sizes : []),
    colors: deriveColorsFromVariants(variants, Array.isArray(raw.colors) ? raw.colors : []),
    badges: Array.isArray(raw.badges) ? raw.badges : [],
    variants,
    totalStock,
    createdAt: existing.createdAt ?? now,
    updatedAt: now,
  };

  const saved = await writeServerCatalog(
    {
      ...catalog,
      products: catalog.products.map((p) => (p.id === existing.id ? product : p)),
    },
    revision,
  );
  if (!saved.ok) {
    return Response.json(
      { error: "Catalog changed concurrently. Please try again." },
      { status: 409 },
    );
  }

  return Response.json({ product, revision: saved.revision });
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
  const existing = catalog.products.find((p) => p.id === id || p.slug === id);
  if (!existing) return Response.json({ error: "Product not found." }, { status: 404 });

  const saved = await writeServerCatalog(
    { ...catalog, products: catalog.products.filter((p) => p.id !== existing.id) },
    revision,
  );
  if (!saved.ok) {
    return Response.json(
      { error: "Catalog changed concurrently. Please try again." },
      { status: 409 },
    );
  }
  return Response.json({ deletedId: existing.id, revision: saved.revision });
}
