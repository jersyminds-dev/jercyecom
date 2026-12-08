import { describe, expect, it } from "vitest";
import { getSimilarProducts } from "@/lib/product-recommendations";

const currentProduct = {
  id: "jersey-current",
  categorySlug: "sportswear",
  subcategoryId: "cricket",
  tags: ["Jersey", "teamwear"],
  images: ["/current.webp"],
};

describe("product recommendations", () => {
  it("ranks matching subcategories and categories before shared-tag products", () => {
    const sameSubcategory = {
      ...currentProduct,
      id: "jersey-cricket",
    };
    const sameCategory = {
      ...currentProduct,
      id: "sportswear-other",
      subcategoryId: "training",
      tags: [],
    };
    const matchingTag = {
      ...currentProduct,
      id: "jersey-other-category",
      categorySlug: "teamwear",
      subcategoryId: "custom-kits",
      tags: ["jersey"],
    };
    const unrelated = {
      ...currentProduct,
      id: "unrelated",
      categorySlug: "accessories",
      subcategoryId: "bags",
      tags: ["backpack"],
    };
    const noImage = {
      ...currentProduct,
      id: "no-image",
      images: [],
    };

    expect(
      getSimilarProducts(currentProduct, [
        unrelated,
        matchingTag,
        sameCategory,
        noImage,
        sameSubcategory,
        currentProduct,
      ]),
    ).toEqual([sameSubcategory, sameCategory, matchingTag]);
  });

  it("returns at most four products with a similarity match", () => {
    const candidates = Array.from({ length: 6 }, (_, index) => ({
      ...currentProduct,
      id: `related-${index}`,
    }));

    expect(getSimilarProducts(currentProduct, candidates)).toHaveLength(4);
  });
});
