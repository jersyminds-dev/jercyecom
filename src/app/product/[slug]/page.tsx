"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { SiteLayout } from "@/components/site/site-layout";
import { Button } from "@/components/ui/button";
import { findProductVariant, getVariantStatus } from "@/lib/inventory";
import { colorHex } from "@/lib/defaults";
import { addToCart, formatINR, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const PRODUCT_VIEWS = ["Front", "Back", "Left", "Right"];

export default function ProductPage() {
  const params = useParams<{ slug: string }>();
  const slug = typeof params?.slug === "string" ? params.slug : "";
  const { products, categories } = useStore();
  const product = products.find((item) => item.slug === slug);
  const firstSize = product?.sizes[0] ?? "M";
  const firstColor = product?.colors[0] ?? "";
  const [size, setSize] = useState(firstSize);
  const [color, setColor] = useState(firstColor);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    setActiveImage(0);
    setAdded(false);
    setQty(1);
    setSize(firstSize);
    setColor(firstColor);
  }, [slug, firstSize, firstColor]);

  if (!product) {
    return (
      <SiteLayout>
        <div className="container-page py-24 text-center">
          <h1 className="font-display text-3xl font-bold">Product not found</h1>
          <Button asChild className="mt-5">
            <Link href="/shop">Back to shop</Link>
          </Button>
        </div>
      </SiteLayout>
    );
  }

  const category = categories.find((item) => item.slug === product.categorySlug);
  const images = product.images.length ? product.images : [""];
  const colorImageUrl = color ? product.colorImages?.[color] : undefined;
  const displayedImage = colorImageUrl || images[activeImage];
  const activeColorHex = color ? colorHex(color) : "";
  const shouldApplyColorTint =
    Boolean(color) && !colorImageUrl && activeColorHex.toLowerCase() !== "#f8f8f8";
  const hasVariants = (product.variants ?? []).length > 0;
  const selectedVariant = hasVariants ? findProductVariant(product, size, color) : undefined;
  const displayPrice = selectedVariant ? selectedVariant.salePrice : product.price;
  const displayComparePrice = selectedVariant
    ? selectedVariant.originalPrice
    : product.comparePrice;
  const variantStatus = selectedVariant ? getVariantStatus(selectedVariant) : "Available";
  const maxAvailable = selectedVariant ? selectedVariant.stockQuantity : 99;
  const isOutOfStock =
    hasVariants &&
    (!selectedVariant || !selectedVariant.isActive || selectedVariant.stockQuantity <= 0);
  const showImage = (index: number) => {
    setActiveImage((index + images.length) % images.length);
  };
  return (
    <SiteLayout>
      <section className="container-page grid gap-10 py-10 md:grid-cols-2 md:py-16">
        <div>
          <div
            className="group relative overflow-hidden rounded-xl bg-steel"
            onTouchStart={(event) => {
              touchStartX.current = event.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(event) => {
              const start = touchStartX.current;
              const end = event.changedTouches[0]?.clientX;
              touchStartX.current = null;
              if (start === null || end === undefined || Math.abs(end - start) < 40) return;
              showImage(activeImage + (end < start ? 1 : -1));
            }}
          >
            <img
              src={displayedImage}
              alt={`${product.name} — ${color || PRODUCT_VIEWS[activeImage] || `view ${activeImage + 1}`}`}
              width={1024}
              height={1024}
              fetchPriority="high"
              decoding="async"
              className="aspect-square w-full object-contain transition-all duration-300"
            />
            {shouldApplyColorTint && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 mix-blend-multiply transition-colors duration-300"
                style={{ backgroundColor: activeColorHex, opacity: 0.32 }}
              />
            )}
            {color && (
              <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-charcoal shadow-sm">
                <span
                  className="h-3 w-3 rounded-full border border-black/20"
                  style={{ backgroundColor: activeColorHex }}
                />
                {color}
              </span>
            )}
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous product image"
                  onClick={() => showImage(activeImage - 1)}
                  className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-charcoal shadow transition hover:bg-white"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  aria-label="Next product image"
                  onClick={() => showImage(activeImage + 1)}
                  className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-charcoal shadow transition hover:bg-white"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
                <span className="absolute bottom-3 right-3 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white">
                  {PRODUCT_VIEWS[activeImage] ?? `View ${activeImage + 1}`} · {activeImage + 1} /{" "}
                  {images.length}
                </span>
              </>
            )}
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
              {images.map((image, index) => (
                <button
                  key={`${image}-${index}`}
                  type="button"
                  onClick={() => showImage(index)}
                  aria-label={`View product image ${index + 1}`}
                  aria-pressed={activeImage === index}
                  className={`shrink-0 overflow-hidden rounded-lg border-2 ${activeImage === index ? "border-primary" : "border-transparent"
                    }`}
                >
                  <img src={image} alt="" className="h-20 w-20 object-cover" />
                </button>
              ))}
            </div>
          )}
          {images.length > 1 && (
            <p className="mt-2 text-center text-xs text-muted-foreground">
              Swipe or use the arrows to view all product sides
            </p>
          )}
        </div>
        <div className="self-center">
          <p className="text-xs font-bold uppercase tracking-widest text-primary">
            {category?.name ?? "Sportswear"}
          </p>
          <h1 className="mt-3 font-display text-4xl font-extrabold uppercase">{product.name}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{product.fabric}</p>
          <p className="mt-6 leading-relaxed text-muted-foreground">{product.description}</p>
          <div className="mt-6 flex flex-wrap items-baseline gap-3">
            <span className="text-2xl font-bold">{formatINR(displayPrice)}</span>
            {displayComparePrice && displayComparePrice > displayPrice && (
              <span className="text-base text-muted-foreground line-through">
                {formatINR(displayComparePrice)}
              </span>
            )}
          </div>
          {hasVariants && (
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
              {selectedVariant ? (
                <>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 font-bold",
                      variantStatus === "Available"
                        ? "bg-emerald-100 text-emerald-700"
                        : variantStatus === "Low Stock"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-destructive/10 text-destructive",
                    )}
                  >
                    {variantStatus === "Available"
                      ? `In Stock (${selectedVariant.stockQuantity} available)`
                      : variantStatus === "Low Stock"
                        ? `Low Stock — Only ${selectedVariant.stockQuantity} left`
                        : variantStatus}
                  </span>
                  <span className="font-mono text-muted-foreground">
                    SKU: {selectedVariant.sku}
                  </span>
                </>
              ) : (
                <span className="rounded-full bg-slate-200 px-2.5 py-0.5 font-bold text-slate-600">
                  Combination unavailable
                </span>
              )}
            </div>
          )}
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <label className="label-text">
              Size
              <select
                value={size}
                onChange={(event) => {
                  setSize(event.target.value);
                  setAdded(false);
                }}
                className="field mt-2"
              >
                {product.sizes.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </label>
            <div className="label-text">
              <span>
                Colour{color ? `: ${color}` : ""}
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {product.colors.map((option) => {
                  const selected = color === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => {
                        setColor(option);
                        setAdded(false);
                      }}
                      className={cn(
                        "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all",
                        selected
                          ? "border-primary bg-primary/10 text-primary ring-2 ring-primary/25"
                          : "border-border bg-card text-foreground hover:border-primary",
                      )}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-black/20"
                        style={{ backgroundColor: colorHex(option) }}
                      />
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <label className="label-text flex items-center gap-2">
              Qty
              <input
                type="number"
                min={1}
                max={Math.max(1, maxAvailable)}
                value={qty}
                onChange={(e) =>
                  setQty(Math.max(1, Math.min(maxAvailable, Math.floor(Number(e.target.value) || 1))))
                }
                className="field w-20"
              />
            </label>
            <Button
              className="flex-1"
              disabled={isOutOfStock}
              onClick={() => {
                addToCart(
                  product.id,
                  size,
                  color,
                  qty,
                  selectedVariant?.id,
                  selectedVariant?.sku,
                );
                setAdded(true);
              }}
            >
              {isOutOfStock ? "Out of stock" : added ? "Added to cart" : "Add to cart"}
            </Button>
          </div>
          {added && (
            <Link
              href="/cart"
              className="mt-4 block text-center text-sm font-semibold text-primary"
            >
              View cart
            </Link>
          )}
        </div>
      </section>
    </SiteLayout>
  );
}
