import type { Product, ProductVariant } from "./types";

export function slugifyProduct(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function codeSegment(value: string, maxLen = 4): string {
  const cleaned = value.toUpperCase().replace(/[^A-Z0-9]+/g, "");
  return cleaned.slice(0, maxLen) || "ITEM";
}

export function generateVariantSku(
  productName: string,
  color: string,
  size: string,
  baseSku?: string,
): string {
  const namePart =
    productName
      .trim()
      .split(/\s+/)
      .map((w) => codeSegment(w, 2))
      .join("")
      .slice(0, 4) || "PRD";
  const basePart = baseSku?.trim().toUpperCase() || namePart;
  const colorPart = codeSegment(color, 4);
  const sizePart = codeSegment(size, 4);
  return `${basePart}-${colorPart}-${sizePart}`;
}

export function generateUniqueVariantSku(
  productName: string,
  color: string,
  size: string,
  baseSku: string,
  reservedSkus: Iterable<string>,
): string {
  const base = generateVariantSku(productName, color, size, baseSku);
  const used = new Set(Array.from(reservedSkus, (sku) => sku.trim().toUpperCase()));
  if (!used.has(base.toUpperCase())) return base;

  let suffix = 2;
  let candidate = `${base}-${suffix}`;
  while (used.has(candidate.toUpperCase())) {
    suffix += 1;
    candidate = `${base}-${suffix}`;
  }
  return candidate;
}

export function generateVariantBarcode(): string {
  const ts = String(Date.now()).slice(-8);
  const rand = String(Math.floor(1000 + Math.random() * 9000));
  return `890${ts}${rand}`;
}

export function calculateTotalStock(variants: ProductVariant[] | undefined): number {
  if (!variants || variants.length === 0) return 0;
  return variants.reduce((sum, v) => {
    if (!v.isActive) return sum;
    return sum + Math.max(0, Math.floor(v.stockQuantity || 0));
  }, 0);
}

export function validateProductPrice(originalPrice: number, salePrice: number): string | null {
  if (!Number.isFinite(originalPrice) || originalPrice < 0) {
    return "Original price must be a non-negative number.";
  }
  if (!Number.isFinite(salePrice) || salePrice < 0) {
    return "Sale price must be a non-negative number.";
  }
  if (originalPrice > 0 && salePrice > originalPrice) {
    return "Sale price cannot exceed original price.";
  }
  return null;
}

export function getVariantStatus(
  variant: Pick<ProductVariant, "isActive" | "stockQuantity" | "lowStockThreshold">,
): "Inactive" | "Out of Stock" | "Low Stock" | "Available" {
  if (!variant.isActive) return "Inactive";
  if (variant.stockQuantity <= 0) return "Out of Stock";
  if (variant.stockQuantity <= (variant.lowStockThreshold ?? 5)) return "Low Stock";
  return "Available";
}

export function findProductVariant(
  product: Product,
  size: string,
  color: string,
  variantId?: string,
): ProductVariant | undefined {
  const variants = product.variants ?? [];
  if (variantId) {
    const byId = variants.find((v) => v.id === variantId);
    if (byId) return byId;
  }
  const s = size.trim().toLowerCase();
  const c = color.trim().toLowerCase();
  return variants.find(
    (v) => v.size.trim().toLowerCase() === s && v.color.trim().toLowerCase() === c,
  );
}

export function getProductPriceRange(product: Product): { min: number; max: number } {
  const activeVariants = (product.variants ?? []).filter((v) => v.isActive && v.salePrice >= 0);
  if (activeVariants.length === 0) {
    return { min: product.price, max: product.price };
  }
  const prices = activeVariants.map((v) => v.salePrice);
  return { min: Math.min(...prices), max: Math.max(...prices) };
}

export function deriveSizesFromVariants(
  variants: ProductVariant[] | undefined,
  fallback: string[],
): string[] {
  if (!variants || variants.length === 0) return fallback;
  const active = variants.filter((v) => v.isActive);
  const source = active.length > 0 ? active : variants;
  return Array.from(new Set(source.map((v) => v.size.trim()).filter(Boolean)));
}

export function deriveColorsFromVariants(
  variants: ProductVariant[] | undefined,
  fallback: string[],
): string[] {
  if (!variants || variants.length === 0) return fallback;
  const active = variants.filter((v) => v.isActive);
  const source = active.length > 0 ? active : variants;
  return Array.from(new Set(source.map((v) => v.color.trim()).filter(Boolean)));
}

export function generateVariantCombinations(options: {
  productName: string;
  baseSku?: string;
  reservedSkus?: string[];
  sizes: string[];
  colors: string[];
  originalPrice: number;
  salePrice: number;
  defaultStock: number;
  lowStockThreshold: number;
  weight?: number;
  existingVariants?: ProductVariant[];
}): ProductVariant[] {
  const existing = options.existingVariants ?? [];
  const existingByKey = new Map<string, ProductVariant>();
  const usedSkus = new Set(
    (options.reservedSkus ?? []).map((sku) => sku.trim().toUpperCase()).filter(Boolean),
  );

  for (const v of existing) {
    existingByKey.set(`${v.size.trim().toLowerCase()}::${v.color.trim().toLowerCase()}`, v);
    if (v.sku) usedSkus.add(v.sku.trim().toUpperCase());
  }

  const next: ProductVariant[] = [...existing];
  for (const color of options.colors) {
    for (const size of options.sizes) {
      const cleanSize = size.trim();
      const cleanColor = color.trim();
      if (!cleanSize || !cleanColor) continue;
      const key = `${cleanSize.toLowerCase()}::${cleanColor.toLowerCase()}`;
      if (existingByKey.has(key)) continue;

      const sku = generateUniqueVariantSku(
        options.productName,
        cleanColor,
        cleanSize,
        options.baseSku ?? "",
        usedSkus,
      );
      usedSkus.add(sku.toUpperCase());

      const variant: ProductVariant = {
        id: `var-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        size: cleanSize,
        color: cleanColor,
        sku,
        barcode: generateVariantBarcode(),
        originalPrice: Math.max(0, options.originalPrice),
        salePrice: Math.max(0, options.salePrice),
        stockQuantity: Math.max(0, Math.floor(options.defaultStock)),
        lowStockThreshold: Math.max(0, Math.floor(options.lowStockThreshold)),
        ...(options.weight !== undefined && options.weight >= 0 ? { weight: options.weight } : {}),
        isActive: true,
      };
      existingByKey.set(key, variant);
      next.push(variant);
    }
  }
  return next;
}

export function validateProductVariants(
  variants: ProductVariant[],
  allProducts: Product[],
  currentProductId?: string,
): string | null {
  const seenCombos = new Set<string>();
  const seenSkus = new Set<string>();
  const seenBarcodes = new Set<string>();

  for (const p of allProducts) {
    if (p.id === currentProductId) continue;
    for (const v of p.variants ?? []) {
      if (v.sku) seenSkus.add(v.sku.trim().toUpperCase());
      if (v.barcode) seenBarcodes.add(v.barcode.trim().toUpperCase());
    }
  }

  for (const v of variants) {
    const size = v.size.trim();
    const color = v.color.trim();
    const sku = v.sku.trim().toUpperCase();
    const barcode = (v.barcode ?? "").trim().toUpperCase();

    if (!size || !color) return "Every variant must have both a size and a colour.";
    const comboKey = `${size.toLowerCase()}::${color.toLowerCase()}`;
    if (seenCombos.has(comboKey)) {
      return `Duplicate variant combination found: ${color} / ${size}.`;
    }
    seenCombos.add(comboKey);

    if (!sku) return `SKU is required for variant ${color} / ${size}.`;
    if (seenSkus.has(sku)) return `Duplicate SKU "${v.sku}" is already in use.`;
    seenSkus.add(sku);

    if (barcode) {
      if (seenBarcodes.has(barcode)) {
        return `Duplicate barcode "${v.barcode}" is already in use.`;
      }
      seenBarcodes.add(barcode);
    }

    if (!Number.isFinite(v.originalPrice) || v.originalPrice < 0) {
      return `Original price cannot be negative (${color} / ${size}).`;
    }
    if (!Number.isFinite(v.salePrice) || v.salePrice < 0) {
      return `Sale price cannot be negative (${color} / ${size}).`;
    }
    if (v.originalPrice > 0 && v.salePrice > v.originalPrice) {
      return `Sale price cannot exceed original price (${color} / ${size}).`;
    }
    if (!Number.isInteger(v.stockQuantity) || v.stockQuantity < 0) {
      return `Stock quantity must be a non-negative whole number (${color} / ${size}).`;
    }
    if (!Number.isInteger(v.lowStockThreshold) || v.lowStockThreshold < 0) {
      return `Low stock threshold must be a non-negative whole number (${color} / ${size}).`;
    }
  }

  return null;
}
