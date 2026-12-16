import { describe, expect, it } from "vitest";
import { isCatalogSnapshot, mergeCatalogById } from "@/lib/catalog-validation";
import { removeDemoCatalogEntries } from "@/lib/demo-data-ids";
import type { CatalogSnapshot } from "@/lib/types";

describe("legacy catalog migration", () => {
  it("accepts arbitrary text in product SKU and barcode fields", () => {
    const catalog = {
      categories: [
        {
          id: "cat-test",
          slug: "test",
          name: "Test",
          description: "",
          image: "",
        },
      ],
      subcategories: [],
      products: [
        {
          id: "prod-test",
          slug: "test-product",
          name: "Test product",
          categorySlug: "test",
          price: 100,
          images: [],
          description: "",
          sizes: [],
          colors: [],
          badges: [],
          sku: " SKU /#_1! ",
          barcode: "Base barcode # / 001",
        },
      ],
    };

    expect(isCatalogSnapshot(catalog)).toBe(true);
    expect(
      isCatalogSnapshot({
        ...catalog,
        products: [{ ...catalog.products[0], sku: 42 }],
      }),
    ).toBe(false);
  });

  it("accepts an optional product model number", () => {
    const catalog = {
      categories: [
        {
          id: "cat-test",
          slug: "test",
          name: "Test",
          description: "",
          image: "",
        },
      ],
      subcategories: [],
      products: [
        {
          id: "prod-test",
          slug: "test-product",
          name: "Test product",
          categorySlug: "test",
          price: 100,
          images: [],
          description: "",
          model: "JM-CRICKET-2026",
          sizes: [],
          colors: [],
          badges: [],
        },
      ],
    };

    expect(isCatalogSnapshot(catalog)).toBe(true);
    expect(
      isCatalogSnapshot({
        ...catalog,
        products: [{ ...catalog.products[0], model: 2026 }],
      }),
    ).toBe(false);
  });

  it("accepts optional menu headings on subcategories", () => {
    const catalog: CatalogSnapshot = {
      categories: [
        {
          id: "cat-men",
          slug: "men",
          name: "Men",
          description: "",
          image: "",
        },
      ],
      subcategories: [
        {
          id: "subcat-new-releases",
          categoryId: "cat-men",
          name: "New Releases",
          menuGroup: "Trending",
        },
      ],
      products: [],
    };

    expect(isCatalogSnapshot(catalog)).toBe(true);
    expect(
      isCatalogSnapshot({
        ...catalog,
        subcategories: [{ ...catalog.subcategories[0], menuGroup: 42 }],
      }),
    ).toBe(false);
  });

  it("adds legacy entries without replacing current MongoDB records", () => {
    const current: CatalogSnapshot = {
      categories: [
        {
          id: "cat-shared",
          slug: "updated",
          name: "Updated category",
          description: "",
          image: "",
        },
      ],
      subcategories: [],
      products: [],
    };
    const legacy: CatalogSnapshot = {
      categories: [
        {
          id: "cat-shared",
          slug: "old",
          name: "Old category",
          description: "",
          image: "",
        },
        {
          id: "cat-legacy",
          slug: "legacy",
          name: "Legacy category",
          description: "",
          image: "",
        },
      ],
      subcategories: [],
      products: [],
    };

    expect(mergeCatalogById(current, legacy).categories).toEqual([
      current.categories[0],
      legacy.categories[1],
    ]);
  });

  it("removes built-in sample catalog entries while retaining admin-created records", () => {
    const catalog: CatalogSnapshot = {
      categories: [
        { id: "cat-cricket", slug: "cricket", name: "Cricket", description: "", image: "" },
        { id: "cat-real", slug: "real", name: "Real category", description: "", image: "" },
      ],
      products: [
        {
          id: "prd-1",
          slug: "sample-jersey",
          name: "Sample jersey",
          categorySlug: "cricket",
          price: 100,
          images: [],
          description: "",
          sizes: [],
          colors: [],
          badges: [],
        },
        {
          id: "prod-admin-1796297327046",
          slug: "red-short",
          name: "Red short",
          categorySlug: "volleyball",
          price: 100,
          images: [],
          description: "",
          sizes: [],
          colors: [],
          badges: [],
        },
        {
          id: "prod-real",
          slug: "real-product",
          name: "Real product",
          categorySlug: "real",
          price: 100,
          images: [],
          description: "",
          sizes: [],
          colors: [],
          badges: [],
        },
      ],
      subcategories: [
        { id: "sub-demo", categoryId: "cat-cricket", name: "Jerseys" },
        { id: "sub-real", categoryId: "cat-real", name: "New" },
      ],
    };

    expect(removeDemoCatalogEntries(catalog)).toEqual({
      categories: [catalog.categories[1]],
      products: [catalog.products[2]],
      subcategories: [catalog.subcategories[1]],
    });
  });
});
