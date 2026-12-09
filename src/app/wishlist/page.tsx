"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Heart, ShoppingBag } from "lucide-react";
import { formatProductName } from "@/components/site/product-card";
import { colorHex } from "@/lib/defaults";
import { addToCart, formatINR, toggleWishlist, useStore } from "@/lib/store";
import { SiteLayout } from "@/components/site/site-layout";
import { Button } from "@/components/ui/button";
import type { Category, Product } from "@/lib/types";

function getAvailableStock(product: Product): number | undefined {
  if (typeof product.totalStock === "number") return product.totalStock;
  if (!product.variants) return undefined;
  return product.variants
    .filter((variant) => variant.isActive)
    .reduce((total, variant) => total + variant.stockQuantity, 0);
}

function WishlistProductCard({
  product,
  category,
}: {
  product: Product;
  category: Category | undefined;
}) {
  const [selectedColor, setSelectedColor] = useState(product.colors[0] ?? "");
  const [added, setAdded] = useState(false);
  const productName = formatProductName(product.name);
  const categoryName =
    category?.name ?? formatProductName(product.categorySlug.replace(/[-_]/g, " "));
  const hasDiscount = Boolean(product.comparePrice && product.comparePrice > product.price);
  const discountPercent =
    hasDiscount && product.comparePrice
      ? Math.round(((product.comparePrice - product.price) / product.comparePrice) * 100)
      : 0;
  const stock = getAvailableStock(product);
  const isOutOfStock = stock !== undefined && stock <= 0;
  const productImage = product.colorImages?.[selectedColor] ?? product.images[0];

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/35 hover:shadow-[0_18px_44px_-20px_rgba(10,60,200,0.28)]">
      <div className="relative overflow-hidden bg-steel">
        <Link
          href={`/product/${product.slug}`}
          aria-label={`View ${productName} details`}
          className="block aspect-square overflow-hidden"
        >
          {productImage ? (
            <img
              src={productImage}
              alt={productName}
              width={800}
              height={800}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
            />
          ) : (
            <span className="flex h-full items-center justify-center text-slate-400">
              <ShoppingBag className="h-12 w-12" aria-hidden="true" />
            </span>
          )}
        </Link>
        {hasDiscount && (
          <span className="absolute bottom-3 left-3 rounded-full bg-primary px-3 py-1 text-xs font-bold text-white shadow-sm">
            {discountPercent}% off
          </span>
        )}
        <button
          type="button"
          aria-label={`Remove ${productName} from wishlist`}
          onClick={() => toggleWishlist(product.id)}
          className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full border border-white/70 bg-white/95 text-primary shadow-md transition-all duration-200 hover:scale-110 hover:bg-primary hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <Heart className="h-5 w-5 fill-current" aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              href={`/product/${product.slug}`}
              className="font-display text-xl font-semibold leading-tight capitalize text-charcoal transition-colors hover:text-primary"
            >
              {productName}
            </Link>
            <p className="mt-1 text-xs text-slate-500">{categoryName}</p>
          </div>
          <span
            className={`mt-1 inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold ${
              isOutOfStock
                ? "text-rose-600"
                : stock === undefined
                  ? "text-slate-500"
                  : "text-emerald-700"
            }`}
          >
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full ${
                isOutOfStock
                  ? "bg-rose-500"
                  : stock === undefined
                    ? "bg-slate-400"
                    : "bg-emerald-500"
              }`}
            />
            {isOutOfStock
              ? "Out of stock"
              : stock === undefined
                ? "Check availability"
                : "In stock"}
          </span>
        </div>

        {product.colors.length > 0 && (
          <div className="mt-4">
            <p className="text-xs font-medium text-slate-600">Available colours</p>
            <div className="mt-2 flex items-center gap-2">
              {product.colors.slice(0, 6).map((color) => (
                <button
                  key={color}
                  type="button"
                  title={color}
                  aria-label={`Select ${color}`}
                  aria-pressed={selectedColor === color}
                  onClick={() => setSelectedColor(color)}
                  className={`h-5 w-5 rounded-full border border-black/20 transition-transform hover:scale-110 ${
                    selectedColor === color ? "ring-2 ring-primary ring-offset-2" : ""
                  }`}
                  style={{ backgroundColor: colorHex(color) }}
                />
              ))}
            </div>
          </div>
        )}

        <div className="mt-4 flex items-baseline gap-2">
          <span className="font-sans text-xl font-extrabold text-charcoal">
            {formatINR(product.price)}
          </span>
          {hasDiscount && product.comparePrice && (
            <span className="text-sm text-slate-500 line-through">
              {formatINR(product.comparePrice)}
            </span>
          )}
        </div>

        <div className="mt-auto grid grid-cols-2 gap-2 pt-5">
          <Button
            type="button"
            disabled={isOutOfStock}
            onClick={() => {
              addToCart(product.id, product.sizes[0] ?? "M", selectedColor, 1);
              setAdded(true);
            }}
            className="min-h-11 gap-2 rounded-lg px-3 text-sm shadow-sm transition-transform hover:-translate-y-0.5 active:translate-y-0"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            {isOutOfStock ? "Out of stock" : added ? "Added to cart" : "Add to cart"}
          </Button>
          <Button
            asChild
            variant="outline"
            className="min-h-11 gap-1 rounded-lg px-2 text-xs sm:text-sm"
          >
            <Link href={`/product/${product.slug}`} aria-label={`View ${productName} details`}>
              View details
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}

export default function WishlistPage() {
  const { products, categories, wishlist } = useStore();
  const savedProducts = products.filter((product) => wishlist.includes(product.id));

  return (
    <SiteLayout>
      <div className="overflow-hidden">
        <section className="relative isolate overflow-hidden bg-charcoal text-white">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-3/5 bg-[radial-gradient(ellipse_at_85%_45%,rgba(37,99,235,0.24),transparent_62%)]"
          />
          <div className="container-page relative flex max-w-6xl flex-col gap-6 py-10 sm:py-14 md:flex-row md:items-center md:justify-between">
            <div className="hero-copy-enter max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-300">
                Saved for later
              </p>
              <div className="mt-2 flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-blue-300">
                  <Heart className="h-5 w-5" aria-hidden="true" />
                </span>
                <h1 className="font-display text-4xl font-bold sm:text-5xl">MY WISHLIST</h1>
              </div>
              <p className="mt-3 max-w-lg text-sm leading-6 text-white/70 sm:text-base">
                Your favourite sportswear, all in one place.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 text-sm font-semibold text-white/90">
                <Heart className="h-4 w-4 text-blue-300" aria-hidden="true" />
                {savedProducts.length} saved {savedProducts.length === 1 ? "item" : "items"}
              </span>
              {savedProducts.length > 0 && (
                <Button asChild variant="outline-light" className="min-h-11 rounded-full px-5">
                  <Link href="/shop">
                    Continue shopping
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </section>

        <section className="container-page max-w-6xl py-8 sm:py-10">
          {savedProducts.length ? (
            <ul
              aria-label="Saved products"
              className="grid grid-cols-2 items-stretch gap-3 sm:gap-5 lg:grid-cols-3 2xl:grid-cols-4"
            >
              {savedProducts.map((product, index) => (
                <li
                  key={product.id}
                  className="home-card-enter min-w-0 list-none"
                  style={{ animationDelay: `${Math.min(index, 7) * 70}ms` }}
                >
                  <WishlistProductCard
                    product={product}
                    category={categories.find((item) => item.slug === product.categorySlug)}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <div className="relative isolate overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-white via-white to-blue-50/80 p-6 shadow-[0_20px_70px_-45px_rgba(37,99,235,0.35)] sm:p-10">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-primary/[0.07] blur-3xl"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-28 -left-20 h-64 w-64 rounded-full bg-sky-100/70 blur-3xl"
              />
              <div className="relative grid items-center gap-8 md:grid-cols-[1fr_0.8fr]">
                <div className="text-center md:text-left">
                  <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/10 md:mx-0">
                    <Heart
                      className="h-8 w-8 animate-pulse motion-reduce:animate-none"
                      aria-hidden="true"
                    />
                  </span>
                  <h2 className="mt-5 font-display text-3xl font-bold text-charcoal sm:text-4xl">
                    Your Wishlist is Empty
                  </h2>
                  <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-600 sm:text-base md:mx-0">
                    Tap the heart on a product to save it here. Your favorites will be waiting
                    whenever you are ready.
                  </p>
                  <Button
                    asChild
                    className="mt-6 min-h-12 gap-2 rounded-lg px-5 shadow-md shadow-primary/20"
                  >
                    <Link href="/shop">
                      Continue Shopping
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
                <div
                  aria-hidden="true"
                  className="relative mx-auto hidden h-56 w-56 items-center justify-center md:flex"
                >
                  <span className="absolute h-52 w-52 animate-pulse rounded-full bg-primary/[0.07] motion-reduce:animate-none" />
                  <span className="absolute h-40 w-40 rounded-full border border-primary/15 bg-white/70" />
                  <span className="relative flex h-28 w-28 items-center justify-center rounded-3xl border border-slate-100 bg-white text-primary shadow-xl shadow-primary/10">
                    <Heart className="h-14 w-14 fill-primary/10" />
                  </span>
                  <span className="absolute right-2 top-7 flex h-10 w-10 items-center justify-center rounded-xl bg-white text-primary shadow-md">
                    <Heart className="h-5 w-5" />
                  </span>
                  <span className="absolute bottom-5 left-2 flex h-9 w-9 items-center justify-center rounded-full bg-primary text-white shadow-md">
                    <Heart className="h-4 w-4 fill-current" />
                  </span>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </SiteLayout>
  );
}
