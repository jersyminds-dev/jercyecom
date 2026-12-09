import type { Metadata } from "next";
import { CategoryBrowsePage } from "@/components/pages/category-browse-page";
import { readServerCatalog } from "@/lib/catalog-server";
import { getSubcategorySlug, isCategoryActive, isSubcategoryActive } from "@/lib/category-helpers";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string; subcategory: string }>;
}): Promise<Metadata> {
  const { category: catSlug, subcategory: subSlug } = await params;
  try {
    const { catalog } = await readServerCatalog();
    const cat = catalog.categories.find((c) => c.slug === catSlug && isCategoryActive(c));
    const sub = cat
      ? catalog.subcategories.find(
          (s) =>
            s.categoryId === cat.id && isSubcategoryActive(s) && getSubcategorySlug(s) === subSlug,
        )
      : undefined;
    if (!cat || !sub) return { title: "Collection | JERSEYMINDS" };
    return {
      title: (sub.seoTitle || `${cat.name} ${sub.name} | JERSEYMINDS`).replace(
        /JERZCRAFT/gi,
        "JERSEYMINDS",
      ),
      description: sub.seoDescription || sub.description || cat.description,
      ...(sub.seoKeywords ? { keywords: sub.seoKeywords } : {}),
    };
  } catch {
    return { title: "Shop Collection | JERSEYMINDS" };
  }
}

export default async function DynamicSubcategoryPage({
  params,
}: {
  params: Promise<{ category: string; subcategory: string }>;
}) {
  const { category, subcategory } = await params;
  return <CategoryBrowsePage categorySlug={category} subcategorySlug={subcategory} />;
}
