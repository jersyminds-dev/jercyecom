"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SearchX } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ProductCard } from "@/components/site/product-card";
import { SiteLayout } from "@/components/site/site-layout";
import { Button } from "@/components/ui/button";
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
  const displayCategories = getUniqueCategories(categories);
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

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  const setParams = (next: { q?: string; category?: string; subcategoryId?: string }) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next.q !== undefined) {
      if (next.q) params.set("q", next.q);
      else params.delete("q");
    }
    if (next.category !== undefined) {
      if (next.category) params.set("category", next.category);
      else {
        params.delete("category");
        params.delete("subcategory");
      }
      if (next.subcategoryId === undefined) params.delete("subcategory");
    }
    if (next.subcategoryId !== undefined) {
      if (next.subcategoryId) params.set("subcategory", next.subcategoryId);
      else params.delete("subcategory");
    }
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const filtered = useMemo(() => {
    const q = initialQuery.trim().toLowerCase();
    let list = products.filter((p) => {
      const matchesCategory = !category || p.categorySlug === category;
      const matchesSubcategory = !subcategoryId || p.subcategoryId === subcategoryId;
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.colors.join(" ").toLowerCase().includes(q);
      return matchesCategory && matchesSubcategory && matchesQuery;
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
  }, [products, initialQuery, category, subcategoryId, sort]);

  const activeCategory = categories.find((c) => c.slug === category);
  const activeSubcategory = subcategories.find((sub) => sub.id === subcategoryId);
  const pageTitle = activeSubcategory?.name ?? activeCategory?.name ?? (item || "Shop All Sportswear");

  return (
    <SiteLayout>
      <div className="bg-charcoal py-10">
        <div className="container-page">
          <h1 className="font-display text-4xl font-extrabold text-white sm:text-5xl">
            {activeSubcategory?.name ??
              (activeCategory ? activeCategory.name : "Shop All Sportswear")}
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

      <div className="container-page py-10">
        {/* Filters */}
        <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 lg:flex-row lg:items-center">
          <form
            className="relative flex-1"
            onSubmit={(e) => {
              e.preventDefault();
              setParams({ q: query });
            }}
          >
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onBlur={() => setParams({ q: query })}
              placeholder="Search products…"
              aria-label="Search products"
              className="field pr-24"
            />
            <Button type="submit" size="sm" className="absolute right-1.5 top-1/2 -translate-y-1/2">
              Search
            </Button>
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setParams({ category: "", subcategoryId: "" })}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors",
                !hasSpecificPointFilter
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-foreground hover:border-primary hover:text-primary",
              )}
            >
              All
            </button>
            {displayCategories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() =>
                  setParams({
                    category: c.slug,
                    subcategoryId: "",
                  })
                }
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors",
                  category === c.slug && !item
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-foreground hover:border-primary hover:text-primary",
                )}
              >
                {c.name}
              </button>
            ))}
          </div>

          <select
            aria-label="Sort products"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="field w-auto lg:ml-auto"
          >
            <option value="featured">Featured first</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="name">Name: A–Z</option>
          </select>
        </div>

        <p className="mt-6 text-sm text-muted-foreground">
          {filtered.length} {filtered.length === 1 ? "product" : "products"}
          {item ? ` in ${pageTitle}` : ""}
        </p>

        {filtered.length === 0 ? (
          <div className="mt-10 flex flex-col items-center gap-4 rounded-xl border border-dashed border-border py-20 text-center">
            <SearchX className="h-10 w-10 text-muted-foreground" />
            <p className="font-display text-xl font-bold uppercase">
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
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {filtered.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}

        <div className="mt-14 rounded-xl bg-charcoal p-8 text-center">
          <h2 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
            Need your team's identity on these?
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-white/70">
            Customise colours, logo, names and numbers with a minimum order of just 20 pieces.
          </p>
          <Button asChild className="mt-5">
            <Link href="/custom-teamwear">Design Custom Teamwear</Link>
          </Button>
        </div>
      </div>
    </SiteLayout>
  );
}
