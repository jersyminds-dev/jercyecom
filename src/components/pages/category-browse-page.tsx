"use client";

import Link from "next/link";
import { notFound } from "next/navigation";
import { SearchX } from "lucide-react";
import { useMemo, useState } from "react";
import { ProductCard } from "@/components/site/product-card";
import { SiteLayout } from "@/components/site/site-layout";
import { Button } from "@/components/ui/button";
import {
  getActiveSubcategoriesForCategory,
  getSubcategorySlug,
  isCategoryActive,
  isSubcategoryActive,
} from "@/lib/category-helpers";
import { calculateTotalStock } from "@/lib/inventory";
import { colorHex } from "@/lib/defaults";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

type PriceRange = "" | "under-1000" | "1000-1999" | "2000-plus";

export function CategoryBrowsePage({
  categorySlug,
  subcategorySlug,
}: {
  categorySlug: string;
  subcategorySlug?: string;
}) {
  const { categories, subcategories, products } = useStore();
  const [sizeFilter, setSizeFilter] = useState("");
  const [colorFilter, setColorFilter] = useState("");
  const [priceRange, setPriceRange] = useState<PriceRange>("");
  const [inStockOnly, setInStockOnly] = useState(false);

  const category = categories.find((c) => c.slug === categorySlug && isCategoryActive(c));
  if (!category) {
    notFound();
  }

  const activeSubs = getActiveSubcategoriesForCategory(subcategories, category.id);
  const activeSub = subcategorySlug
    ? activeSubs.find((s) => getSubcategorySlug(s) === subcategorySlug && isSubcategoryActive(s))
    : undefined;

  if (subcategorySlug && !activeSub) {
    notFound();
  }

  const baseProducts = useMemo(
    () =>
      products.filter((p) => {
        const matchesCat = p.categoryId === category.id || p.categorySlug === category.slug;
        const matchesSub = !activeSub || p.subcategoryId === activeSub.id;
        return matchesCat && matchesSub;
      }),
    [products, category, activeSub],
  );

  const availableSizes = useMemo(
    () => Array.from(new Set(baseProducts.flatMap((p) => p.sizes))),
    [baseProducts],
  );
  const availableColors = useMemo(
    () => Array.from(new Set(baseProducts.flatMap((p) => p.colors))),
    [baseProducts],
  );

  const filtered = useMemo(
    () =>
      baseProducts.filter((p) => {
        if (sizeFilter && !p.sizes.includes(sizeFilter)) return false;
        if (colorFilter && !p.colors.includes(colorFilter)) return false;
        if (
          (priceRange === "under-1000" && p.price >= 1000) ||
          (priceRange === "1000-1999" && (p.price < 1000 || p.price > 1999)) ||
          (priceRange === "2000-plus" && p.price < 2000)
        ) {
          return false;
        }
        if (inStockOnly && p.variants?.length) {
          if (calculateTotalStock(p.variants) <= 0) return false;
        }
        return true;
      }),
    [baseProducts, sizeFilter, colorFilter, priceRange, inStockOnly],
  );

  return (
    <SiteLayout>
      {/* Breadcrumb */}
      <div className="border-b border-border bg-muted/40">
        <div className="container-page flex items-center gap-2 py-3 text-xs text-muted-foreground">
          <Link href="/" className="hover:text-foreground">
            Home
          </Link>
          <span>/</span>
          <Link
            href={`/${category.slug}`}
            className={cn(!activeSub ? "font-semibold text-foreground" : "hover:text-foreground")}
          >
            {category.name}
          </Link>
          {activeSub && (
            <>
              <span>/</span>
              <span className="font-semibold text-foreground">{activeSub.name}</span>
            </>
          )}
        </div>
      </div>

      {/* Header Banner */}
      <div className="bg-charcoal py-10 text-white">
        <div className="container-page">
          <h1 className="font-display text-4xl font-extrabold uppercase sm:text-5xl">
            {activeSub ? `${category.name} — ${activeSub.name}` : category.name}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-white/75">
            {activeSub?.description || category.description}
          </p>

          {activeSubs.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              <Link
                href={`/${category.slug}`}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors",
                  !activeSub
                    ? "border-primary bg-primary text-white"
                    : "border-white/20 text-white/80 hover:border-white hover:text-white",
                )}
              >
                All {category.name}
              </Link>
              {activeSubs.map((sub) => {
                const subSlug = getSubcategorySlug(sub);
                const selected = activeSub?.id === sub.id;
                return (
                  <Link
                    key={sub.id}
                    href={`/${category.slug}/${subSlug}`}
                    className={cn(
                      "rounded-full border px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors",
                      selected
                        ? "border-primary bg-primary text-white"
                        : "border-white/20 text-white/80 hover:border-white hover:text-white",
                    )}
                  >
                    {sub.name}
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Filters + Product Grid */}
      <div className="container-page py-10">
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-4">
          <select
            aria-label="Filter by size"
            value={sizeFilter}
            onChange={(e) => setSizeFilter(e.target.value)}
            className="field w-auto text-xs"
          >
            <option value="">All Sizes</option>
            {availableSizes.map((s) => (
              <option key={s} value={s}>
                Size: {s}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by colour"
            value={colorFilter}
            onChange={(e) => setColorFilter(e.target.value)}
            className="field w-auto text-xs"
          >
            <option value="">All Colours</option>
            {availableColors.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by price"
            value={priceRange}
            onChange={(e) => setPriceRange(e.target.value as PriceRange)}
            className="field w-auto text-xs"
          >
            <option value="">Any Price</option>
            <option value="under-1000">Under ₹1,000</option>
            <option value="1000-1999">₹1,000 – ₹1,999</option>
            <option value="2000-plus">₹2,000+</option>
          </select>

          <label className="flex items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
            />
            In Stock Only
          </label>

          {colorFilter && (
            <span className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs">
              <span
                className="h-3 w-3 rounded-full border border-black/20"
                style={{ backgroundColor: colorHex(colorFilter) }}
              />
              {colorFilter}
            </span>
          )}
        </div>

        <p className="mt-5 text-sm text-muted-foreground">
          {filtered.length} {filtered.length === 1 ? "product" : "products"}
        </p>

        {filtered.length === 0 ? (
          <div className="mt-8 flex flex-col items-center gap-3 rounded-xl border border-dashed py-16 text-center">
            <SearchX className="h-10 w-10 text-muted-foreground" />
            <p className="font-display text-xl font-bold uppercase">No matching products</p>
            <Button
              variant="outline"
              onClick={() => {
                setSizeFilter("");
                setColorFilter("");
                setPriceRange("");
                setInStockOnly(false);
              }}
            >
              Clear filters
            </Button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {filtered.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </SiteLayout>
  );
}
