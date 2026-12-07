"use client";

import Link from "next/link";
import { ArrowRight, Award, ImagePlus, Palette, ShieldCheck, Truck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ProductCard } from "@/components/site/product-card";
import { SectionHeader } from "@/components/site/section-header";
import { SiteLayout } from "@/components/site/site-layout";
import { Button } from "@/components/ui/button";
import { getUniqueCategories, useStore } from "@/lib/store";

const WHY = [
  {
    icon: Award,
    title: "Premium Quality",
    text: "Match-grade fabrics, reinforced stitching and colour-locked sublimation on every kit.",
  },
  {
    icon: Palette,
    title: "Full Customization",
    text: "Your colours, your logo, your names and numbers — from a minimum of just 20 pieces.",
  },
  {
    icon: Truck,
    title: "Fast Delivery",
    text: "Streamlined production and pan-India dispatch so your team never misses a match.",
  },
  {
    icon: ShieldCheck,
    title: "Fit Guarantee",
    text: "True-to-size patterns across S–XXL with free size corrections before production.",
  },
];

export function HomePage() {
  const { products, categories, settings } = useStore();
  const displayCategories = getUniqueCategories(categories);
  const [subscribed, setSubscribed] = useState(false);
  const [whyVisible, setWhyVisible] = useState(false);
  const whySectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const node = whySectionRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setWhyVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setWhyVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const featured = products.filter((p) => p.badges.includes("featured")).slice(0, 4);
  const bestSellers = products.filter((p) => p.badges.includes("bestseller")).slice(0, 4);
  const newArrivals = products.filter((p) => p.badges.includes("new")).slice(0, 4);

  return (
    <SiteLayout>
      {/* Hero */}
      <section
        className="group/hero relative isolate overflow-hidden bg-charcoal"
        aria-label="Featured sportswear"
      >
        <h1 className="sr-only">{settings.heroTitle}</h1>
        <img
          src="/images/hero.jpg"
          alt=""
          aria-hidden="true"
          width={1920}
          height={912}
          className="absolute inset-0 -z-10 hidden h-full w-full object-cover object-[center_35%] motion-reduce:block"
        />
        <video
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          aria-hidden="true"
          className="absolute inset-0 -z-10 h-full w-full object-cover object-[center_35%] contrast-[1.04] saturate-[1.06] motion-reduce:hidden"
        >
          <source
            src="/Football_jersey_promotional_anim…_0ac3e2d3_1080p.mp4"
            type="video/mp4"
          />
        </video>
        <div className="absolute inset-0 -z-10 bg-gradient-to-tl from-charcoal/55 via-transparent to-transparent" />
        <div className="flex min-h-[540px] flex-col items-end justify-end px-4 pb-2.5 sm:min-h-[610px] sm:px-7 sm:pb-3 lg:min-h-[660px] lg:px-9 lg:pb-3">
          <div className="hero-copy-enter flex flex-wrap justify-end gap-3">
            <Button asChild size="lg">
              <Link href="/shop">
                Shop now <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Shop by category */}
      <section className="container-page py-16">
        <SectionHeader
          title="Shop by Category"
          subtitle="Find the products and categories available in our store."
          linkTo="/shop"
          linkLabel="View all"
        />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {displayCategories.map((c, index) => (
            <Link
              key={c.id}
              href={`/shop?category=${encodeURIComponent(c.slug)}`}
              className="home-card-enter group relative overflow-hidden rounded-xl bg-steel transition-shadow duration-300 hover:shadow-xl"
              style={{ animationDelay: `${Math.min(index * 50, 300)}ms` }}
            >
              {c.image ? (
                <img
                  src={c.image}
                  alt={c.name}
                  width={1024}
                  height={1024}
                  loading="lazy"
                  decoding="async"
                  className="aspect-square w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="grid aspect-square w-full place-items-center text-white/60"
                >
                  <ImagePlus className="h-10 w-10" />
                </span>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-charcoal/85 via-charcoal/20 to-transparent" />
              <p className="absolute bottom-0 left-0 right-0 p-3 font-display text-sm font-bold uppercase leading-tight text-white sm:text-base">
                {c.name}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured */}
      <section className="bg-steel py-16">
        <div className="container-page">
          <SectionHeader title="Featured Products" linkTo="/shop" linkLabel="Shop all" />
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {featured.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      </section>

      {/* Custom teamwear banner */}
      <section className="relative isolate overflow-hidden bg-charcoal">
        <img
          src="/images/custom-teamwear-banner.jpg"
          alt="Custom teamwear"
          width={1600}
          height={800}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 -z-10 h-full w-full object-cover opacity-60"
        />
        <div className="container-page flex flex-col items-start gap-6 py-20">
          <div className="max-w-xl">
            <p className="text-xs font-bold uppercase tracking-[0.35em] text-primary">
              Made for Every Team
            </p>
            <h2 className="mt-3 font-display text-4xl font-extrabold leading-tight text-white sm:text-5xl">
              Your Team. Your Colours. Your Kit.
            </h2>
            <p className="mt-4 text-white/80">
              Pick your sport, choose your colours, upload your logo and build your roster — we
              deliver fully customised kits from just 20 pieces.
            </p>
          </div>
          <Button asChild size="lg">
            <Link href="/custom-teamwear">
              Start Designing <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Best sellers + new arrivals */}
      <section className="container-page py-16">
        <SectionHeader title="Best Sellers" linkTo="/shop" linkLabel="Shop all" />
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {bestSellers.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      <section className="bg-steel py-16">
        <div className="container-page">
          <SectionHeader title="New Arrivals" linkTo="/shop" linkLabel="Shop all" />
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {newArrivals.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      </section>

      {/* Why JERZCRAFT */}
      <section ref={whySectionRef} className="container-page py-16">
        <SectionHeader
          title="Why Choose JERZCRAFT"
          subtitle="Built by sportswear specialists who supply teams, clubs and academies."
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
          {WHY.map((item, index) => (
            <div
              key={item.title}
              className={`h-full transition-all duration-500 ease-out ${
                whyVisible
                  ? "translate-y-0 scale-100 opacity-100"
                  : "translate-y-6 scale-[0.97] opacity-0"
              }`}
              style={{ transitionDelay: whyVisible ? `${index * 90}ms` : "0ms" }}
            >
              <div className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-card via-card to-primary/[0.03] p-7 shadow-xs transition-all duration-300 ease-out hover:-translate-y-2 hover:border-primary/45 hover:to-primary/[0.08] hover:shadow-[0_24px_48px_-16px_rgba(10,92,255,0.22)]">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-primary/10 opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100"
                />
                <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-4 ring-primary/0 transition-all duration-300 ease-out group-hover:scale-110 group-hover:bg-primary group-hover:text-white group-hover:ring-primary/15 group-hover:shadow-[0_12px_24px_-6px_rgba(10,92,255,0.45)]">
                  <item.icon className="h-6 w-6 transition-transform duration-300 group-hover:scale-110" />
                </div>
                <h3 className="relative mt-6 font-display text-xl font-extrabold tracking-wide text-foreground transition-colors duration-300 group-hover:text-primary">
                  {item.title}
                </h3>
                <p className="relative mt-2.5 flex-1 text-sm leading-relaxed text-muted-foreground">
                  {item.text}
                </p>
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 bg-gradient-to-r from-primary to-sky-400 transition-transform duration-300 ease-out group-hover:scale-x-100"
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Newsletter */}
      <section className="bg-charcoal">
        <div className="container-page flex flex-col items-center gap-6 py-14 text-center">
          <h2 className="font-display text-3xl font-extrabold text-white sm:text-4xl">
            Join the Squad
          </h2>
          <p className="max-w-md text-sm text-white/70">
            New drops, teamwear offers and sizing guides — straight to your inbox. No spam, ever.
          </p>
          {subscribed ? (
            <p className="rounded-lg bg-primary/15 px-6 py-3 text-sm font-semibold text-primary">
              You're on the list. Welcome to the squad!
            </p>
          ) : (
            <form
              className="flex w-full max-w-md flex-col gap-3 sm:flex-row"
              onSubmit={(e) => {
                e.preventDefault();
                const input = e.currentTarget.elements.namedItem("email") as HTMLInputElement;
                if (input.checkValidity()) setSubscribed(true);
                else input.reportValidity();
              }}
            >
              <input
                name="email"
                type="email"
                required
                placeholder="Enter your email"
                className="field flex-1 border-white/20 bg-white/10 text-white placeholder:text-white/50"
              />
              <Button type="submit">Subscribe</Button>
            </form>
          )}
        </div>
      </section>
    </SiteLayout>
  );
}
