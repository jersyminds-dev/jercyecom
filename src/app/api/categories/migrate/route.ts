import { hasAdminSession } from "@/lib/admin-session";
import { readServerCatalog, writeServerCatalog } from "@/lib/catalog-server";
import { buildMigratedCatalog } from "@/lib/category-helpers";

export const runtime = "nodejs";

export async function POST() {
  if (!(await hasAdminSession())) {
    return Response.json({ error: "Admin sign-in is required." }, { status: 401 });
  }

  try {
    const { catalog, revision } = await readServerCatalog();
    const migrated = buildMigratedCatalog(
      catalog.categories,
      catalog.subcategories,
      catalog.products,
    );

    const saved = await writeServerCatalog(migrated, revision);
    if (!saved.ok) {
      return Response.json({ error: "Catalog changed concurrently. Try again." }, { status: 409 });
    }

    return Response.json({
      catalog: migrated,
      revision: saved.revision,
    });
  } catch (error) {
    console.error("POST /api/categories/migrate error:", error instanceof Error ? error.name : error);
    return Response.json({ error: "Could not migrate categories." }, { status: 503 });
  }
}
