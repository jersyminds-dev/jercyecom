import { hasAdminSession } from "@/lib/admin-session";
import { CATALOGUE_GALLERY_ID } from "@/lib/catalogue-gallery-server";
import { getCatalogueGalleryCollection, getCataloguePdfsBucket } from "@/lib/mongodb";
import { ObjectId } from "mongodb";

export const runtime = "nodejs";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ fileId: string }> },
) {
  if (!(await hasAdminSession())) {
    return Response.json({ error: "Admin sign-in is required." }, { status: 401 });
  }

  const { fileId } = await params;
  if (!/^[a-f\d]{24}$/i.test(fileId)) {
    return Response.json({ error: "The PDF file ID is invalid." }, { status: 400 });
  }

  try {
    const gallery = await getCatalogueGalleryCollection();
    const referenced = await gallery.findOne({
      _id: CATALOGUE_GALLERY_ID,
      "catalogues.pdfFileId": fileId,
    });
    if (referenced) {
      return Response.json({ error: "This PDF is still used by a catalogue." }, { status: 409 });
    }

    const bucket = await getCataloguePdfsBucket();
    await bucket.delete(new ObjectId(fileId));
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error(
      "DELETE /api/catalogues/upload/[fileId] error:",
      error instanceof Error ? error.name : error,
    );
    return Response.json({ error: "Could not remove the uploaded PDF." }, { status: 503 });
  }
}
