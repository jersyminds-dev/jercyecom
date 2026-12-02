"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { SiteLayout } from "@/components/site/site-layout";
import { Button } from "@/components/ui/button";
import { addToCart, formatINR, useStore } from "@/lib/store";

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
  const [added, setAdded] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    setActiveImage(0);
    setAdded(false);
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
              src={images[activeImage]}
              alt={`${product.name} — ${PRODUCT_VIEWS[activeImage] ?? `view ${activeImage + 1}`}`}
              width={1024}
              height={1024}
              fetchPriority="high"
              decoding="async"
              className="aspect-square w-full object-contain"
            />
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
                  className={`shrink-0 overflow-hidden rounded-lg border-2 ${
                    activeImage === index ? "border-primary" : "border-transparent"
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
          <p className="mt-6 text-2xl font-bold">{formatINR(product.price)}</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <label className="label-text">
              Size
              <select
                value={size}
                onChange={(event) => setSize(event.target.value)}
                className="field mt-2"
              >
                {product.sizes.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </label>
            <label className="label-text">
              Colour
              <select
                value={color}
                onChange={(event) => setColor(event.target.value)}
                className="field mt-2"
              >
                {product.colors.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </label>
          </div>
          <Button
            className="mt-6 w-full"
            onClick={() => {
              addToCart(product.id, size, color, 1);
              setAdded(true);
            }}
          >
            {added ? "Added to cart" : "Add to cart"}
          </Button>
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
