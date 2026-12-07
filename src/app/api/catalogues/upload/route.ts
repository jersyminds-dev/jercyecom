import { hasAdminSession } from "@/lib/admin-session";
import { MAX_CATALOGUE_PDF_BYTES } from "@/lib/catalogue-validation";
import { getCataloguePdfsBucket } from "@/lib/mongodb";
import { MongoServerSelectionError } from "mongodb";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!(await hasAdminSession())) {
    return Response.json({ error: "Admin sign-in is required." }, { status: 401 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "Invalid PDF upload request." }, { status: 400 });
  }

  const file = form.get("file");
  if (!file || typeof file === "string") {
    return Response.json({ error: "Choose a PDF catalogue to upload." }, { status: 400 });
  }
  if (file.size === 0) {
    return Response.json({ error: "The selected PDF is empty." }, { status: 400 });
  }
  if (file.size > MAX_CATALOGUE_PDF_BYTES) {
    return Response.json({ error: "Each uploaded PDF must be 25 MB or smaller." }, { status: 413 });
  }
  if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
    return Response.json({ error: "Choose a PDF catalogue." }, { status: 400 });
  }

  try {
    const data = Buffer.from(await file.arrayBuffer());
    if (data.subarray(0, 5).toString("ascii") !== "%PDF-") {
      return Response.json({ error: "The selected file is not a valid PDF." }, { status: 400 });
    }

    const bucket = await getCataloguePdfsBucket();
    const upload = bucket.openUploadStream("catalogue.pdf", {
      metadata: { contentType: "application/pdf", originalName: file.name },
    });
    await new Promise<void>((resolve, reject) => {
      upload.once("error", reject);
      upload.once("finish", resolve);
      upload.end(data);
    });

    return Response.json({ fileId: upload.id.toString() }, { status: 201 });
  } catch (error) {
    console.error(
      "POST /api/catalogues/upload error:",
      error instanceof Error ? error.name : error,
    );
    if (error instanceof MongoServerSelectionError) {
      return Response.json(
        {
          error:
            "PDF storage is unreachable. Check MONGODB_URI, MongoDB Atlas Network Access, and that the cluster is available.",
        },
        { status: 503 },
      );
    }
    return Response.json({ error: "Could not upload the PDF catalogue." }, { status: 503 });
  }
}
