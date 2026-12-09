import type { WebsiteSettings } from "./types";

export const COLOR_SWATCHES: { name: string; hex: string }[] = [
  { name: "Black", hex: "#111111" },
  { name: "White", hex: "#f8f8f8" },
  { name: "Electric Blue", hex: "#0a5cff" },
  { name: "Blue", hex: "#2563eb" },
  { name: "Royal Blue", hex: "#1d4ed8" },
  { name: "Sky Blue", hex: "#38bdf8" },
  { name: "Navy", hex: "#1b2a55" },
  { name: "Red", hex: "#d61f2c" },
  { name: "Crimson", hex: "#b91c1c" },
  { name: "Green", hex: "#17803d" },
  { name: "Lime", hex: "#65a30d" },
  { name: "Teal", hex: "#0d9488" },
  { name: "Yellow", hex: "#ffd400" },
  { name: "Gold", hex: "#eab308" },
  { name: "Orange", hex: "#ff6a1f" },
  { name: "Purple", hex: "#7c3aed" },
  { name: "Pink", hex: "#ec4899" },
  { name: "Grey", hex: "#8a8f98" },
  { name: "Gray", hex: "#8a8f98" },
  { name: "Silver", hex: "#cbd5e1" },
  { name: "Charcoal", hex: "#334155" },
  { name: "Maroon", hex: "#6e1423" },
  { name: "Brown", hex: "#78350f" },
  { name: "Olive", hex: "#4d7c0f" },
  { name: "Cream", hex: "#fef3c7" },
];

export function colorHex(name: string): string {
  const clean = name.trim();
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(clean)) return clean;
  const lower = clean.toLowerCase();
  const exact = COLOR_SWATCHES.find((color) => color.name.toLowerCase() === lower);
  if (exact) return exact.hex;
  const partial = COLOR_SWATCHES.find((color) => lower.includes(color.name.toLowerCase()));
  return partial?.hex ?? "#8a8f98";
}

export const DEFAULT_SETTINGS: WebsiteSettings = {
  announcement: "",
  heroTitle: "",
  heroSubtitle: "",
  categorySectionTitle: "Shop by Category",
  categorySectionSubtitle: "Find the products and categories available in our store.",
  contactEmail: "",
  contactPhone: "",
  contactAddress: "",
  freeShippingAbove: 0,
};

export const SHIPPING_FLAT = 99;
