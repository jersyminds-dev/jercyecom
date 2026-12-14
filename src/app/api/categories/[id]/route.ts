import { hasAdminSession } from "@/lib/admin-session";
import { readServerCatalog, writeServerCatalog } from "@/lib/catalog-server";
import { slugifyName } from "@/lib/category-helpers";
import type { Category } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const { catalog } = await readServerCatalog();
  const category = catalog.categories.find((c) => c.id === id || c.slug === id);
  if (!category) return Response.json({ error: "Category not found." }, { status: 404 });
  return Response.json({ category });
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await hasAdminSession())) {
    return Response.json({ error: "Admin sign-in is required." }, { status: 401 });
  }
  const { id } = await context.params;

  let body: Partial<Category>;
  try {
    body = (await request.json()) as Partial<Category>;
  } catch {
    return Response.json({ error: "Invalid category request." }, { status: 400 });
  }

  const { catalog, revision } = await readServerCatalog();
  const existing = catalog.categories.find((c) => c.id === id);
  if (!existing) return Response.json({ error: "Category not found." }, { status: 404 });

  const name = typeof body.name === "string" ? body.name.trim() : existing.name;
  if (!name) return Response.json({ error: "Category name is required." }, { status: 400 });

  const slug = slugifyName(
    typeof body.slug === "string" && body.slug.trim() ? body.slug : name,
  );
  if (!slug) return Response.json({ error: "A valid category slug is required." }, { status: 400 });

  if (
    catalog.categories.some(
      (c) => c.id !== existing.id && c.slug.toLowerCase() === slug.toLowerCase(),
    )
  ) {
    return Response.json(
      { error: `Another category already uses slug "${slug}".` },
      { status: 409 },
    );
  }

  const updated: Category = {
    ...existing,
    ...body,
    id: existing.id,
    name,
    slug,
    description:
      typeof body.description === "string" ? body.description.trim() : existing.description,
    image: typeof body.image === "string" ? body.image.trim() : existing.image,
    updatedAt: new Date().toISOString(),
  };

  const nextProducts =
    existing.slug !== slug
      ? catalog.products.map((p) =>
          p.categorySlug === existing.slug || p.categoryId === existing.id
            ? { ...p, categorySlug: slug, categoryId: existing.id }
            : p,
        )
      : catalog.products;

  const saved = await writeServerCatalog(
    {
      ...catalog,
      products: nextProducts,
      categories: catalog.categories.map((c) => (c.id === existing.id ? updated : c)),
    },
    revision,
  );
  if (!saved.ok) {
    return Response.json({ error: "Catalog changed concurrently. Try again." }, { status: 409 });
  }

  return Response.json({ category: updated, revision: saved.revision });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await hasAdminSession())) {
    return Response.json({ error: "Admin sign-in is required." }, { status: 401 });
  }
  const { id } = await context.params;
  const cascade = new URL(request.url).searchParams.get("cascade") === "true";
  const { catalog, revision } = await readServerCatalog();
  const existing = catalog.categories.find((c) => c.id === id);
  if (!existing) return Response.json({ error: "Category not found." }, { status: 404 });
  const removedSubcategoryIds = new Set(
    catalog.subcategories
      .filter((subcategory) => subcategory.categoryId === existing.id)
      .map((subcategory) => subcategory.id),
  );

  if (!cascade) {
    const assignedProducts = catalog.products.filter(
      (product) =>
        product.categoryId === existing.id ||
        product.categorySlug === existing.slug ||
        (product.subcategoryId !== undefined && removedSubcategoryIds.has(product.subcategoryId)),
    );
    if (assignedProducts.length > 0) {
      return Response.json(
        {
          error: `Cannot delete "${existing.name}" because ${assignedProducts.length} product(s) are assigned to it. Reassign or deactivate instead.`,
        },
        { status: 409 },
      );
    }

    const assignedSubcategories = catalog.subcategories.filter(
      (s) => s.categoryId === existing.id,
    );
    if (assignedSubcategories.length > 0) {
      return Response.json(
        {
          error: `Cannot delete "${existing.name}" because it still has ${assignedSubcategories.length} subcategory(s). Delete or move them first.`,
        },
        { status: 409 },
      );
    }
  }

  const saved = await writeServerCatalog(
    {
      ...catalog,
      categories: catalog.categories.filter((c) => c.id !== existing.id),
      subcategories: catalog.subcategories.filter(
        (subcategory) => !removedSubcategoryIds.has(subcategory.id),
      ),
      products: catalog.products.filter(
        (product) =>
          product.categoryId !== existing.id &&
          product.categorySlug !== existing.slug &&
          (product.subcategoryId === undefined ||
            !removedSubcategoryIds.has(product.subcategoryId)),
      ),
    },
    revision,
  );
  if (!saved.ok) {
    return Response.json({ error: "Catalog changed concurrently. Try again." }, { status: 409 });
  }

  return Response.json({ deleted: true, revision: saved.revision });
}
