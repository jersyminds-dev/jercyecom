import { readServerCatalog } from "@/lib/catalog-server";
import {
  isCategoryActive,
  isSubcategoryActive,
  sortByDisplayOrder,
} from "@/lib/category-helpers";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ categoryId: string }> },
) {
  try {
    const { categoryId } = await context.params;
    const { catalog } = await readServerCatalog();

    const category = catalog.categories.find(
      (c) => c.id === categoryId || c.slug === categoryId,
    );
    if (!category) {
      return Response.json({ error: "Category not found." }, { status: 404 });
    }
    if (!isCategoryActive(category)) {
      return Response.json({ subcategories: [], categoryInactive: true });
    }

    const subcategories = sortByDisplayOrder(
      catalog.subcategories.filter(
        (s) => s.categoryId === category.id && isSubcategoryActive(s),
      ),
    );
    return Response.json({ subcategories });
  } catch (error) {
    console.error(
      "GET /api/subcategories/category/[categoryId] error:",
      error instanceof Error ? error.name : error,
    );
    return Response.json({ error: "Could not load subcategories." }, { status: 503 });
  }
}
