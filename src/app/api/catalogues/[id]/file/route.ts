import { CATALOGUE_GALLERY_ID } from "@/lib/catalogue-gallery-server";
import { getCatalogueGalleryCollection, getCataloguePdfsBucket } from "@/lib/mongodb";
import { Readable } from "node:stream";
import { ObjectId } from "mongodb";

export const runtime = "nodejs";

interface ByteRange {
  start: number;
  end: number;
}

function parseByteRange(value: string | null, length: number): ByteRange | null | false {
  if (!value) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(value);
  if (!match) return false;

  const startValue = match[1] ?? "";
  const endValue = match[2] ?? "";
  if (!startValue && !endValue) return false;

  if (!startValue) {
    const suffixLength = Number(endValue);
    if (!Number.isInteger(suffixLength) || suffixLength <= 0) return false;
    return { start: Math.max(0, length - suffixLength), end: length - 1 };
  }

  const start = Number(startValue);
  const requestedEnd = endValue ? Number(endValue) : length - 1;
  if (
    !Number.isInteger(start) ||
    !Number.isInteger(requestedEnd) ||
    start < 0 ||
    start >= length ||
    requestedEnd < start
  ) {
    return false;
  }
  return { start, end: Math.min(requestedEnd, length - 1) };
}

function pdfHeaders(length: number, range: ByteRange | null): Headers {
  const start = range?.start ?? 0;
  const end = range?.end ?? length - 1;
  const headers = new Headers({
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=3600",
    "Content-Disposition": 'inline; filename="catalogue.pdf"',
    "Content-Length": String(end - start + 1),
    "Content-Type": "application/pdf",
    "X-Content-Type-Options": "nosniff",
  });
  if (range) headers.set("Content-Range", `bytes ${start}-${end}/${length}`);
  return headers;
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const collection = await getCatalogueGalleryCollection();
    const document = await collection.findOne(
      { _id: CATALOGUE_GALLERY_ID, "catalogues.id": id },
      { projection: { "catalogues.$": 1 } },
    );
    const catalogue = document?.catalogues[0];
    if (!catalogue) {
      return Response.json({ error: "Catalogue PDF not found." }, { status: 404 });
    }

    if (catalogue.pdfFileId && /^[a-f\d]{24}$/i.test(catalogue.pdfFileId)) {
      const fileId = new ObjectId(catalogue.pdfFileId);
      const bucket = await getCataloguePdfsBucket();
      const file = await bucket.find({ _id: fileId }).next();
      if (!file) return Response.json({ error: "Catalogue PDF not found." }, { status: 404 });

      const range = parseByteRange(request.headers.get("range"), file.length);
      if (range === false) {
        return new Response(null, {
          status: 416,
          headers: { "Content-Range": `bytes */${file.length}` },
        });
      }

      const stream = bucket.openDownloadStream(fileId, {
        ...(range ? { start: range.start, end: range.end + 1 } : {}),
      });
      return new Response(Readable.toWeb(stream) as ReadableStream<Uint8Array>, {
        status: range ? 206 : 200,
        headers: pdfHeaders(file.length, range),
      });
    }

    const pdfData = catalogue.pdfData;
    if (!pdfData?.startsWith("data:application/pdf;base64,")) {
      return Response.json({ error: "Catalogue PDF not found." }, { status: 404 });
    }

    const pdf = Buffer.from(pdfData.slice("data:application/pdf;base64,".length), "base64");
    if (pdf.subarray(0, 5).toString("ascii") !== "%PDF-") {
      return Response.json({ error: "Catalogue PDF is invalid." }, { status: 422 });
    }
    const range = parseByteRange(request.headers.get("range"), pdf.length);
    if (range === false) {
      return new Response(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${pdf.length}` },
      });
    }
    const start = range?.start ?? 0;
    const end = range?.end ?? pdf.length - 1;
    return new Response(new Uint8Array(pdf.subarray(start, end + 1)), {
      status: range ? 206 : 200,
      headers: pdfHeaders(pdf.length, range),
    });
  } catch (error) {
    console.error(
      "GET /api/catalogues/[id]/file error:",
      error instanceof Error ? error.name : error,
    );
    return Response.json({ error: "Could not load catalogue PDF." }, { status: 503 });
  }
}
