import { hasAdminSession } from "@/lib/admin-session";
import { readServerCatalog, writeServerCatalog } from "@/lib/catalog-server";
import {
  getSubcategorySlug,
  isCategoryActive,
  isSubcategoryActive,
  slugifyName,
  sortByDisplayOrder,
} from "@/lib/category-helpers";
import type { Subcategory } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const categoryId = (url.searchParams.get("categoryId") ?? "").trim();
    const activeOnly = url.searchParams.get("activeOnly") === "true";

    const { catalog, revision } = await readServerCatalog();
    const activeCategoryIds = new Set(
      catalog.categories.filter(isCategoryActive).map((c) => c.id),
    );

    let list = catalog.subcategories;
    if (categoryId) list = list.filter((s) => s.categoryId === categoryId);
    if (activeOnly) {
      list = list.filter(
        (s) => isSubcategoryActive(s) && activeCategoryIds.has(s.categoryId),
      );
    }

    return Response.json({
      subcategories: sortByDisplayOrder(list),
      total: list.length,
      revision,
    });
  } catch (error) {
    console.error("GET /api/subcategories error:", error instanceof Error ? error.name : error);
    return Response.json({ error: "Could not load subcategories." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!(await hasAdminSession())) {
    return Response.json({ error: "Admin sign-in is required." }, { status: 401 });
  }

  let body: Partial<Subcategory>;
  try {
    body = (await request.json()) as Partial<Subcategory>;
  } catch {
    return Response.json({ error: "Invalid subcategory request." }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const categoryId = typeof body.categoryId === "string" ? body.categoryId.trim() : "";
  if (!name) return Response.json({ error: "Subcategory name is required." }, { status: 400 });
  if (!categoryId) return Response.json({ error: "Parent category is required." }, { status: 400 });

  const { catalog, revision } = await readServerCatalog();
  const parent = catalog.categories.find((c) => c.id === categoryId);
  if (!parent) {
    return Response.json({ error: "Parent category does not exist." }, { status: 400 });
  }
  if (!isCategoryActive(parent)) {
    return Response.json(
      { error: `Cannot add subcategory because "${parent.name}" is inactive.` },
      { status: 400 },
    );
  }

  const slug = slugifyName(typeof body.slug === "string" && body.slug.trim() ? body.slug : name);
  if (!slug) return Response.json({ error: "A valid subcategory slug is required." }, { status: 400 });

  const siblings = catalog.subcategories.filter((s) => s.categoryId === categoryId);
  if (siblings.some((s) => s.name.trim().toLowerCase() === name.toLowerCase())) {
    return Response.json(
      { error: `Subcategory "${name}" already exists under ${parent.name}.` },
      { status: 409 },
    );
  }
  if (siblings.some((s) => getSubcategorySlug(s).toLowerCase() === slug.toLowerCase())) {
    return Response.json(
      { error: `Subcategory slug "${slug}" already exists under ${parent.name}.` },
      { status: 409 },
    );
  }

  const now = new Date().toISOString();
  const subcategory: Subcategory = {
    id:
      typeof body.id === "string" && body.id.trim()
        ? body.id.trim()
        : `sub-${Date.now().toString(36)}`,
    name,
    slug,
    categoryId,
    ...(typeof body.menuGroup === "string" && body.menuGroup.trim()
      ? { menuGroup: body.menuGroup.trim() }
      : {}),
    ...(typeof body.description === "string" && body.description.trim()
      ? { description: body.description.trim() }
      : {}),
    ...(typeof body.image === "string" && body.image.trim() ? { image: body.image.trim() } : {}),
    ...(typeof body.imageAlt === "string" && body.imageAlt.trim()
      ? { imageAlt: body.imageAlt.trim() }
      : {}),
    displayOrder:
      typeof body.displayOrder === "number" && Number.isFinite(body.displayOrder)
        ? Math.floor(body.displayOrder)
        : siblings.length + 1,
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
    { ...catalog, subcategories: [...catalog.subcategories, subcategory] },
    revision,
  );
  if (!saved.ok) {
    return Response.json({ error: "Catalog changed concurrently. Try again." }, { status: 409 });
  }

  return Response.json({ subcategory, revision: saved.revision }, { status: 201 });
}
