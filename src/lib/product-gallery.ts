import type { Product } from "@/lib/types";

const MAX_PRODUCT_GALLERY_IMAGES = 4;
const MAX_COLOR_SIDE_IMAGES = MAX_PRODUCT_GALLERY_IMAGES - 1;
const CRICKET_JERSEY_DETAIL_IMAGES = [
  "/images/products/stallion-sports-cricket-jersey-back.webp",
  "/images/products/swirling-red-gold-sports-jersey-fabric.webp",
  "/images/products/stallion-sports-polo-collar-close-up.webp",
];

type ProductGallerySource = Pick<Product, "slug" | "images" | "colorImages" | "colorGalleryImages">;

export function resolveProductGallery(product: ProductGallerySource, selectedColor: string) {
  const productImages = product.images.filter(Boolean).slice(0, MAX_PRODUCT_GALLERY_IMAGES);
  const colorMainImage = selectedColor ? product.colorImages?.[selectedColor]?.trim() : undefined;
  const colorSideImages = selectedColor
    ? (product.colorGalleryImages?.[selectedColor] ?? [])
        .map((image) => image.trim())
        .filter(Boolean)
        .slice(0, MAX_COLOR_SIDE_IMAGES)
    : [];
  const hasColorGallery = Boolean(colorMainImage) || colorSideImages.length > 0;

  if (hasColorGallery) {
    return {
      images: [...(colorMainImage ? [colorMainImage] : []), ...colorSideImages].slice(
        0,
        MAX_PRODUCT_GALLERY_IMAGES,
      ),
      usesLegacyCricketGallery: false,
    };
  }

  const usesLegacyCricketGallery =
    product.slug === "cricket-jersey" &&
    selectedColor.trim().toLowerCase() === "red" &&
    productImages.length === 1;

  return {
    images: usesLegacyCricketGallery
      ? [productImages[0]!, ...CRICKET_JERSEY_DETAIL_IMAGES].slice(0, MAX_PRODUCT_GALLERY_IMAGES)
      : productImages,
    usesLegacyCricketGallery,
  };
}
