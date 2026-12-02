"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SearchX } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ProductCard } from "@/components/site/product-card";
import { SiteLayout } from "@/components/site/site-layout";
import { Button } from "@/components/ui/button";
import { getUniqueCategories, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

type SortKey = "featured" | "price-asc" | "price-desc" | "name";

export function ShopPage() {
  const { products, categories, subcategories } = useStore();
  const displayCategories = getUniqueCategories(categories);
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname() ?? "/shop";

  const initialQuery = searchParams.get("q") ?? "";
  const category = searchParams.get("category") ?? "";
  const subcategoryId = searchParams.get("subcategory") ?? "";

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
  const activeSubcategory = subcategories.find((item) => item.id === subcategoryId);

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
                !category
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
                onClick={() => setParams({ category: c.slug })}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors",
                  category === c.slug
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
        </p>

        {filtered.length === 0 ? (
          <div className="mt-10 flex flex-col items-center gap-4 rounded-xl border border-dashed border-border py-20 text-center">
            <SearchX className="h-10 w-10 text-muted-foreground" />
            <p className="font-display text-xl font-bold uppercase">No products found</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Try a different search term or browse all categories.
            </p>
            <Button
              variant="outline"
              onClick={() => {
                setQuery("");
                setParams({ q: "", category: "", subcategoryId: "" });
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
