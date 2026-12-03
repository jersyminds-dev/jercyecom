import { describe, expect, it } from "vitest";
import {
  buildMigratedCatalog,
  getActiveCategories,
  getActiveSubcategoriesForCategory,
  getSubcategorySlug,
  slugifyName,
} from "@/lib/category-helpers";
import type { Category, Product, Subcategory } from "@/lib/types";

describe("Dynamic category & subcategory hierarchy", () => {
  it("migrates Men, Women, Kids Sports, Kit Builder and preserves existing products", () => {
    const existingCats: Category[] = [
      {
        id: "cat-cricket",
        slug: "cricket",
        name: "Cricket Jerseys",
        description: "Cricket gear",
        image: "/images/categories/cricket.jpg",
      },
    ];
    const existingProducts: Product[] = [
      {
        id: "prod-1",
        slug: "pro-jersey",
        name: "Pro Jersey",
        categorySlug: "cricket",
        price: 1200,
        images: [],
        description: "Test",
        sizes: ["S", "M"],
        colors: ["Red"],
        badges: ["featured"],
        totalStock: 25,
      },
    ];

    const migrated = buildMigratedCatalog(existingCats, [], existingProducts);
    const slugs = migrated.categories.map((c) => c.slug);
    expect(slugs).toContain("men");
    expect(slugs).toContain("women");
    expect(slugs).toContain("kids-sports");
    expect(slugs).toContain("kit-builder");
    expect(slugs).toContain("cricket");

    // Existing product & stock preserved and categoryId mapped
    expect(migrated.products).toHaveLength(1);
    expect(migrated.products[0]?.categoryId).toBe("cat-cricket");
    expect(migrated.products[0]?.totalStock).toBe(25);

    // Initial subcategories created under Men
    const menCat = migrated.categories.find((c) => c.slug === "men")!;
    const menSubs = getActiveSubcategoriesForCategory(migrated.subcategories, menCat.id);
    expect(menSubs.map((s) => s.name)).toEqual([
      "Jerseys",
      "T-Shirts",
      "Shorts",
      "Track Pants",
      "Jackets",
    ]);
  });

  it("filters out inactive categories and subcategories and sorts by displayOrder", () => {
    const categories: Category[] = [
      { id: "c2", slug: "women", name: "Women", description: "", image: "", displayOrder: 2, isActive: true },
      { id: "c1", slug: "men", name: "Men", description: "", image: "", displayOrder: 1, isActive: true },
      { id: "c3", slug: "archived", name: "Archived", description: "", image: "", displayOrder: 3, isActive: false },
    ];
    const active = getActiveCategories(categories);
    expect(active.map((c) => c.slug)).toEqual(["men", "women"]);

    const subcategories: Subcategory[] = [
      { id: "s2", name: "Shorts", categoryId: "c1", displayOrder: 2, isActive: true },
      { id: "s1", name: "Jerseys", categoryId: "c1", displayOrder: 1, isActive: true },
      { id: "s3", name: "Old Sub", categoryId: "c1", displayOrder: 3, isActive: false },
    ];
    const activeSubs = getActiveSubcategoriesForCategory(subcategories, "c1");
    expect(activeSubs.map((s) => s.name)).toEqual(["Jerseys", "Shorts"]);
    expect(getSubcategorySlug(activeSubs[0]!)).toBe("jerseys");
    expect(slugifyName("Kids Sports")).toBe("kids-sports");
  });
});
