import { hasAdminSession } from "@/lib/admin-session";
import { readServerCatalog, writeServerCatalog } from "@/lib/catalog-server";
import { isCategoryActive, slugifyName, sortByDisplayOrder } from "@/lib/category-helpers";
import type { Category } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const activeOnly = url.searchParams.get("activeOnly") === "true";
    const { catalog, revision } = await readServerCatalog();

    const list = activeOnly
      ? sortByDisplayOrder(catalog.categories.filter(isCategoryActive))
      : sortByDisplayOrder(catalog.categories);

    return Response.json({ categories: list, total: list.length, revision });
  } catch (error) {
    console.error("GET /api/categories error:", error instanceof Error ? error.name : error);
    return Response.json({ error: "Could not load categories." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!(await hasAdminSession())) {
    return Response.json({ error: "Admin sign-in is required." }, { status: 401 });
  }

  let body: Partial<Category>;
  try {
    body = (await request.json()) as Partial<Category>;
  } catch {
    return Response.json({ error: "Invalid category request." }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name) {
    return Response.json({ error: "Category name is required." }, { status: 400 });
  }

  const slug = slugifyName(typeof body.slug === "string" && body.slug.trim() ? body.slug : name);
  if (!slug) {
    return Response.json({ error: "A valid category slug is required." }, { status: 400 });
  }

  const { catalog, revision } = await readServerCatalog();
  if (catalog.categories.some((c) => c.slug.toLowerCase() === slug.toLowerCase())) {
    return Response.json(
      { error: `A category with slug "${slug}" already exists.` },
      { status: 409 },
    );
  }

  const now = new Date().toISOString();
  const category: Category = {
    id: typeof body.id === "string" && body.id.trim() ? body.id.trim() : `cat-${Date.now().toString(36)}`,
    slug,
    name,
    description: typeof body.description === "string" ? body.description.trim() : "",
    image: typeof body.image === "string" ? body.image.trim() : "",
    ...(typeof body.imageAlt === "string" && body.imageAlt.trim()
      ? { imageAlt: body.imageAlt.trim() }
      : {}),
    displayOrder:
      typeof body.displayOrder === "number" && Number.isFinite(body.displayOrder)
        ? Math.floor(body.displayOrder)
        : catalog.categories.length + 1,
    isActive: body.isActive ?? true,
    ...(typeof body.seoTitle === "string" && body.seoTitle.trim()
      ? { seoTitle: body.seoTitle.trim() }
      : {}),
    ...(typeof body.seoDescription === "string" && body.seoDescription.trim()
      ? { seoDescription: body.seoDescription.trim() }
      : {}),
    ...(typeof body.seoKeywords === "string" && body.seoKeywords.trim()
      ? { seoKeywords: body.seoKeywords.trim() }
      : {}),
    createdAt: now,
    updatedAt: now,
  };

  const saved = await writeServerCatalog(
    { ...catalog, categories: [...catalog.categories, category] },
    revision,
  );
  if (!saved.ok) {
    return Response.json({ error: "Catalog changed concurrently. Try again." }, { status: 409 });
  }

  return Response.json({ category, revision: saved.revision }, { status: 201 });
}
