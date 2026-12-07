import { hasAdminSession } from "@/lib/admin-session";
import {
  CATALOGUE_GALLERY_ID,
  catalogueMetadata,
  readCatalogueGallery,
} from "@/lib/catalogue-gallery-server";
import { isCatalogueList } from "@/lib/catalogue-validation";
import { getCatalogueGalleryCollection, getCataloguePdfsBucket } from "@/lib/mongodb";
import { MongoServerError, ObjectId } from "mongodb";
import type { CatalogueItem } from "@/lib/types";

export const runtime = "nodejs";

const MAX_GALLERY_BYTES = 14 * 1024 * 1024;

interface CatalogueGalleryRequest {
  catalogues: CatalogueItem[];
  revision: number;
}

function isCatalogueGalleryRequest(value: unknown): value is CatalogueGalleryRequest {
  return (
    typeof value === "object" &&
    value !== null &&
    "catalogues" in value &&
    "revision" in value &&
    isCatalogueList(value.catalogues) &&
    typeof value.revision === "number" &&
    Number.isInteger(value.revision) &&
    value.revision >= 0
  );
}

export async function GET(request: Request) {
  try {
    const gallery = await readCatalogueGallery();
    const includePdfData = new URL(request.url).searchParams.get("includePdfData") === "true";
    return Response.json({
      catalogues:
        includePdfData && (await hasAdminSession())
          ? gallery.catalogues
          : catalogueMetadata(gallery.catalogues),
      revision: gallery.revision,
    });
  } catch (error) {
    console.error("GET /api/catalogues error:", error instanceof Error ? error.name : error);
    return Response.json({ error: "Could not load catalogues." }, { status: 503 });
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
    return Response.json({ error: "Invalid catalogue gallery request." }, { status: 400 });
  }

  if (!isCatalogueGalleryRequest(body)) {
    return Response.json({ error: "The catalogue gallery data is invalid." }, { status: 400 });
  }
  if (new TextEncoder().encode(JSON.stringify(body.catalogues)).byteLength > MAX_GALLERY_BYTES) {
    return Response.json(
      { error: "The catalogue gallery is too large. Upload smaller PDF files." },
      { status: 413 },
    );
  }

  try {
    const collection = await getCatalogueGalleryCollection();
    const existing = await collection.findOne({ _id: CATALOGUE_GALLERY_ID });
    const nextRevision = body.revision + 1;
    const result = await collection.updateOne(
      { _id: CATALOGUE_GALLERY_ID, revision: body.revision },
      { $set: { catalogues: body.catalogues, revision: nextRevision } },
      { upsert: body.revision === 0 },
    );

    if (result.matchedCount === 1 || result.upsertedCount === 1) {
      const retainedFileIds = new Set(
        body.catalogues.flatMap((catalogue) => (catalogue.pdfFileId ? [catalogue.pdfFileId] : [])),
      );
      const replacedFileIds = [
        ...new Set(
          (existing?.catalogues ?? []).flatMap((catalogue) =>
            catalogue.pdfFileId && !retainedFileIds.has(catalogue.pdfFileId)
              ? [catalogue.pdfFileId]
              : [],
          ),
        ),
      ];
      if (replacedFileIds.length > 0) {
        try {
          const bucket = await getCataloguePdfsBucket();
          for (const fileId of replacedFileIds) await bucket.delete(new ObjectId(fileId));
        } catch (error) {
          console.error(
            "Could not remove replaced catalogue PDFs:",
            error instanceof Error ? error.name : error,
          );
        }
      }
      return Response.json({
        catalogues: body.catalogues,
        revision: nextRevision,
      });
    }

    const latest = await readCatalogueGallery();
    return Response.json(
      {
        catalogues: latest.catalogues,
        revision: latest.revision,
        error: "The catalogue gallery changed in another session.",
      },
      { status: 409 },
    );
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      try {
        const latest = await readCatalogueGallery();
        return Response.json(
          {
            catalogues: latest.catalogues,
            revision: latest.revision,
            error: "The catalogue gallery changed in another session. Refresh and try again.",
          },
          { status: 409 },
        );
      } catch {
        // Fall through to the standard service error when the latest gallery cannot be read.
      }
    }
    console.error("PUT /api/catalogues error:", error instanceof Error ? error.name : error);
    return Response.json({ error: "Could not save catalogues." }, { status: 503 });
  }
}
