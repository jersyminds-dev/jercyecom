"use client";

import Link from "next/link";
import { ArrowRight, Award, ImagePlus, Palette, ShieldCheck, Truck } from "lucide-react";
import { useState } from "react";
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
  const heroSlide = {
    eyebrow: "Custom teamwear · Premium sportswear",
    title: settings.heroTitle,
    description: settings.heroSubtitle,
    primaryAction: "Shop now",
    primaryHref: "/shop",
    secondaryAction: "Custom teamwear",
    secondaryHref: "/custom-teamwear",
  };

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
        <img
          src="/images/hero.jpg"
          alt=""
          aria-hidden="true"
          width={1920}
          height={912}
          className="absolute inset-y-4 left-4 right-4 -z-10 hidden rounded-2xl border border-white/25 object-cover object-[center_35%] shadow-2xl sm:left-8 sm:right-8 lg:left-[8%] lg:right-[8%] motion-reduce:block"
        />
        <video
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          aria-hidden="true"
          className="absolute inset-y-4 left-4 right-4 -z-10 rounded-2xl border border-white/25 object-cover object-[center_35%] shadow-2xl contrast-[1.04] saturate-[1.06] sm:left-8 sm:right-8 lg:left-[8%] lg:right-[8%] motion-reduce:hidden"
        >
          <source src="/images/gemini_generated_video_dd3cb143.mp4" type="video/mp4" />
        </video>
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-charcoal/40 via-charcoal/15 to-transparent" />
        <div className="container-page flex min-h-[540px] flex-col justify-center py-16 sm:min-h-[610px] sm:py-20 lg:min-h-[660px]">
          <div className="hero-copy-enter max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-primary sm:tracking-[0.35em]">
              {heroSlide.eyebrow}
            </p>
            <h1 className="mt-4 max-w-2xl font-display text-4xl font-extrabold leading-[0.98] text-white sm:text-6xl lg:text-7xl">
              {heroSlide.title}
            </h1>
            <p className="mt-5 max-w-lg text-sm text-white/80 sm:text-base lg:text-lg">
              {heroSlide.description}
            </p>
            <div className="mt-7 flex flex-wrap gap-3 sm:mt-8">
              <Button asChild size="lg">
                <Link href={heroSlide.primaryHref}>
                  {heroSlide.primaryAction} <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline-light">
                <Link href={heroSlide.secondaryHref}>{heroSlide.secondaryAction}</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Shop by category */}
      <section className="container-page py-16">
        <SectionHeader
          title="Shop by Category"
          subtitle="Ten categories covering every sport your team plays."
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
      <section className="container-page py-16">
        <SectionHeader
          title="Why Choose JERZCRAFT"
          subtitle="Built by sportswear specialists who supply teams, clubs and academies."
        />
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {WHY.map((item, index) => (
            <div
              key={item.title}
              className="home-card-enter rounded-xl border border-border bg-card p-6 transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg"
              style={{ animationDelay: `${index * 70}ms` }}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <item.icon className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-lg font-bold">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.text}</p>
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
