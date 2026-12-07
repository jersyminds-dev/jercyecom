import { hasAdminSession } from "@/lib/admin-session";
import { CLIENT_GALLERY_ID, readClientGallery } from "@/lib/client-gallery-server";
import { isClientShowcaseList } from "@/lib/client-validation";
import { getClientGalleryCollection } from "@/lib/mongodb";
import { MongoServerError } from "mongodb";
import type { ClientShowcaseItem } from "@/lib/types";

export const runtime = "nodejs";

const MAX_GALLERY_BYTES = 14 * 1024 * 1024;

interface ClientGalleryRequest {
  clients: ClientShowcaseItem[];
  revision: number;
}

function isClientGalleryRequest(value: unknown): value is ClientGalleryRequest {
  return (
    typeof value === "object" &&
    value !== null &&
    "clients" in value &&
    "revision" in value &&
    isClientShowcaseList(value.clients) &&
    typeof value.revision === "number" &&
    Number.isInteger(value.revision) &&
    value.revision >= 0
  );
}

export async function GET() {
  try {
    return Response.json(await readClientGallery());
  } catch (error) {
    console.error("GET /api/clients error:", error instanceof Error ? error.name : error);
    return Response.json({ error: "Could not load client gallery." }, { status: 503 });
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
    return Response.json({ error: "Invalid client gallery request." }, { status: 400 });
  }

  if (!isClientGalleryRequest(body)) {
    return Response.json({ error: "The client gallery data is invalid." }, { status: 400 });
  }
  if (new TextEncoder().encode(JSON.stringify(body.clients)).byteLength > MAX_GALLERY_BYTES) {
    return Response.json(
      { error: "The client gallery is too large. Reduce the number or size of uploaded images." },
      { status: 413 },
    );
  }

  try {
    const collection = await getClientGalleryCollection();
    const nextRevision = body.revision + 1;
    const result = await collection.updateOne(
      { _id: CLIENT_GALLERY_ID, revision: body.revision },
      { $set: { clients: body.clients, revision: nextRevision } },
      { upsert: body.revision === 0 },
    );

    if (result.matchedCount === 1 || result.upsertedCount === 1) {
      return Response.json({ clients: body.clients, revision: nextRevision });
    }

    return Response.json(
      { ...(await readClientGallery()), error: "The client gallery changed in another session." },
      { status: 409 },
    );
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      try {
        return Response.json(
          {
            ...(await readClientGallery()),
            error: "The client gallery changed in another session. Refresh and try again.",
          },
          { status: 409 },
        );
      } catch {
        // Fall through to the standard service error when the latest gallery cannot be read.
      }
    }
    console.error("PUT /api/clients error:", error instanceof Error ? error.name : error);
    return Response.json({ error: "Could not save client gallery." }, { status: 503 });
  }
}
