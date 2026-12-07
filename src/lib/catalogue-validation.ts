import type { CatalogueItem } from "./types";

const MAX_CATALOGUES = 30;
export const MAX_CATALOGUE_PDF_BYTES = 25 * 1024 * 1024;
const MAX_EMBEDDED_PDF_BYTES = 10 * 1024 * 1024;
const PDF_DATA_PREFIX = "data:application/pdf;base64,";
const MAX_PDF_DATA_LENGTH = PDF_DATA_PREFIX.length + Math.ceil(MAX_EMBEDDED_PDF_BYTES / 3) * 4;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isPdfData(value: unknown): value is string {
  if (
    typeof value !== "string" ||
    value.length > MAX_PDF_DATA_LENGTH ||
    !value.startsWith(PDF_DATA_PREFIX)
  ) {
    return false;
  }
  const base64 = value.slice(PDF_DATA_PREFIX.length);
  return (
    base64.startsWith("JVBERi0") && base64.length % 4 === 0 && /^[A-Za-z0-9+/]*={0,2}$/.test(base64)
  );
}

function isPdfUrl(value: unknown): value is string {
  if (typeof value !== "string" || value.length === 0 || value.length > 2048) return false;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function isPdfFileId(value: unknown): value is string {
  return typeof value === "string" && /^[a-f\d]{24}$/i.test(value);
}

function isCatalogueItem(value: unknown): value is CatalogueItem {
  if (
    !isRecord(value) ||
    typeof value["id"] !== "string" ||
    value["id"].trim().length === 0 ||
    value["id"].length > 100 ||
    typeof value["name"] !== "string" ||
    value["name"].trim().length === 0 ||
    value["name"].length > 120 ||
    typeof value["displayOrder"] !== "number" ||
    !Number.isInteger(value["displayOrder"]) ||
    value["displayOrder"] < 0 ||
    (value["createdAt"] !== undefined &&
      (typeof value["createdAt"] !== "string" || value["createdAt"].length > 50)) ||
    (value["updatedAt"] !== undefined &&
      (typeof value["updatedAt"] !== "string" || value["updatedAt"].length > 50))
  ) {
    return false;
  }

  const hasData = isPdfData(value["pdfData"]);
  const hasUrl = isPdfUrl(value["pdfUrl"]);
  const hasFileId = isPdfFileId(value["pdfFileId"]);
  return Number(hasData) + Number(hasUrl) + Number(hasFileId) === 1;
}

export function isCatalogueList(value: unknown): value is CatalogueItem[] {
  if (!Array.isArray(value) || value.length > MAX_CATALOGUES) return false;
  if (!value.every(isCatalogueItem)) return false;
  return new Set(value.map((item) => item.id)).size === value.length;
}
