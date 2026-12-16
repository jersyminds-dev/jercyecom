import type { CatalogSnapshot, Category, Product, Subcategory } from "./types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isBadgeArray(value: unknown): value is Product["badges"] {
  return (
    Array.isArray(value) &&
    value.every((badge) => badge === "featured" || badge === "bestseller" || badge === "new")
  );
}

function isCategory(value: unknown): value is Category {
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    typeof value["slug"] === "string" &&
    typeof value["name"] === "string" &&
    typeof value["description"] === "string" &&
    typeof value["image"] === "string" &&
    (value["isActive"] === undefined || typeof value["isActive"] === "boolean") &&
    (value["displayOrder"] === undefined ||
      (typeof value["displayOrder"] === "number" && Number.isFinite(value["displayOrder"])))
  );
}

function isSubcategory(value: unknown): value is Subcategory {
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    typeof value["name"] === "string" &&
    typeof value["categoryId"] === "string" &&
    (value["slug"] === undefined || typeof value["slug"] === "string") &&
    (value["menuGroup"] === undefined || typeof value["menuGroup"] === "string") &&
    (value["isActive"] === undefined || typeof value["isActive"] === "boolean") &&
    (value["displayOrder"] === undefined ||
      (typeof value["displayOrder"] === "number" && Number.isFinite(value["displayOrder"])))
  );
}

function isProductVariant(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    typeof value["size"] === "string" &&
    typeof value["color"] === "string" &&
    typeof value["sku"] === "string" &&
    (value["barcode"] === undefined || typeof value["barcode"] === "string") &&
    typeof value["originalPrice"] === "number" &&
    Number.isFinite(value["originalPrice"]) &&
    value["originalPrice"] >= 0 &&
    typeof value["salePrice"] === "number" &&
    Number.isFinite(value["salePrice"]) &&
    value["salePrice"] >= 0 &&
    typeof value["stockQuantity"] === "number" &&
    Number.isInteger(value["stockQuantity"]) &&
    value["stockQuantity"] >= 0 &&
    typeof value["lowStockThreshold"] === "number" &&
    Number.isInteger(value["lowStockThreshold"]) &&
    value["lowStockThreshold"] >= 0 &&
    (value["weight"] === undefined ||
      (typeof value["weight"] === "number" && Number.isFinite(value["weight"]))) &&
    typeof value["isActive"] === "boolean"
  );
}

function isProduct(value: unknown): value is Product {
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    typeof value["slug"] === "string" &&
    typeof value["name"] === "string" &&
    typeof value["categorySlug"] === "string" &&
    (value["sku"] === undefined || typeof value["sku"] === "string") &&
    (value["barcode"] === undefined || typeof value["barcode"] === "string") &&
    typeof value["price"] === "number" &&
    Number.isFinite(value["price"]) &&
    (value["comparePrice"] === undefined ||
      (typeof value["comparePrice"] === "number" && Number.isFinite(value["comparePrice"]))) &&
    isStringArray(value["images"]) &&
    typeof value["description"] === "string" &&
    (value["fabric"] === undefined || typeof value["fabric"] === "string") &&
    (value["sizeLength"] === undefined || typeof value["sizeLength"] === "string") &&
    (value["model"] === undefined || typeof value["model"] === "string") &&
    isStringArray(value["sizes"]) &&
    isStringArray(value["colors"]) &&
    isBadgeArray(value["badges"]) &&
    (value["subcategoryId"] === undefined || typeof value["subcategoryId"] === "string") &&
    (value["variants"] === undefined ||
      (Array.isArray(value["variants"]) && value["variants"].every(isProductVariant)))
  );
}

export function isCatalogSnapshot(value: unknown): value is CatalogSnapshot {
  if (
    isRecord(value) &&
    Array.isArray(value["products"]) &&
    value["products"].every(isProduct) &&
    Array.isArray(value["categories"]) &&
    value["categories"].every(isCategory) &&
    Array.isArray(value["subcategories"]) &&
    value["subcategories"].every(isSubcategory)
  ) {
    const categories = value["categories"].filter(isCategory);
    const subcategories = value["subcategories"].filter(isSubcategory);
    const products = value["products"].filter(isProduct);
    const categoriesBySlug = new Map(categories.map((category) => [category.slug, category]));
    const subcategoriesById = new Map(
      subcategories.map((subcategory) => [subcategory.id, subcategory]),
    );

    return (
      subcategories.every((subcategory) =>
        categories.some((category) => category.id === subcategory.categoryId),
      ) &&
      products.every((product) => {
        const category = categoriesBySlug.get(product.categorySlug);
        if (!category) return false;
        if (!product.subcategoryId) return true;
        return subcategoriesById.get(product.subcategoryId)?.categoryId === category.id;
      })
    );
  }
  return false;
}

export function mergeCatalogById(
  existing: CatalogSnapshot,
  incoming: CatalogSnapshot,
): CatalogSnapshot {
  const merge = <T extends { id: string }>(current: T[], legacy: T[]) => {
    const items = new Map(current.map((item) => [item.id, item]));
    for (const item of legacy) {
      if (!items.has(item.id)) items.set(item.id, item);
    }
    return [...items.values()];
  };

  return {
    products: merge(existing.products, incoming.products),
    categories: merge(existing.categories, incoming.categories),
    subcategories: merge(existing.subcategories, incoming.subcategories),
  };
}
