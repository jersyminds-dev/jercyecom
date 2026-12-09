import { describe, expect, it } from "vitest";
import {
  calculateTotalStock,
  findProductVariant,
  generateVariantCombinations,
  generateVariantSku,
  generateUniqueVariantSku,
  getProductPriceRange,
  getVariantStatus,
  validateProductVariants,
  validateProductPrice,
} from "@/lib/inventory";
import type { Product, ProductVariant } from "@/lib/types";

const BASE_PRODUCT: Product = {
  id: "prod-cj-1",
  slug: "cricket-jersey",
  name: "Cricket Jersey",
  categorySlug: "cricket",
  price: 500,
  images: [],
  description: "Match-grade jersey",
  sizes: ["S", "M", "L"],
  colors: ["Red", "Blue"],
  badges: ["featured"],
};

describe("Size-wise variant & inventory management", () => {
  it("generates unique size x color combinations and SKUs without duplicates", () => {
    const variants = generateVariantCombinations({
      productName: "Cricket Jersey",
      sizes: ["S", "M", "L"],
      colors: ["Red", "Blue"],
      originalPrice: 800,
      salePrice: 500,
      defaultStock: 20,
      lowStockThreshold: 5,
    });

    expect(variants).toHaveLength(6);
    expect(new Set(variants.map((v) => v.sku)).size).toBe(6);
    expect(generateVariantSku("Cricket Jersey", "Red", "S")).toBe("CRJE-RED-S");

    // Re-running with existing variants should not duplicate existing combinations
    const updated = generateVariantCombinations({
      productName: "Cricket Jersey",
      sizes: ["S", "M", "L", "XL"],
      colors: ["Red", "Blue"],
      originalPrice: 800,
      salePrice: 500,
      defaultStock: 10,
      lowStockThreshold: 5,
      existingVariants: variants,
    });
    expect(updated).toHaveLength(8);
  });

  it("uses the base SKU and avoids SKUs already used by other products", () => {
    const options = {
      productName: "Cricket Jersey",
      baseSku: "abc",
      sizes: ["S"],
      colors: ["Red"],
      originalPrice: 800,
      salePrice: 500,
      defaultStock: 20,
      lowStockThreshold: 5,
    };

    expect(generateVariantCombinations(options)[0]?.sku).toBe("ABC-RED-S");
    expect(generateVariantSku("Cricket Jersey", "Red", "S", "A /#_1!")).toBe("A /#_1!-RED-S");
    expect(
      generateVariantCombinations({
        ...options,
        reservedSkus: ["ABC-RED-S", "ABC-RED-S-2"],
      })[0]?.sku,
    ).toBe("ABC-RED-S-3");
    expect(generateUniqueVariantSku("Cricket Jersey", "Red", "S", "", ["CRJE-RED-S"])).toBe(
      "CRJE-RED-S-2",
    );
  });

  it("calculates total stock from active variants only", () => {
    const variants: ProductVariant[] = [
      {
        id: "v1",
        size: "S",
        color: "Red",
        sku: "CJ-RED-S",
        originalPrice: 700,
        salePrice: 500,
        stockQuantity: 20,
        lowStockThreshold: 5,
        isActive: true,
      },
      {
        id: "v2",
        size: "M",
        color: "Red",
        sku: "CJ-RED-M",
        originalPrice: 700,
        salePrice: 500,
        stockQuantity: 30,
        lowStockThreshold: 5,
        isActive: true,
      },
      {
        id: "v3",
        size: "L",
        color: "Blue",
        sku: "CJ-BLUE-L",
        originalPrice: 700,
        salePrice: 550,
        stockQuantity: 50,
        lowStockThreshold: 5,
        isActive: false,
      },
    ];

    expect(calculateTotalStock(variants)).toBe(50);
    expect(getVariantStatus(variants[0]!)).toBe("Available");
    expect(getVariantStatus({ ...variants[0]!, stockQuantity: 5 })).toBe("Low Stock");
    expect(getVariantStatus({ ...variants[0]!, stockQuantity: 0 })).toBe("Out of Stock");
    expect(getVariantStatus(variants[2]!)).toBe("Inactive");
  });

  it("validates duplicate SKUs, barcodes, combinations, and invalid prices/stock", () => {
    const v1: ProductVariant = {
      id: "v1",
      size: "S",
      color: "Red",
      sku: "CJ-RED-S",
      barcode: "8901234567890",
      originalPrice: 800,
      salePrice: 500,
      stockQuantity: 20,
      lowStockThreshold: 5,
      isActive: true,
    };

    expect(
      validateProductVariants(
        [v1, { ...v1, id: "v2", sku: "CJ-RED-S-2", barcode: "8901234567891" }],
        [],
      ),
    ).toMatch(/Duplicate variant combination/i);

    expect(
      validateProductVariants([v1, { ...v1, id: "v2", size: "M", barcode: "8901234567891" }], []),
    ).toMatch(/Duplicate SKU/i);

    expect(
      validateProductVariants([v1, { ...v1, id: "v2", size: "M", sku: "CJ-RED-M" }], []),
    ).toMatch(/Duplicate barcode/i);

    expect(validateProductVariants([{ ...v1, salePrice: 900, originalPrice: 800 }], [])).toMatch(
      /Sale price cannot exceed original price/i,
    );

    expect(validateProductVariants([{ ...v1, stockQuantity: -1 }], [])).toMatch(/non-negative/i);

    // Cross-product SKU collision check
    const existingProduct: Product = { ...BASE_PRODUCT, id: "prod-other", variants: [v1] };
    expect(validateProductVariants([v1], [existingProduct], "prod-new")).toMatch(/Duplicate SKU/i);
  });

  it("validates product and variant sale prices independently", () => {
    expect(validateProductPrice(800, 500)).toBeNull();
    expect(validateProductPrice(800, 900)).toMatch(/cannot exceed/i);
    expect(
      validateProductVariants(
        [
          {
            id: "v1",
            size: "S",
            color: "Red",
            sku: "CJ-RED-S",
            originalPrice: 700,
            salePrice: 650,
            stockQuantity: 10,
            lowStockThreshold: 5,
            isActive: true,
          },
        ],
        [],
      ),
    ).toBeNull();
    expect(
      validateProductVariants(
        [
          {
            id: "v1",
            size: "S",
            color: "Red",
            sku: "CJ-RED-S",
            originalPrice: 700,
            salePrice: 750,
            stockQuantity: 10,
            lowStockThreshold: 5,
            isActive: true,
          },
        ],
        [],
      ),
    ).toMatch(/Sale price cannot exceed original price \(Red \/ S\)/);
  });

  it("finds specific variants and computes price range", () => {
    const variants: ProductVariant[] = [
      {
        id: "v1",
        size: "S",
        color: "Red",
        sku: "CJ-RED-S",
        originalPrice: 700,
        salePrice: 500,
        stockQuantity: 20,
        lowStockThreshold: 5,
        isActive: true,
      },
      {
        id: "v2",
        size: "XL",
        color: "Blue",
        sku: "CJ-BLUE-XL",
        originalPrice: 800,
        salePrice: 650,
        stockQuantity: 10,
        lowStockThreshold: 5,
        isActive: true,
      },
    ];
    const product: Product = { ...BASE_PRODUCT, variants };

    expect(findProductVariant(product, "xl", "blue")?.id).toBe("v2");
    expect(getProductPriceRange(product)).toEqual({ min: 500, max: 650 });
  });
});
