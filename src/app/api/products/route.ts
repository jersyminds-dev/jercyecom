import { hasAdminSession } from "@/lib/admin-session";
import { readServerCatalog, recordStockMovements, writeServerCatalog } from "@/lib/catalog-server";
import { isCategoryActive, isSubcategoryActive } from "@/lib/category-helpers";
import {
  calculateTotalStock,
  deriveColorsFromVariants,
  deriveSizesFromVariants,
  slugifyProduct,
  validateProductVariants,
  validateProductPrice,
} from "@/lib/inventory";
import type { Product } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const search = (url.searchParams.get("q") ?? "").trim().toLowerCase();
    const category = (url.searchParams.get("category") ?? "").trim();
    const subcategoryId = (url.searchParams.get("subcategoryId") ?? "").trim();
    const page = Math.max(1, Number(url.searchParams.get("page") ?? "1") || 1);
    const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit") ?? "50") || 50));

    const { catalog, revision } = await readServerCatalog();
    let list = catalog.products;
    if (category) list = list.filter((p) => p.categorySlug === category || p.categoryId === category);
    if (subcategoryId) list = list.filter((p) => p.subcategoryId === subcategoryId);
    if (search) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(search) ||
          (p.sku ?? "").toLowerCase().includes(search) ||
          (p.variants ?? []).some((v) => v.sku.toLowerCase().includes(search)),
      );
    }

    const total = list.length;
    const start = (page - 1) * limit;
    const items = list.slice(start, start + limit).map((p) => ({
      ...p,
      totalStock: p.variants?.length ? calculateTotalStock(p.variants) : (p.totalStock ?? 0),
    }));

    return Response.json({ products: items, total, page, limit, revision });
  } catch (error) {
    console.error("GET /api/products error:", error instanceof Error ? error.name : error);
    return Response.json({ error: "Could not load products." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!(await hasAdminSession())) {
    return Response.json({ error: "Admin sign-in is required." }, { status: 401 });
  }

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
  const categorySlugInput = typeof raw.categorySlug === "string" ? raw.categorySlug.trim() : "";
  const categoryIdInput = typeof raw.categoryId === "string" ? raw.categoryId.trim() : "";
  const subcategoryId = typeof raw.subcategoryId === "string" ? raw.subcategoryId.trim() : "";
  if (!name) return Response.json({ error: "Product name is required." }, { status: 400 });
  if (!categorySlugInput && !categoryIdInput) {
    return Response.json({ error: "Category is required." }, { status: 400 });
  }

  const { catalog, revision } = await readServerCatalog();
  const category = catalog.categories.find(
    (c) => (categoryIdInput && c.id === categoryIdInput) || (categorySlugInput && c.slug === categorySlugInput),
  );
  if (!category) return Response.json({ error: "Selected category does not exist." }, { status: 400 });
  if (!isCategoryActive(category)) {
    return Response.json(
      { error: `Category "${category.name}" is inactive and cannot receive new products.` },
      { status: 400 },
    );
  }
  if (subcategoryId) {
    const sub = catalog.subcategories.find((s) => s.id === subcategoryId);
    if (!sub || sub.categoryId !== category.id) {
      return Response.json(
        { error: "Selected subcategory does not belong to the chosen category." },
        { status: 400 },
      );
    }
    if (!isSubcategoryActive(sub)) {
      return Response.json({ error: `Subcategory "${sub.name}" is inactive.` }, { status: 400 });
    }
  }

  const variants = Array.isArray(raw.variants) ? raw.variants : [];
  if (raw.hasSizes && variants.length === 0) {
    return Response.json(
      { error: "At least one valid variant is required when size-wise inventory is enabled." },
      { status: 400 },
    );
  }
  const originalPrice = Math.max(0, Number(raw.comparePrice ?? raw.price) || 0);
  const salePrice = Math.max(0, Number(raw.price) || 0);
  const productPriceError = validateProductPrice(originalPrice, salePrice);
  if (productPriceError) {
    return Response.json({ error: `Product pricing: ${productPriceError}` }, { status: 400 });
  }
  const variantError = validateProductVariants(variants, catalog.products);
  if (variantError) return Response.json({ error: variantError }, { status: 400 });

  const now = new Date().toISOString();
  const id = typeof raw.id === "string" && raw.id.trim() ? raw.id.trim() : `prod-${Date.now().toString(36)}`;
  const totalStock =
    variants.length > 0 ? calculateTotalStock(variants) : Math.max(0, Math.floor(raw.totalStock ?? 0));

  const product: Product = {
    ...raw,
    id,
    slug: slugifyProduct(name) || id,
    name,
    categoryId: category.id,
    categorySlug: category.slug,
    ...(subcategoryId ? { subcategoryId } : {}),
    price: Math.max(0, Number(raw.price) || 0),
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
    createdAt: now,
    updatedAt: now,
  };

  const saved = await writeServerCatalog(
    { ...catalog, products: [product, ...catalog.products] },
    revision,
  );
  if (!saved.ok) {
    return Response.json({ error: "Catalog changed concurrently. Try again." }, { status: 409 });
  }

  await recordStockMovements(
    variants
      .filter((v) => v.stockQuantity > 0)
      .map((v) => ({
        productId: product.id,
        productName: product.name,
        variantId: v.id,
        sku: v.sku,
        size: v.size,
        color: v.color,
        previousStock: 0,
        changedQuantity: v.stockQuantity,
        newStock: v.stockQuantity,
        transactionType: "Initial Stock" as const,
        reason: "Product created with initial variant stock",
      })),
  );

  return Response.json({ product, revision: saved.revision }, { status: 201 });
}
