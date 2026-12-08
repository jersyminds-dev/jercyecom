import { describe, expect, it } from "vitest";
import { resolveProductGallery } from "@/lib/product-gallery";

describe("product colour galleries", () => {
  it("shows only the selected colour's main and side images", () => {
    const product = {
      slug: "training-jersey",
      images: ["/generic-main.webp", "/generic-side.webp"],
      colorImages: {
        Red: "/red-main.webp",
        Blue: "/blue-main.webp",
      },
      colorGalleryImages: {
        Red: ["/red-back.webp", "/red-detail.webp"],
        Blue: ["/blue-back.webp"],
      },
    };

    expect(resolveProductGallery(product, "Blue")).toEqual({
      images: ["/blue-main.webp", "/blue-back.webp"],
      usesLegacyCricketGallery: false,
    });
  });

  it("caps a colour gallery at four images", () => {
    const product = {
      slug: "training-jersey",
      images: ["/generic-main.webp"],
      colorImages: { Red: "/red-main.webp" },
      colorGalleryImages: {
        Red: ["/red-back.webp", "/red-detail-1.webp", "/red-detail-2.webp", "/red-overflow.webp"],
      },
    };

    expect(resolveProductGallery(product, "Red").images).toEqual([
      "/red-main.webp",
      "/red-back.webp",
      "/red-detail-1.webp",
      "/red-detail-2.webp",
    ]);
  });

  it("keeps the existing fallback for products without configured colour images", () => {
    const product = {
      slug: "training-jersey",
      images: ["/legacy-main.webp", "/legacy-back.webp"],
    };

    expect(resolveProductGallery(product, "Red").images).toEqual(product.images);
  });
});
