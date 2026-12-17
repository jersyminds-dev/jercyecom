import type { Product } from "@/lib/types";

type ProductGallerySource = Pick<Product, "images" | "colorImages">;

export function resolveProductGallery(product: ProductGallerySource, selectedColor: string) {
  const productImages = product.images.filter(Boolean).slice(0, 1);
  const colorMainImage = selectedColor ? product.colorImages?.[selectedColor]?.trim() : undefined;
  const image = colorMainImage || productImages[0];
  return { images: image ? [image] : [] };
}
