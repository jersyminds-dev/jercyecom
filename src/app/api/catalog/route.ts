import { hasAdminSession } from "@/lib/admin-session";
import { isCatalogSnapshot } from "@/lib/catalog-validation";
import { getCatalogCollection } from "@/lib/mongodb";
import type { CatalogSnapshot } from "@/lib/types";
import { MongoServerError } from "mongodb";

export const runtime = "nodejs";

const CATALOG_ID = "store-catalog";
const MAX_CATALOG_BYTES = 14 * 1024 * 1024;

interface CatalogRequest {
  catalog: CatalogSnapshot;
  revision: number;
}

function isCatalogRequest(value: unknown): value is CatalogRequest {
  return (
    typeof value === "object" &&
    value !== null &&
    "catalog" in value &&
    "revision" in value &&
    isCatalogSnapshot(value.catalog) &&
    typeof value.revision === "number" &&
    Number.isInteger(value.revision) &&
    value.revision >= 0
  );
}

export async function GET() {
  try {
    const collection = await getCatalogCollection();
    const document = await collection.findOne({ _id: CATALOG_ID });
    return Response.json({
      catalog: document
        ? {
            products: document.products,
            categories: document.categories,
            subcategories: document.subcategories,
          }
        : null,
      revision: document?.revision ?? 0,
    });
  } catch (error) {
    console.error(
      "Could not read the MongoDB catalog.",
      error instanceof Error ? error.name : "Unknown error",
    );
    return Response.json({ error: "Could not load the catalog from MongoDB." }, { status: 503 });
  }
}

export async function PUT(request: Request) {
  if (!(await hasAdminSession())) {
    return Response.json({ error: "Admin sign-in is required." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid catalog request." }, { status: 400 });
  }

  if (!isCatalogRequest(body)) {
    return Response.json({ error: "The catalog data is invalid." }, { status: 400 });
  }
  if (new TextEncoder().encode(JSON.stringify(body.catalog)).byteLength > MAX_CATALOG_BYTES) {
    return Response.json(
      { error: "The catalog is too large to store. Reduce the number or size of uploaded images." },
      { status: 413 },
    );
  }

  const nextRevision = body.revision + 1;
  try {
    const collection = await getCatalogCollection();
    const result = await collection.updateOne(
      { _id: CATALOG_ID, revision: body.revision },
      {
        $set: {
          ...body.catalog,
          revision: nextRevision,
        },
      },
      { upsert: body.revision === 0 },
    );

    if (result.matchedCount === 1 || result.upsertedCount === 1) {
      return Response.json({ catalog: body.catalog, revision: nextRevision });
    }

    return await conflictResponse(collection);
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      const collection = await getCatalogCollection();
      return await conflictResponse(collection);
    }
    console.error(
      "Could not save the MongoDB catalog.",
      error instanceof Error ? error.name : "Unknown error",
    );
    return Response.json({ error: "Could not save the catalog to MongoDB." }, { status: 503 });
  }
}

async function conflictResponse(
  collection: Awaited<ReturnType<typeof getCatalogCollection>>,
): Promise<Response> {
  const document = await collection.findOne({ _id: CATALOG_ID });
  return Response.json(
    {
      error: "The catalog changed in another session. Your view has been refreshed; try again.",
      catalog: document
        ? {
            products: document.products,
            categories: document.categories,
            subcategories: document.subcategories,
          }
        : null,
      revision: document?.revision ?? 0,
    },
    { status: 409 },
  );
}
