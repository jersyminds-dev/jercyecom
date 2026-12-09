"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Filter, Search, SearchX } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ProductGrid } from "@/components/site/product-card";
import { SiteLayout } from "@/components/site/site-layout";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { getActiveSubcategoriesForCategory, isCategoryActive } from "@/lib/category-helpers";
import { calculateTotalStock } from "@/lib/inventory";
import { getUniqueCategories, useStore } from "@/lib/store";
import type { Product } from "@/lib/types";
import { cn } from "@/lib/utils";

type SortKey = "featured" | "price-asc" | "price-desc" | "name";

const CLOTHING_SLUGS = new Set([
  "cricket",
  "football",
  "basketball",
  "volleyball",
  "kabaddi",
  "tshirts",
  "track-pants",
  "tracksuits",
  "shorts",
]);

const DIRECT_COLLECTION_ITEMS = new Set([
  "New Releases",
  "Best Sellers",
  "All Clothing",
  "All Products",
  "Tops & T-shirts",
  "T-shirt",
  "Tracksuits",
  "Trousers & Shorts",
  "Shorts & Skorts",
  "Shorts And Bottoms",
  "Cricket",
  "All Cricket",
  "On Field Clothing",
  "Cricket Kit",
]);

const ITEM_KEYWORDS: Record<string, string[]> = {
  "Jackets & Hoodies": ["jacket", "hoodie"],
  Leggings: ["legging", "tights"],
  "Sports Bra": ["sports bra", "bra"],
  "All Accessories And Equipments": [
    "accessory",
    "accessories",
    "equipment",
    "bag",
    "backpack",
    "sock",
    "cap",
    "hat",
    "compression",
    "supporter",
  ],
  "Accessories And Equipments": [
    "accessory",
    "accessories",
    "equipment",
    "bag",
    "backpack",
    "sock",
    "cap",
    "hat",
    "compression",
    "supporter",
  ],
  Compressions: ["compression"],
  "Bags And Backpacks": ["bag", "backpack"],
  Socks: ["sock"],
  "Athletic Supporters": ["supporter"],
  "Caps & Hats": ["cap", "hat"],
  Helmets: ["helmet"],
  "Helmet Accessories": ["helmet accessory", "helmet accessories", "visor", "grill"],
  "Cricket Bags": ["cricket bag", "kit bag"],
  "Cricket Socks": ["cricket sock", "socks"],
  "Body Armour": ["armour", "armor", "chest guard", "thigh pad"],
  "Cricket Gloves (professional Range)": ["batting glove", "cricket glove", "glove"],
  "Cricket Bats (professional Range)": ["cricket bat", "bat"],
  "Wicketkeeping (professional Range)": ["wicketkeeping", "keeping"],
  "Other Cricket Accessories": ["cricket accessory", "accessories"],
  "Cricket Balls": ["cricket ball", "leather ball"],
  "Cricket Legguard (professional Range)": ["legguard", "leg guard", "batting pad"],
  Hockey: ["hockey"],
  "All Hockey": ["hockey"],
  "Composite Sticks": ["composite stick"],
  "Wooden Sticks": ["wooden stick"],
  "Goalie Stick": ["goalie stick"],
  "Goalkeeper Kit": ["goalkeeper kit"],
  "Hockey Bags": ["hockey bag"],
  "Face Mask": ["face mask", "mask"],
  Gloves: ["hockey glove", "glove"],
  Grips: ["grip"],
  Balls: ["hockey ball", "ball"],
  Clothing: ["hockey clothing", "hockey jersey", "hockey"],
  "Pickle Bags": ["pickle bag"],
  "Pickle Set": ["pickle set"],
  "Pickle Balls": ["pickle ball"],
  "Padel Racket": ["padel racket"],
  "Pickle Racket": ["pickle racket", "pickleball paddle"],
  "Padel Bags": ["padel bag"],
};

