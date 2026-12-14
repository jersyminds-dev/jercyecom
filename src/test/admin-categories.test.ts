import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getHomepageCategories } from "@/lib/category-helpers";
import {
  deleteCategory,
  deleteProduct,
  deleteSubcategory,
  getUniqueCategories,
  saveCategory,
  saveCategorySubcategoryGroups,
  saveCategorySubcategories,
  saveProduct,
  saveSubcategory,
  useStore,
} from "@/lib/store";
import type { Category, Product, Subcategory } from "@/lib/types";

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      if (!init?.method || init.method === "GET") {
        return Response.json({ catalog: null, revision: 0 });
      }
      const request = JSON.parse(String(init.body)) as {
        catalog?: { products: Product[]; categories: Category[]; subcategories: Subcategory[] };
        revision?: number;
      };
      return Response.json({
        catalog: request.catalog,
        revision: (request.revision ?? 0) + 1,
      });
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("admin subcategories", () => {
  it("uses active categories by default and respects an explicit homepage selection", () => {
    const categories: Category[] = [
      {
        id: "cat-home-men",
        slug: "men",
        name: "Men",
        description: "",
        image: "",
        displayOrder: 2,
      },
      {
        id: "cat-home-women",
        slug: "women",
        name: "Women",
        description: "",
        image: "",
        displayOrder: 1,
      },
      {
        id: "cat-home-hidden",
        slug: "hidden",
        name: "Hidden",
        description: "",
        image: "",
        isActive: false,
        displayOrder: 0,
      },
    ];

    expect(getHomepageCategories(categories).map((category) => category.id)).toEqual([
      "cat-home-women",
      "cat-home-men",
    ]);
    expect(getHomepageCategories(categories, ["cat-home-men"]).map((category) => category.id)).toEqual([
      "cat-home-men",
    ]);
    expect(getHomepageCategories(categories, [])).toEqual([]);
  });

  it("shows a category slug only once in storefront listings", () => {
    const category: Category = {
      id: "cat-unique-category",
      slug: "men",
      name: "Men",
      description: "",
      image: "",
    };

    expect(
      getUniqueCategories([
        category,
        { ...category, id: "cat-duplicate-category" },
        { ...category, id: "cat-another-category", slug: "women", name: "Women" },
      ]).map((item) => item.id),
    ).toEqual(["cat-unique-category", "cat-another-category"]);
  });

  it("shows only selected active homepage categories in display order", () => {
    const categories: Category[] = [
      {
        id: "cat-women-home",
        slug: "women-home",
        name: "Women",
        description: "",
        image: "",
        displayOrder: 2,
      },
      {
        id: "cat-men-home",
        slug: "men-home",
        name: "Men",
        description: "",
        image: "",
        displayOrder: 1,
      },
      {
        id: "cat-inactive-home",
        slug: "inactive-home",
        name: "Inactive",
        description: "",
        image: "",
        displayOrder: 0,
        isActive: false,
      },
    ];

    expect(getHomepageCategories(categories).map((category) => category.id)).toEqual([
      "cat-men-home",
      "cat-women-home",
    ]);
    expect(
      getHomepageCategories(categories, ["cat-women-home"]).map((category) => category.id),
    ).toEqual(["cat-women-home"]);
    expect(getHomepageCategories(categories, [])).toEqual([]);
  });

  it("prevents creating a second category with the same slug", async () => {
    const category: Category = {
      id: "cat-duplicate-guard",
      slug: "",
      name: "Unique Duplicate Guard",
      description: "",
      image: "",
    };
    await saveCategory(category);

    try {
      await expect(saveCategory({ ...category, id: "cat-duplicate-guard-second" })).rejects.toThrow(
        "A category with this name already exists.",
      );
    } finally {
      await deleteCategory(category.id);
    }
  });

  it("saves a subcategory under its category and prevents deleting that category", async () => {
    const category: Category = {
      id: "cat-test-subcategory",
      slug: "",
      name: "Test Category",
      description: "Test category",
      image: "/test.jpg",
    };
    const subcategory: Subcategory = {
      id: "subcat-test-subcategory",
      name: "  Test Subcategory  ",
      categoryId: category.id,
    };
    await saveCategory(category);

    try {
      await saveSubcategory(subcategory);
      const saved = JSON.parse(
        window.localStorage.getItem("jerzova_subcategories") ?? "[]",
      ) as Subcategory[];

      expect(saved).toContainEqual({ ...subcategory, name: "Test Subcategory" });
      await expect(deleteCategory(category.id)).rejects.toThrow(
        "This category has subcategories assigned.",
      );
    } finally {
      await deleteSubcategory(subcategory.id);
      await deleteCategory(category.id);
    }
  });

  it("cascade deletes a category and its subcategories when cascade is enabled", async () => {
    const category: Category = {
      id: "cat-test-cascade",
      slug: "",
      name: "Cascade Category",
      description: "Test cascade delete",
      image: "/test.jpg",
    };
    const subcategory: Subcategory = {
      id: "subcat-test-cascade",
      name: "Cascade Subcategory",
      categoryId: category.id,
    };
    await saveCategory(category);
    await saveSubcategory(subcategory);

    await deleteCategory(category.id, { cascade: true });

    const savedCategories = JSON.parse(
      window.localStorage.getItem("jerzova_categories") ?? "[]",
    ) as Category[];
    const savedSubcategories = JSON.parse(
      window.localStorage.getItem("jerzova_subcategories") ?? "[]",
    ) as Subcategory[];

    expect(savedCategories.some((item) => item.id === category.id)).toBe(false);
    expect(savedSubcategories.some((item) => item.id === subcategory.id)).toBe(false);
  });

  describe("cross-tab catalog updates", () => {
    it("refreshes the shared product list when another tab updates local storage", () => {
      const storageKey = "jerzova_products";
      const previousValue = window.localStorage.getItem(storageKey);
      const storedProducts = JSON.parse(previousValue ?? "[]") as Product[];
      const testProduct = {
        ...storedProducts[0]!,
        id: "prd-cross-tab-test",
        slug: "cross-tab-test",
      };
      const updatedValue = JSON.stringify([...storedProducts, testProduct]);
      const { result } = renderHook(() => useStore());

      try {
        act(() => {
          window.localStorage.setItem(storageKey, updatedValue);
          window.dispatchEvent(
            new StorageEvent("storage", {
              key: storageKey,
              newValue: updatedValue,
              storageArea: window.localStorage,
            }),
          );
        });

        expect(result.current.products.some((product) => product.id === testProduct.id)).toBe(true);
      } finally {
        act(() => {
          if (previousValue === null) window.localStorage.removeItem(storageKey);
          else window.localStorage.setItem(storageKey, previousValue);
          window.dispatchEvent(
            new StorageEvent("storage", {
              key: storageKey,
              newValue: previousValue,
              storageArea: window.localStorage,
            }),
          );
        });
      }
    });
  });

  it("assigns products to matching subcategories and clears assignments when deleted", async () => {
    const category: Category = {
      id: "cat-test-product-subcategory",
      slug: "",
      name: "Product Test Category",
      description: "Test category",
      image: "/test.jpg",
    };
    const subcategory: Subcategory = {
      id: "subcat-test-product-subcategory",
      name: "Product Test Subcategory",
      categoryId: category.id,
    };
    const product: Product = {
      id: "prd-test-subcategory",
      slug: "",
      name: "Test product",
      categorySlug: "product-test-category",
      subcategoryId: subcategory.id,
      price: 10,
      images: ["/test.jpg"],
      description: "Test product",
      sizes: ["M"],
      colors: ["Black"],
      badges: [],
    };
    const secondProduct: Product = {
      ...product,
      id: "prd-test-subcategory-second",
      name: "Second test product",
    };
    await saveCategory(category);
    await saveSubcategory(subcategory);

    try {
      await expect(saveProduct({ ...product, categorySlug: "football" })).rejects.toThrow(
        "Choose a subcategory that belongs to the selected category.",
      );
      await saveProduct(product);
      await saveProduct(secondProduct);
      let savedProducts = JSON.parse(
        window.localStorage.getItem("jerzova_products") ?? "[]",
      ) as Product[];
      expect(
        savedProducts
          .filter((item) => [product.id, secondProduct.id].includes(item.id))
          .map((item) => item.subcategoryId),
      ).toEqual([subcategory.id, subcategory.id]);

      await deleteSubcategory(subcategory.id);

      savedProducts = JSON.parse(
        window.localStorage.getItem("jerzova_products") ?? "[]",
      ) as Product[];
      expect(
        savedProducts
          .filter((item) => [product.id, secondProduct.id].includes(item.id))
          .every((item) => item.subcategoryId === undefined),
      ).toBe(true);
    } finally {
      await deleteProduct(product.id);
      await deleteProduct(secondProduct.id);
      await deleteSubcategory(subcategory.id);
      await deleteCategory(category.id);
    }
  });

  it("reconciles subcategories submitted with a category form", async () => {
    const category: Category = {
      id: "cat-test-category-form",
      slug: "",
      name: "Category Form Test",
      description: "Test category",
      image: "/test.jpg",
    };
    await saveCategory(category);

    try {
      await saveCategorySubcategoryGroups(category.id, [
        { names: [" Tops ", "Shorts"], menuGroup: "Clothing" },
        { names: ["New Releases"], menuGroup: "Trending" },
      ]);
      let saved = JSON.parse(
        window.localStorage.getItem("jerzova_subcategories") ?? "[]",
      ) as Subcategory[];
      const savedForCategory = saved.filter((item) => item.categoryId === category.id);
      expect(savedForCategory.map((item) => [item.name, item.menuGroup])).toEqual([
        ["Tops", "Clothing"],
        ["Shorts", "Clothing"],
        ["New Releases", "Trending"],
      ]);

      await saveCategorySubcategoryGroups(category.id, [
        { names: ["Tops", "Shorts", "Tracksuits"], menuGroup: "Clothing" },
        { names: ["New Releases"], menuGroup: "Trending" },
      ]);
      saved = JSON.parse(
        window.localStorage.getItem("jerzova_subcategories") ?? "[]",
      ) as Subcategory[];
      const savedWithAdditionalSubcategory = saved.filter(
        (item) => item.categoryId === category.id,
      );
      expect(savedWithAdditionalSubcategory.map((item) => [item.name, item.menuGroup])).toEqual([
        ["Tops", "Clothing"],
        ["Shorts", "Clothing"],
        ["Tracksuits", "Clothing"],
        ["New Releases", "Trending"],
      ]);

      await expect(saveCategorySubcategories(category.id, ["Tops", "tops"])).rejects.toThrow(
        "Subcategory names must be unique within a category.",
      );
      await saveCategorySubcategories(category.id, ["Training Tops"]);
      saved = JSON.parse(
        window.localStorage.getItem("jerzova_subcategories") ?? "[]",
      ) as Subcategory[];
      expect(
        saved.filter((item) => item.categoryId === category.id).map((item) => item.name),
      ).toEqual(["Training Tops"]);
    } finally {
      const saved = JSON.parse(
        window.localStorage.getItem("jerzova_subcategories") ?? "[]",
      ) as Subcategory[];
      for (const item of saved.filter((subcategory) => subcategory.categoryId === category.id)) {
        await deleteSubcategory(item.id);
      }
      await deleteCategory(category.id);
    }
  });
});
