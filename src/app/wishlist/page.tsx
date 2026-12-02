"use client";

import Link from "next/link";
import { Heart, ShoppingBag } from "lucide-react";
import { ProductCard } from "@/components/site/product-card";
import { SiteLayout } from "@/components/site/site-layout";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";

export default function WishlistPage() {
  const { products, wishlist } = useStore();
  const savedProducts = products.filter((product) => wishlist.includes(product.id));

  return (
    <SiteLayout>
      <section className="container-page py-10">
        <div className="flex items-center gap-3">
          <Heart className="h-7 w-7 text-primary" />
          <h1 className="font-display text-4xl font-extrabold">Your Wishlist</h1>
        </div>
        <p className="mt-2 text-muted-foreground">
          {savedProducts.length} saved {savedProducts.length === 1 ? "item" : "items"}
        </p>
        {savedProducts.length ? (
          <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {savedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-xl border border-dashed border-border py-16 text-center">
            <ShoppingBag className="mx-auto h-10 w-10 text-muted-foreground" />
            <h2 className="mt-4 font-display text-2xl font-bold">Nothing saved yet</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Tap the heart on a product to save it here.
            </p>
            <Button asChild className="mt-5">
              <Link href="/shop">Explore the shop</Link>
            </Button>
          </div>
        )}
      </section>
    </SiteLayout>
  );
}