function matchesProductText(product: Product, keywords: string[]): boolean {
  const haystack = `${product.name} ${product.description} ${product.categorySlug}`.toLowerCase();
  return keywords.some((kw) => haystack.includes(kw));
}

export function ShopPage() {
  const { products, categories, subcategories } = useStore();
  const displayCategories = getUniqueCategories(categories.filter(isCategoryActive));
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname() ?? "/shop";

  const initialQuery = searchParams.get("q") ?? "";
  const category = searchParams.get("category") ?? "";
  const subcategoryId = searchParams.get("subcategory") ?? "";
  const item = searchParams.get("item") ?? "";
  const hasSpecificPointFilter = Boolean(category || subcategoryId || item);

  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState<SortKey>("featured");
  const [sizeFilter, setSizeFilter] = useState("");
  const [colorFilter, setColorFilter] = useState("");
  const [priceRange, setPriceRange] = useState<"" | "under-1000" | "1000-1999" | "2000-plus">("");
  const [inStockOnly, setInStockOnly] = useState(false);

  const activeCategory = categories.find((c) => c.slug === category);
  const categorySubcategories = useMemo(
    () =>
      activeCategory ? getActiveSubcategoriesForCategory(subcategories, activeCategory.id) : [],
    [activeCategory, subcategories],
  );
  const allSizes = useMemo(() => Array.from(new Set(products.flatMap((p) => p.sizes))), [products]);
  const allColors = useMemo(
    () => Array.from(new Set(products.flatMap((p) => p.colors))),
    [products],
  );

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  const setParams = (next: {
    q?: string;
    category?: string;
    subcategoryId?: string;
    item?: string;
  }) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next.q !== undefined) {
      if (next.q) params.set("q", next.q);
      else params.delete("q");
    }
    if (next.category !== undefined) {
      if (next.category) {
        params.set("category", next.category);
        params.delete("item");
      } else {
        params.delete("category");
        params.delete("subcategory");
        params.delete("item");
      }
      if (next.subcategoryId === undefined) params.delete("subcategory");
    }
    if (next.subcategoryId !== undefined) {
      if (next.subcategoryId) params.set("subcategory", next.subcategoryId);
      else params.delete("subcategory");
    }
    if (next.item !== undefined) {
      if (next.item) params.set("item", next.item);
      else params.delete("item");
    }
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const filtered = useMemo(() => {
    const q = initialQuery.trim().toLowerCase();
    let list = products.filter((p) => {
      const matchesCategory = !category || p.categorySlug === category;
      const matchesSubcategory = !subcategoryId || p.subcategoryId === subcategoryId;
      const matchesSize = !sizeFilter || p.sizes.includes(sizeFilter);
      const matchesColor = !colorFilter || p.colors.includes(colorFilter);
      const matchesPrice =
        !priceRange ||
        (priceRange === "under-1000" && p.price < 1000) ||
        (priceRange === "1000-1999" && p.price >= 1000 && p.price <= 1999) ||
        (priceRange === "2000-plus" && p.price >= 2000);
      const matchesStock =
        !inStockOnly || !p.variants?.length || calculateTotalStock(p.variants) > 0;
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.colors.join(" ").toLowerCase().includes(q);
      return (
        matchesCategory &&
        matchesSubcategory &&
        matchesSize &&
        matchesColor &&
        matchesPrice &&
        matchesStock &&
        matchesQuery
      );
    });
    switch (sort) {
      case "price-asc":
        list = [...list].sort((a, b) => a.price - b.price);
        break;
      case "price-desc":
        list = [...list].sort((a, b) => b.price - a.price);
        break;
      case "name":
        list = [...list].sort((a, b) => a.name.localeCompare(b.name));
        break;
    }
    return list;
  }, [
    products,
    initialQuery,
    category,
    subcategoryId,
    sizeFilter,
    colorFilter,
    priceRange,
    inStockOnly,
    sort,
  ]);

  const activeSubcategory = subcategories.find((sub) => sub.id === subcategoryId);
  const pageTitle =
    activeSubcategory?.name ?? activeCategory?.name ?? (item || "Shop All Sportswear");

  return (
    <SiteLayout>
      <div className="relative isolate overflow-hidden bg-charcoal py-8 text-white">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-2/5 bg-[radial-gradient(ellipse_at_100%_45%,rgba(37,99,235,0.24),transparent_62%)]"
        />
        <div className="container-page relative max-w-6xl">
          <h1 className="font-display text-4xl font-extrabold text-white sm:text-5xl">
            {pageTitle}
          </h1>
          <p className="mt-2 text-sm text-white/70">
            {activeCategory
              ? activeSubcategory
                ? `Browse ${activeSubcategory.name} from ${activeCategory.name}.`
                : activeCategory.description
              : "Premium kits for every sport and every squad."}
          </p>
        </div>
      </div>

      <div className="container-page max-w-6xl py-7 sm:py-9">
        <div className="space-y-3">
          <section
            aria-label="Search and sort products"
            className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4"
          >
            <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[minmax(14rem,1fr)_auto_auto]">
              <form
                role="search"
                className="group relative flex h-11 min-w-0 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-1.5 transition-all focus-within:border-primary/50 focus-within:bg-white focus-within:shadow-[0_0_0_4px_rgba(37,99,235,0.1)] md:order-1"
                onSubmit={(e) => {
                  e.preventDefault();
                  setParams({ q: query });
                }}
              >
                <Search
                  aria-hidden="true"
                  className="ml-2 h-4 w-4 shrink-0 text-slate-400 transition-colors group-focus-within:text-primary"
                />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onBlur={() => setParams({ q: query })}
                  placeholder="Search products…"
                  aria-label="Search products"
                  className="h-full min-w-0 flex-1 border-0 bg-transparent px-1 text-sm text-foreground outline-none placeholder:text-slate-400 focus:ring-0"
                />
                <Button
                  type="submit"
                  size="sm"
                  className="h-10 shrink-0 gap-2 rounded-lg bg-primary px-4 text-primary-foreground shadow-sm transition-colors hover:bg-primary-dark"
                >
                  <Search aria-hidden="true" className="h-4 w-4" />
                  Search
                </Button>
              </form>
              <div
                role="group"
                aria-label="Browse product categories"
                className="flex min-w-0 items-center gap-1.5 overflow-x-auto rounded-xl bg-slate-50 p-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:order-3 md:col-span-2 lg:order-2 lg:col-span-1"
              >
                <button
                  type="button"
                  aria-pressed={!hasSpecificPointFilter}
                  onClick={() => setParams({ category: "", subcategoryId: "", item: "" })}
                  className={cn(
                    "shrink-0 rounded-full border px-3.5 py-2 text-xs font-bold tracking-normal transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1",
                    !hasSpecificPointFilter
                      ? "border-primary bg-primary text-primary-foreground shadow-sm"
                      : "border-transparent bg-white text-foreground shadow-sm hover:border-primary/30 hover:text-primary",
                  )}
                >
                  All
                </button>
                {displayCategories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={category === c.slug && !item}
                    onClick={() =>
                      setParams({
                        category: c.slug,
                        subcategoryId: "",
                      })
                    }
                    className={cn(
                      "shrink-0 rounded-full border px-3.5 py-2 text-xs font-bold tracking-normal transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1",
                      category === c.slug && !item
                        ? "border-primary bg-primary text-primary-foreground shadow-sm"
                        : "border-transparent bg-white text-foreground shadow-sm hover:border-primary/30 hover:text-primary",
                    )}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
              <div className="flex min-w-0 items-center gap-2 md:order-2 md:w-64 lg:order-3">
                <select
                  aria-label="Sort products"
                  value={sort}
                  onChange={(e) => setSort(e.target.value as SortKey)}
                  className="field h-11 min-w-0 flex-1 rounded-xl border-slate-200 bg-white text-sm"
                >
                  <option value="featured">Featured first</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="name">Name: A–Z</option>
                </select>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      className="h-11 shrink-0 gap-2 rounded-xl border-slate-200 bg-white px-3 text-sm font-semibold shadow-sm hover:border-primary/40 hover:text-primary"
                    >
                      <Filter aria-hidden="true" className="h-4 w-4" />
                      Filter
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent
                    align="end"
                    className="max-h-[min(28rem,80vh)] w-[min(22rem,calc(100vw-2rem))] space-y-3 overflow-y-auto rounded-xl p-4"
                  >
                    {categorySubcategories.length > 0 && (
                      <select
                        aria-label="Filter by subcategory"
                        value={subcategoryId}
                        onChange={(e) => setParams({ subcategoryId: e.target.value })}
                        className="field h-10 w-full rounded-lg border-slate-200 bg-white text-sm"
                      >
                        <option value="">All Subcategories</option>
                        {categorySubcategories.map((sub) => (
                          <option key={sub.id} value={sub.id}>
                            {sub.name}
                          </option>
                        ))}
                      </select>
                    )}
                    <select
                      aria-label="Filter by size"
                      value={sizeFilter}
                      onChange={(e) => setSizeFilter(e.target.value)}
                      className="field h-10 w-full rounded-lg border-slate-200 bg-white text-sm"
                    >
                      <option value="">All Sizes</option>
                      {allSizes.map((s) => (
                        <option key={s} value={s}>
                          Size: {s}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Filter by colour"
                      value={colorFilter}
                      onChange={(e) => setColorFilter(e.target.value)}
                      className="field h-10 w-full rounded-lg border-slate-200 bg-white text-sm"
                    >
                      <option value="">All Colours</option>
                      {allColors.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Filter by price range"
                      value={priceRange}
                      onChange={(e) =>
                        setPriceRange(
                          e.target.value as "" | "under-1000" | "1000-1999" | "2000-plus",
                        )
                      }
                      className="field h-10 w-full rounded-lg border-slate-200 bg-white text-sm"
                    >
                      <option value="">Any Price</option>
                      <option value="under-1000">Under ₹1,000</option>
                      <option value="1000-1999">₹1,000 – ₹1,999</option>
                      <option value="2000-plus">₹2,000+</option>
                    </select>
                    <label className="flex min-h-10 cursor-pointer items-center gap-3 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 transition-colors hover:border-primary/40 hover:bg-primary/[0.03]">
                      <input
                        type="checkbox"
                        checked={inStockOnly}
                        onChange={(e) => setInStockOnly(e.target.checked)}
                        className="h-4 w-4 accent-primary"
                      />
                      In Stock Only
                    </label>
                  </PopoverContent>
                </Popover>
              </div>
            </div>
          </section>

          <p className="mt-6 text-sm font-medium text-muted-foreground" aria-live="polite">
            {filtered.length} {filtered.length === 1 ? "product" : "products"}
            {item ? ` in ${pageTitle}` : ""}
          </p>

          {filtered.length === 0 ? (
            <div className="mt-6 flex flex-col items-center gap-4 rounded-xl border border-dashed border-border py-20 text-center">
              <SearchX className="h-10 w-10 text-muted-foreground" />
              <p className="font-sans text-xl font-semibold">
                {item ? `No products in ${pageTitle} yet` : "No products found"}
              </p>
              <p className="max-w-sm text-sm text-muted-foreground">
                {item
                  ? "Products for this section are coming soon, or you can browse all available sportswear."
                  : "Try a different search term or browse all categories."}
              </p>
              <Button
                variant="outline"
                onClick={() => {
                  setQuery("");
                  setParams({ q: "", category: "", subcategoryId: "" });
                }}
              >
                Browse all sportswear
              </Button>
            </div>
          ) : (
            <ProductGrid
              products={filtered}
              layout="standard"
              className="mt-6 lg:grid-cols-3 2xl:grid-cols-4"
            />
          )}
        </div>
      </div>
    </SiteLayout>
  );
}
