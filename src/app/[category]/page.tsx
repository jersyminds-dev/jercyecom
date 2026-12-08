import type { Metadata } from "next";
import { CategoryBrowsePage } from "@/components/pages/category-browse-page";
import { readServerCatalog } from "@/lib/catalog-server";
import { isCategoryActive } from "@/lib/category-helpers";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category: slug } = await params;
  try {
    const { catalog } = await readServerCatalog();
    const cat = catalog.categories.find((c) => c.slug === slug && isCategoryActive(c));
    if (!cat) return { title: "Category | Jersey Minds" };
    return {
      title: cat.seoTitle || `${cat.name} | Jersey Minds`,
      description: cat.seoDescription || cat.description,
      ...(cat.seoKeywords ? { keywords: cat.seoKeywords } : {}),
    };
  } catch {
    return { title: "Shop Category | Jersey Minds" };
  }
}

export default async function DynamicCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  return <CategoryBrowsePage categorySlug={category} />;
}
