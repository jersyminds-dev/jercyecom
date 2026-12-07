import { hasAdminSession } from "@/lib/admin-session";
import {
  CERTIFICATE_GALLERY_ID,
  readCertificateGallery,
} from "@/lib/certificate-gallery-server";
import { isCertificateShowcaseList } from "@/lib/client-validation";
import { getCertificateGalleryCollection } from "@/lib/mongodb";
import { MongoServerError } from "mongodb";
import type { CertificateShowcaseItem } from "@/lib/types";

export const runtime = "nodejs";

const MAX_GALLERY_BYTES = 14 * 1024 * 1024;

interface CertificateGalleryRequest {
  certificates: CertificateShowcaseItem[];
  revision: number;
}

function isCertificateGalleryRequest(value: unknown): value is CertificateGalleryRequest {
  return (
    typeof value === "object" &&
    value !== null &&
    "certificates" in value &&
    "revision" in value &&
    isCertificateShowcaseList(value.certificates) &&
    typeof value.revision === "number" &&
    Number.isInteger(value.revision) &&
    value.revision >= 0
  );
}

export async function GET() {
  try {
    return Response.json(await readCertificateGallery());
  } catch (error) {
    console.error("GET /api/certificates error:", error instanceof Error ? error.name : error);
    return Response.json({ error: "Could not load certificates." }, { status: 503 });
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
    return Response.json({ error: "Invalid certificate gallery request." }, { status: 400 });
  }

  if (!isCertificateGalleryRequest(body)) {
    return Response.json({ error: "The certificate gallery data is invalid." }, { status: 400 });
  }
  if (new TextEncoder().encode(JSON.stringify(body.certificates)).byteLength > MAX_GALLERY_BYTES) {
    return Response.json(
      { error: "The certificate gallery is too large. Reduce the number or size of uploaded images." },
      { status: 413 },
    );
  }

  try {
    const collection = await getCertificateGalleryCollection();
    const nextRevision = body.revision + 1;
    const result = await collection.updateOne(
      { _id: CERTIFICATE_GALLERY_ID, revision: body.revision },
      { $set: { certificates: body.certificates, revision: nextRevision } },
      { upsert: body.revision === 0 },
    );

    if (result.matchedCount === 1 || result.upsertedCount === 1) {
      return Response.json({ certificates: body.certificates, revision: nextRevision });
    }

    return Response.json(
      {
        ...(await readCertificateGallery()),
        error: "The certificate gallery changed in another session.",
      },
      { status: 409 },
    );
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      try {
        return Response.json(
          {
            ...(await readCertificateGallery()),
            error: "The certificate gallery changed in another session. Refresh and try again.",
          },
          { status: 409 },
        );
      } catch {
        // Fall through to the standard service error when the latest gallery cannot be read.
      }
    }
    console.error("PUT /api/certificates error:", error instanceof Error ? error.name : error);
    return Response.json({ error: "Could not save certificates." }, { status: 503 });
  }
}
