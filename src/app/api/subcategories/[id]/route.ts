import { hasAdminSession } from "@/lib/admin-session";
import { readServerCatalog, writeServerCatalog } from "@/lib/catalog-server";
import { getSubcategorySlug, slugifyName } from "@/lib/category-helpers";
import type { Subcategory } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const { catalog } = await readServerCatalog();
  const subcategory = catalog.subcategories.find((s) => s.id === id);
  if (!subcategory) return Response.json({ error: "Subcategory not found." }, { status: 404 });
  return Response.json({ subcategory });
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await hasAdminSession())) {
    return Response.json({ error: "Admin sign-in is required." }, { status: 401 });
  }
  const { id } = await context.params;

  let body: Partial<Subcategory>;
  try {
    body = (await request.json()) as Partial<Subcategory>;
  } catch {
    return Response.json({ error: "Invalid subcategory request." }, { status: 400 });
  }

  const { catalog, revision } = await readServerCatalog();
  const existing = catalog.subcategories.find((s) => s.id === id);
  if (!existing) return Response.json({ error: "Subcategory not found." }, { status: 404 });

  const name = typeof body.name === "string" ? body.name.trim() : existing.name;
  if (!name) return Response.json({ error: "Subcategory name is required." }, { status: 400 });

  const categoryId =
    typeof body.categoryId === "string" && body.categoryId.trim()
      ? body.categoryId.trim()
      : existing.categoryId;
  const parent = catalog.categories.find((c) => c.id === categoryId);
  if (!parent) return Response.json({ error: "Parent category does not exist." }, { status: 400 });

  const slug = slugifyName(
    typeof body.slug === "string" && body.slug.trim() ? body.slug : name,
  );
  if (!slug) return Response.json({ error: "A valid subcategory slug is required." }, { status: 400 });

  const siblings = catalog.subcategories.filter(
    (s) => s.categoryId === categoryId && s.id !== existing.id,
  );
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

  const updated: Subcategory = {
    ...existing,
    ...body,
    id: existing.id,
    name,
    slug,
    categoryId,
    updatedAt: new Date().toISOString(),
  };

  const saved = await writeServerCatalog(
    {
      ...catalog,
      subcategories: catalog.subcategories.map((s) => (s.id === existing.id ? updated : s)),
    },
    revision,
  );
  if (!saved.ok) {
    return Response.json({ error: "Catalog changed concurrently. Try again." }, { status: 409 });
  }

  return Response.json({ subcategory: updated, revision: saved.revision });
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
  const existing = catalog.subcategories.find((s) => s.id === id);
  if (!existing) return Response.json({ error: "Subcategory not found." }, { status: 404 });

  if (!cascade) {
    const assignedProducts = catalog.products.filter((p) => p.subcategoryId === existing.id);
    if (assignedProducts.length > 0) {
      return Response.json(
        {
          error: `Cannot delete "${existing.name}" because ${assignedProducts.length} product(s) are assigned to it. Reassign those products or deactivate the subcategory instead.`,
        },
        { status: 409 },
      );
    }
  }

  const saved = await writeServerCatalog(
    {
      ...catalog,
      subcategories: catalog.subcategories.filter((s) => s.id !== existing.id),
      products: catalog.products.map((p) => {
        if (p.subcategoryId !== existing.id) return p;
        const next = { ...p };
        delete next.subcategoryId;
        return next;
      }),
    },
    revision,
  );
  if (!saved.ok) {
    return Response.json({ error: "Catalog changed concurrently. Try again." }, { status: 409 });
  }

  return Response.json({ deleted: true, revision: saved.revision });
}
