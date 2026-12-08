import type { Product } from "@/lib/types";

type RecommendationCandidate = Pick<
  Product,
  "id" | "categorySlug" | "subcategoryId" | "tags" | "images"
>;

export function getSimilarProducts<T extends RecommendationCandidate>(
  product: T,
  products: T[],
): T[] {
  const productTags = new Set(
    (product.tags ?? []).map((tag) => tag.trim().toLowerCase()).filter(Boolean),
  );

  return products
    .filter((candidate) => candidate.id !== product.id && candidate.images.some(Boolean))
    .map((candidate) => {
      const candidateTags = new Set(
        (candidate.tags ?? []).map((tag) => tag.trim().toLowerCase()).filter(Boolean),
      );
      const sharedTagCount = [...candidateTags].filter((tag) => productTags.has(tag)).length;
      const sharesSubcategory =
        Boolean(product.subcategoryId) && candidate.subcategoryId === product.subcategoryId;
      const sharesCategory = candidate.categorySlug === product.categorySlug;
      const score = (sharesSubcategory ? 4 : 0) + (sharesCategory ? 3 : 0) + sharedTagCount * 2;

      return { product: candidate, score };
    })
    .filter(({ score }) => score > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, 4)
    .map(({ product: candidate }) => candidate);
}
