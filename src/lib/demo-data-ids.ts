import type { CatalogSnapshot } from "./types";

export const DEMO_PRODUCT_IDS = new Set(
  [
    ...Array.from({ length: 29 }, (_, index) => `prd-${index + 1}`),
    "prod-admin-1796620740949",
    "prod-admin-1796618394869",
    "prod-admin-1796297327046",
  ],
);

export const DEMO_CATEGORY_IDS = new Set([
  "cat-cricket",
  "cat-football",
  "cat-basketball",
  "cat-volleyball",
  "cat-kabaddi",
  "cat-tshirts",
  "cat-track-pants",
  "cat-tracksuits",
  "cat-shorts",
  "cat-custom-teamwear",
]);

export const DEMO_ORDER_IDS = new Set(["JZ-DEMO01", "JZ-DEMO02", "JZ-DEMO03"]);
export const DEMO_CUSTOM_ORDER_IDS = new Set(["JZC-DEMO01"]);

export function removeDemoCatalogEntries(catalog: CatalogSnapshot): CatalogSnapshot {
  return {
    products: catalog.products.filter((product) => !DEMO_PRODUCT_IDS.has(product.id)),
    categories: catalog.categories.filter((category) => !DEMO_CATEGORY_IDS.has(category.id)),
    subcategories: catalog.subcategories.filter(
      (subcategory) => !DEMO_CATEGORY_IDS.has(subcategory.categoryId),
    ),
  };
}
