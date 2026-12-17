import { describe, expect, it } from "vitest";
import { resolveProductGallery } from "@/lib/product-gallery";

describe("product images", () => {
  it("shows only the selected colour's main image", () => {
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
      images: ["/blue-main.webp"],
    });
  });

  it("does not show color side images in the storefront", () => {
    const product = {
      slug: "training-jersey",
      images: ["/generic-main.webp"],
      colorImages: { Red: "/red-main.webp" },
      colorGalleryImages: {
        Red: ["/red-back.webp", "/red-detail-1.webp", "/red-detail-2.webp", "/red-overflow.webp"],
      },
    };

    expect(resolveProductGallery(product, "Red").images).toEqual(["/red-main.webp"]);
  });

  it("shows only the first product image when no colour images are configured", () => {
    const product = {
      slug: "training-jersey",
      images: ["/legacy-main.webp", "/legacy-back.webp"],
    };

    expect(resolveProductGallery(product, "Red").images).toEqual(["/legacy-main.webp"]);
  });

  it("shows a single configured image without injecting legacy cricket images", () => {
    const product = {
      slug: "cricket-jersey",
      images: ["/combined-product.webp"],
    };

    expect(resolveProductGallery(product, "Red").images).toEqual(["/combined-product.webp"]);
  });
});
