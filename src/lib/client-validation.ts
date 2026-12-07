const MAX_CLIENT_ITEMS = 40;
const MAX_CLIENT_IMAGE_LENGTH = 420_000;

export interface ShowcaseItem {
  id: string;
  name: string;
  image: string;
  caption?: string;
  displayOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isClientImage(value: unknown): value is string {
  if (typeof value !== "string" || value.length === 0 || value.length > MAX_CLIENT_IMAGE_LENGTH) {
    return false;
  }
  if (value.startsWith("data:image/webp;base64,")) return true;
  if (value.startsWith("/") && !value.startsWith("//")) return true;

  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function isOptionalText(value: unknown, maxLength: number): boolean {
  return value === undefined || (typeof value === "string" && value.length <= maxLength);
}

function isShowcaseItem(value: unknown): value is ShowcaseItem {
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    value["id"].trim().length > 0 &&
    value["id"].length <= 100 &&
    typeof value["name"] === "string" &&
    value["name"].trim().length > 0 &&
    value["name"].length <= 120 &&
    isClientImage(value["image"]) &&
    isOptionalText(value["caption"], 240) &&
    typeof value["displayOrder"] === "number" &&
    Number.isInteger(value["displayOrder"]) &&
    value["displayOrder"] >= 0 &&
    isOptionalText(value["createdAt"], 50) &&
    isOptionalText(value["updatedAt"], 50)
  );
}

export function isShowcaseList(value: unknown): value is ShowcaseItem[] {
  if (!Array.isArray(value) || value.length > MAX_CLIENT_ITEMS) return false;
  if (!value.every(isShowcaseItem)) return false;
  return new Set(value.map((item) => item.id)).size === value.length;
}

export function isClientShowcaseList(value: unknown): value is ClientShowcaseItem[] {
  return isShowcaseList(value);
}

export function isCertificateShowcaseList(
  value: unknown,
): value is CertificateShowcaseItem[] {
  return isShowcaseList(value);
}
import type { CertificateShowcaseItem, ClientShowcaseItem } from "./types";

