import { describe, expect, it } from "vitest";
import { isCatalogSnapshot, mergeCatalogById } from "@/lib/catalog-validation";
import type { CatalogSnapshot } from "@/lib/types";

describe("legacy catalog migration", () => {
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
});
