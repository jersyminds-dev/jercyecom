"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight, Heart, ShoppingBag } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Product } from "@/lib/types";
import { colorHex } from "@/lib/defaults";
import { addToCart, formatINR, toggleWishlist, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const BADGE_LABEL = { featured: "Featured", bestseller: "Best Seller", new: "New" } as const;
const BADGE_CLASS = {
  featured: "bg-primary text-primary-foreground",
  bestseller: "bg-charcoal text-white",
  new: "bg-white text-charcoal border border-charcoal/20",
} as const;
const PRODUCT_VIEWS = ["Front", "Back", "Left", "Right"];

export function ProductCard({ product }: { product: Product }) {
  const { wishlist } = useStore();
  const wished = wishlist.includes(product.id);
  const [activeImage, setActiveImage] = useState(0);
  const [selectedColor, setSelectedColor] = useState<string>("");
  const [hoveringGallery, setHoveringGallery] = useState(false);
  const [added, setAdded] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const images = product.images.length ? product.images : [""];
  const colorImageUrl = selectedColor ? product.colorImages?.[selectedColor] : undefined;
  const displayedImage = colorImageUrl || images[activeImage];
  const activeColorHex = selectedColor ? colorHex(selectedColor) : "";
  const shouldApplyTint =
    Boolean(selectedColor) && !colorImageUrl && activeColorHex.toLowerCase() !== "#f8f8f8";

  useEffect(() => {
    if (!hoveringGallery || images.length < 2) return;
    const timer = window.setInterval(() => {
      setActiveImage((current) => (current + 1) % images.length);
    }, 1400);
    return () => window.clearInterval(timer);
  }, [hoveringGallery, images.length]);

  return (
    <div className="site-product-card group relative flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_16px_40px_-16px_rgba(10,60,200,0.25)]">
      <div
        className="relative overflow-hidden bg-steel"
        onTouchStart={(event) => {
          touchStartX.current = event.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(event) => {
          const start = touchStartX.current;
          const end = event.changedTouches[0]?.clientX;
          touchStartX.current = null;
          if (start === null || end === undefined || Math.abs(end - start) < 40) return;
          event.preventDefault();
          setActiveImage(
            (current) => (current + (end < start ? 1 : -1) + images.length) % images.length,
          );
        }}
        onMouseEnter={() => setHoveringGallery(true)}
        onMouseLeave={() => {
          setHoveringGallery(false);
          setActiveImage(0);
        }}
      >
        <Link href={`/product/${product.slug}`} className="relative block overflow-hidden">
          <img
            src={displayedImage}
            alt={product.name}
            width={1024}
            height={1024}
            loading="lazy"
            decoding="async"
            className="aspect-square w-full object-cover transition-opacity duration-300"
          />
          {shouldApplyTint && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 mix-blend-multiply transition-colors duration-300"
              style={{ backgroundColor: activeColorHex, opacity: 0.3 }}
            />
          )}
          <div className="absolute left-3 top-3 flex flex-col gap-1.5">
            {product.badges.map((b) => (
              <span
                key={b}
                className={cn(
                  "rounded-sm px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest",
                  BADGE_CLASS[b],
                )}
              >
                {BADGE_LABEL[b]}
              </span>
            ))}
          </div>
        </Link>
        {images.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous product image"
              onClick={() => setActiveImage((activeImage - 1 + images.length) % images.length)}
              className="absolute left-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-charcoal shadow transition-opacity hover:bg-white sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Next product image"
              onClick={() => setActiveImage((activeImage + 1) % images.length)}
              className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-charcoal shadow transition-opacity hover:bg-white sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-black/35 px-2 py-1">
              {images.map((image, index) => (
                <span
                  key={`${image}-${index}`}
                  className={cn(
                    "h-1.5 w-1.5 rounded-full transition-colors",
                    index === activeImage ? "bg-white" : "bg-white/50",
                  )}
                />
              ))}
            </div>
            <span className="absolute bottom-3 right-3 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-semibold text-white">
              {PRODUCT_VIEWS[activeImage] ?? `View ${activeImage + 1}`}
            </span>
          </>
        )}
      </div>

      <button
        type="button"
        aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
        onClick={() => toggleWishlist(product.id)}
        className={cn(
          "absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background/90 transition-all hover:scale-110",
          wished && "border-primary text-primary",
        )}
      >
        <Heart className={cn("h-4 w-4", wished && "fill-primary")} />
      </button>

      <div className="flex min-w-0 flex-1 flex-col p-3 sm:p-4">
        <Link
          href={`/product/${product.slug}`}
          className="font-display text-base font-bold uppercase leading-tight text-foreground hover:text-primary"
        >
          {product.name}
        </Link>
        <p className="mt-0.5 text-xs text-muted-foreground">{product.fabric}</p>
        {product.colors.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5" aria-label="Select colour">
            {product.colors.slice(0, 6).map((c) => {
              const active = selectedColor === c;
              return (
                <button
                  key={c}
                  type="button"
                  title={c}
                  aria-label={`Preview ${c}`}
                  onClick={() => setSelectedColor(active ? "" : c)}
                  className={cn(
                    "h-4 w-4 rounded-full border border-black/25 transition-transform hover:scale-110",
                    active && "ring-2 ring-primary ring-offset-1",
                  )}
                  style={{ backgroundColor: colorHex(c) }}
                />
              );
            })}
          </div>
        )}
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-lg font-bold text-foreground">{formatINR(product.price)}</span>
          {product.comparePrice && product.comparePrice > product.price && (
            <span className="text-sm text-muted-foreground line-through">
              {formatINR(product.comparePrice)}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            addToCart(
              product.id,
              product.sizes[0] ?? "M",
              selectedColor || product.colors[0] || "",
              1,
            );
            setAdded(true);
          }}
          className={cn(
            "mt-4 inline-flex w-full items-center justify-center gap-2 rounded-md border px-3 py-2.5 text-xs font-bold uppercase tracking-wider transition-colors",
            added
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-charcoal bg-charcoal text-white hover:border-primary hover:bg-primary",
          )}
        >
          <ShoppingBag className="h-4 w-4" />
          {added ? "Added to cart" : "Add to cart"}
        </button>
      </div>
    </div>
  );
}
