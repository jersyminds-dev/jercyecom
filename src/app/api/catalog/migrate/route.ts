import { hasAdminSession } from "@/lib/admin-session";
import { isCatalogSnapshot, mergeCatalogById } from "@/lib/catalog-validation";
import { getCatalogCollection } from "@/lib/mongodb";
import type { CatalogSnapshot } from "@/lib/types";
import { removeDemoCatalogEntries } from "@/lib/demo-data-ids";
import { MongoServerError } from "mongodb";

export const runtime = "nodejs";

const CATALOG_ID = "store-catalog";
const MAX_CATALOG_BYTES = 14 * 1024 * 1024;
const EMPTY_CATALOG: CatalogSnapshot = {
  categories: [],
  products: [],
  subcategories: [],
};

export async function POST(request: Request) {
  if (!(await hasAdminSession())) {
    return Response.json({ error: "Admin sign-in is required." }, { status: 401 });
  }

  let legacyCatalog: unknown;
  try {
    legacyCatalog = await request.json();
  } catch {
    return Response.json({ error: "Invalid catalog migration request." }, { status: 400 });
  }

  if (!isCatalogSnapshot(legacyCatalog)) {
    return Response.json({ error: "The legacy catalog data is invalid." }, { status: 400 });
  }
  if (new TextEncoder().encode(JSON.stringify(legacyCatalog)).byteLength > MAX_CATALOG_BYTES) {
    return Response.json(
      {
        error:
          "The legacy catalog is too large to migrate. Reduce the number or size of uploaded images.",
      },
      { status: 413 },
    );
  }

  try {
    const collection = await getCatalogCollection();
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const existing = await collection.findOne({ _id: CATALOG_ID });
      const cleanLegacyCatalog = removeDemoCatalogEntries(legacyCatalog);
      const cleanExistingCatalog = existing
        ? removeDemoCatalogEntries({
            categories: existing.categories,
            products: existing.products,
            subcategories: existing.subcategories,
          })
        : EMPTY_CATALOG;
      const catalog = mergeCatalogById(
        cleanExistingCatalog,
        cleanLegacyCatalog,
      );
      const revision = existing?.revision ?? 0;
      try {
        const result = await collection.updateOne(
          { _id: CATALOG_ID, revision },
          { $set: { ...catalog, revision: revision + 1 } },
          { upsert: !existing },
        );
        if (result.matchedCount === 1 || result.upsertedCount === 1) {
          return Response.json({ catalog, revision: revision + 1 });
        }
      } catch (error) {
        if (!(error instanceof MongoServerError) || error.code !== 11000) throw error;
      }
    }

    return Response.json(
      { error: "The catalog changed repeatedly during migration. Please retry." },
      { status: 409 },
    );
  } catch (error) {
    console.error(
      "Could not migrate the legacy catalog to MongoDB.",
      error instanceof Error ? error.name : "Unknown error",
    );
    return Response.json({ error: "Could not migrate the catalog to MongoDB." }, { status: 503 });
  }
}
