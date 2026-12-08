"use client";

import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, RotateCcw, Search, SearchX } from "lucide-react";
import { useMemo, useState } from "react";
import { ProductGrid } from "@/components/site/product-card";
import { SiteLayout } from "@/components/site/site-layout";
import { Button } from "@/components/ui/button";
import {
  getActiveSubcategoriesForCategory,
  getSubcategorySlug,
  isCategoryActive,
  isSubcategoryActive,
} from "@/lib/category-helpers";
import { calculateTotalStock } from "@/lib/inventory";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

type PriceRange = "" | "under-1000" | "1000-1999" | "2000-plus";
type SortKey = "featured" | "price-asc" | "price-desc" | "name";

export function CategoryBrowsePage({
  categorySlug,
  subcategorySlug,
}: {
  categorySlug: string;
  subcategorySlug?: string;
}) {
  const { categories, subcategories, products } = useStore();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("featured");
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
        const searchTerm = query.trim().toLowerCase();
        if (
          searchTerm &&
          !p.name.toLowerCase().includes(searchTerm) &&
          !p.description.toLowerCase().includes(searchTerm) &&
          !p.colors.join(" ").toLowerCase().includes(searchTerm)
        ) {
          return false;
        }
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
    [baseProducts, query, sizeFilter, colorFilter, priceRange, inStockOnly],
  );
  const sortedProducts = useMemo(() => {
    const list = [...filtered];
    switch (sort) {
      case "price-asc":
        return list.sort((a, b) => a.price - b.price);
      case "price-desc":
        return list.sort((a, b) => b.price - a.price);
      case "name":
        return list.sort((a, b) => a.name.localeCompare(b.name));
      default:
        return list;
    }
  }, [filtered, sort]);
  const hasActiveFilters = Boolean(
    query.trim() || sizeFilter || colorFilter || priceRange || inStockOnly || sort !== "featured",
  );
  const clearFilters = () => {
    setQuery("");
    setSort("featured");
    setSizeFilter("");
    setColorFilter("");
    setPriceRange("");
    setInStockOnly(false);
  };

  return (
    <SiteLayout>
      <div className="relative isolate overflow-hidden bg-[radial-gradient(ellipse_at_88%_42%,rgba(37,99,235,0.28),transparent_30%),radial-gradient(ellipse_at_14%_115%,rgba(255,255,255,0.09),transparent_38%),linear-gradient(112deg,#090c13_0%,#111827_58%,#0b1220_100%)] py-8 text-white sm:py-11">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-2/5 opacity-40 [background:repeating-linear-gradient(110deg,transparent_0_34px,rgba(255,255,255,0.045)_35px_36px)]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 top-0 h-56 w-56 rounded-full bg-primary/20 blur-3xl"
        />
        <div className="container-page relative">
          <nav
            aria-label="Breadcrumb"
            className="mb-5 flex items-center gap-1.5 text-xs text-white/60"
          >
            <Link href="/" className="transition-colors hover:text-white">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <Link
              href={`/${category.slug}`}
              className={cn("transition-colors hover:text-white", !activeSub && "text-white")}
            >
              {category.name}
            </Link>
            {activeSub && (
              <>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="truncate text-white">{activeSub.name}</span>
              </>
            )}
          </nav>
          <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.24em] text-white/65">
            JERSEYMINDS SPORTSWEAR
          </p>
          <h1 className="font-display text-4xl font-bold leading-none tracking-tight sm:text-5xl md:text-6xl">
            {activeSub ? `${category.name} — ${activeSub.name}` : category.name}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/70 sm:text-base">
            {activeSub?.description || category.description}
          </p>

          {activeSubs.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              <Link
                href={`/${category.slug}`}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-xs font-bold tracking-wide transition-colors",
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
                      "rounded-full border px-3.5 py-1.5 text-xs font-bold tracking-wide transition-colors",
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

      <div className="container-page py-7 sm:py-9">
        <section
          aria-label="Search and filter products"
          className="rounded-2xl border border-border bg-white p-3 shadow-sm sm:p-4"
        >
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_13rem]">
            <label className="relative min-w-0">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${activeSub?.name ?? category.name}...`}
                aria-label="Search products"
                className="field h-11 pl-10"
              />
            </label>
            <select
              aria-label="Sort products"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              className="field h-11 text-sm"
            >
              <option value="featured">Featured first</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="name">Name: A–Z</option>
            </select>
          </div>
          <div className="mt-3 grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap sm:gap-3">
            <select
              aria-label="Filter by size"
              value={sizeFilter}
              onChange={(e) => setSizeFilter(e.target.value)}
              className="field h-10 w-full sm:w-auto"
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
              className="field h-10 w-full sm:w-auto"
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
              className="field h-10 w-full sm:w-auto"
            >
              <option value="">Any Price</option>
              <option value="under-1000">Under ₹1,000</option>
              <option value="1000-1999">₹1,000 – ₹1,999</option>
              <option value="2000-plus">₹2,000+</option>
            </select>

            <label className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
              />
              In Stock Only
            </label>

            <button
              type="button"
              onClick={clearFilters}
              disabled={!hasActiveFilters}
              className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary/5 disabled:cursor-not-allowed disabled:text-muted-foreground/60 disabled:hover:bg-transparent sm:ml-auto"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Clear filters
            </button>
          </div>
        </section>

        <p className="mt-6 text-sm font-medium text-muted-foreground" aria-live="polite">
          {sortedProducts.length} {sortedProducts.length === 1 ? "product" : "products"}
        </p>

        {sortedProducts.length === 0 ? (
          <div className="mt-8 flex flex-col items-center gap-3 rounded-xl border border-dashed py-16 text-center">
            <SearchX className="h-10 w-10 text-muted-foreground" />
            <p className="font-sans text-xl font-semibold">No matching products</p>
            <Button variant="outline" onClick={clearFilters}>
              Clear filters
            </Button>
          </div>
        ) : (
          <ProductGrid products={sortedProducts} className="mt-5" />
        )}
      </div>
    </SiteLayout>
  );
}
