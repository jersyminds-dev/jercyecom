import type { Product, ProductVariant } from "./types";

export function slugifyProduct(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function calculateTotalStock(variants: ProductVariant[] | undefined): number {
  if (!variants || variants.length === 0) return 0;
  return variants.reduce((sum, v) => {
    if (!v.isActive) return sum;
    return sum + Math.max(0, Math.floor(v.stockQuantity || 0));
  }, 0);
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

    if (!Number.isInteger(v.stockQuantity) || v.stockQuantity < 0) {
      return `Stock quantity must be a non-negative whole number (${color} / ${size}).`;
    }
  }

  return null;
}
