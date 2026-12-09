"use client";

import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  CircleAlert,
  Award,
  ImagePlus,
  Palette,
  Quote,
  ShieldCheck,
  Star,
  Truck,
  Upload,
  X,
} from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from "react";
import { ProductCard } from "@/components/site/product-card";
import { SectionHeader } from "@/components/site/section-header";
import { SiteLayout } from "@/components/site/site-layout";
import { Button } from "@/components/ui/button";
import { optimizeImageForStorage } from "@/lib/image-optimization";
import { getHomepageCategories } from "@/lib/category-helpers";
import { useStore } from "@/lib/store";
import type { PublicTestimonial } from "@/lib/types";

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

function isPublicTestimonial(value: unknown): value is PublicTestimonial {
  if (typeof value !== "object" || value === null) return false;
  const testimonial = value as Record<string, unknown>;
  return (
    typeof testimonial["id"] === "string" &&
    typeof testimonial["name"] === "string" &&
    typeof testimonial["content"] === "string" &&
    typeof testimonial["createdAt"] === "string" &&
    (testimonial["team"] === undefined || typeof testimonial["team"] === "string") &&
    (testimonial["role"] === undefined || typeof testimonial["role"] === "string") &&
    (testimonial["rating"] === undefined || typeof testimonial["rating"] === "number") &&
    (testimonial["photo"] === undefined || typeof testimonial["photo"] === "string")
  );
}

function getApiError(value: unknown, fallback: string): string {
  return typeof value === "object" &&
    value !== null &&
    "error" in value &&
    typeof value.error === "string"
    ? value.error
    : fallback;
}

export function HomePage() {
  const { products, categories, settings } = useStore();
  const displayCategories = getHomepageCategories(categories, settings.homeCategoryIds);
  const [whyVisible, setWhyVisible] = useState(false);
  const whySectionRef = useRef<HTMLElement>(null);
  const [testimonials, setTestimonials] = useState<PublicTestimonial[]>([]);
  const [expandedTestimonialId, setExpandedTestimonialId] = useState<string | null>(null);
  const [testimonialsLoading, setTestimonialsLoading] = useState(true);
  const [testimonialsError, setTestimonialsError] = useState("");
  const [testimonialDraft, setTestimonialDraft] = useState({
    name: "",
    email: "",
    phone: "",
    role: "",
    content: "",
    rating: 5,
    photo: "",
  });
  const [testimonialSubmitting, setTestimonialSubmitting] = useState(false);
  const [testimonialPhotoName, setTestimonialPhotoName] = useState("");
  const [testimonialPhotoProcessing, setTestimonialPhotoProcessing] = useState(false);
  const [testimonialPhotoDragActive, setTestimonialPhotoDragActive] = useState(false);
  const [testimonialHoverRating, setTestimonialHoverRating] = useState(0);
  const [testimonialSubmitError, setTestimonialSubmitError] = useState("");
  const [testimonialSubmitSuccess, setTestimonialSubmitSuccess] = useState("");
  const testimonialPhotoInputRef = useRef<HTMLInputElement>(null);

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

  useEffect(() => {
    let active = true;
    const loadTestimonials = async () => {
      try {
        const response = await fetch("/api/testimonials", { cache: "no-store" });
        let body: unknown;
        try {
          body = await response.json();
        } catch {
          throw new Error("The testimonial service returned an invalid response.");
        }
        if (!response.ok) throw new Error(getApiError(body, "Could not load testimonials."));
        if (
          typeof body !== "object" ||
          body === null ||
          !("testimonials" in body) ||
          !Array.isArray(body.testimonials) ||
          !body.testimonials.every(isPublicTestimonial)
        ) {
          throw new Error("The testimonial service returned invalid data.");
        }
        if (active) setTestimonials(body.testimonials);
      } catch (cause) {
        if (active) {
          setTestimonialsError(
            cause instanceof Error ? cause.message : "Could not load testimonials.",
          );
        }
      } finally {
        if (active) setTestimonialsLoading(false);
      }
    };
    void loadTestimonials();
    return () => {
      active = false;
    };
  }, []);

  const processTestimonialPhoto = async (file: File, input?: HTMLInputElement) => {
    setTestimonialSubmitError("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setTestimonialSubmitError("Choose a JPG, PNG, or WebP photo.");
      if (input) input.value = "";
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setTestimonialSubmitError("Choose a photo smaller than 10 MB.");
      if (input) input.value = "";
      return;
    }

    setTestimonialPhotoProcessing(true);
    try {
      const photo = await optimizeImageForStorage(file);
      setTestimonialDraft((draft) => ({ ...draft, photo }));
      setTestimonialPhotoName(file.name);
    } catch (cause) {
      setTestimonialSubmitError(
        cause instanceof Error ? cause.message : "Could not process the selected photo.",
      );
      if (input) input.value = "";
    } finally {
      setTestimonialPhotoProcessing(false);
    }
  };

  const handleTestimonialPhotoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (file) void processTestimonialPhoto(file, input);
  };

  const handleTestimonialPhotoDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setTestimonialPhotoDragActive(false);
    const file = event.dataTransfer.files[0];
    if (!file) return;
    if (testimonialPhotoInputRef.current) testimonialPhotoInputRef.current.value = "";
    void processTestimonialPhoto(file);
  };

  const submitTestimonial = async (event: FormEvent<HTMLFormElement>) => {
    if (testimonialPhotoProcessing) {
      event.preventDefault();
      return;
    }
    event.preventDefault();
    setTestimonialSubmitting(true);
    setTestimonialSubmitError("");
    setTestimonialSubmitSuccess("");
    try {
      const response = await fetch("/api/testimonials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(testimonialDraft),
      });
      let body: unknown;
      try {
        body = await response.json();
      } catch {
        throw new Error("The testimonial service returned an invalid response.");
      }
      if (!response.ok) {
        throw new Error(getApiError(body, "We could not submit your testimonial."));
      }
      if (
        typeof body !== "object" ||
        body === null ||
        !("success" in body) ||
        body.success !== true
      ) {
        throw new Error("The testimonial service returned an unexpected response.");
      }
      setTestimonialDraft({
        name: "",
        email: "",
        phone: "",
        role: "",
        content: "",
        rating: 5,
        photo: "",
      });
      setTestimonialPhotoName("");
      if (testimonialPhotoInputRef.current) testimonialPhotoInputRef.current.value = "";
      setTestimonialSubmitSuccess("Thank you for your feedback.");
    } catch (cause) {
      setTestimonialSubmitError(
        cause instanceof Error ? cause.message : "We could not submit your testimonial.",
      );
    } finally {
      setTestimonialSubmitting(false);
    }
  };

  const featured = products.filter((p) => p.badges.includes("featured")).slice(0, 4);
  const bestSellers = products.filter((p) => p.badges.includes("bestseller")).slice(0, 4);
  const newArrivals = products.filter((p) => p.badges.includes("new")).slice(0, 4);
  const isTestimonialCarousel = testimonials.length > 3;
  const testimonialCards = testimonials.map((testimonial) => {
    const rating =
      typeof testimonial.rating === "number" &&
      Number.isInteger(testimonial.rating) &&
      testimonial.rating >= 1 &&
      testimonial.rating <= 5
        ? testimonial.rating
        : null;

    return (
      <article
        key={testimonial.id}
        role="listitem"
        className={`group relative flex h-full min-h-[15rem] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-4 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-primary/60 hover:bg-blue-50 hover:shadow-[0_14px_32px_rgba(10,92,255,0.18)] sm:p-5 ${
          isTestimonialCarousel ? "testimonial-marquee-card" : "w-full max-w-[18rem]"
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-h-8">
            {rating !== null ? (
              <>
                <div className="flex items-center gap-0.5 text-amber-400" aria-hidden="true">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`h-4 w-4 ${star <= rating ? "fill-current" : "text-slate-300"}`}
                    />
                  ))}
                </div>
                <p className="sr-only">{`${rating} out of 5 stars`}</p>
              </>
            ) : (
              <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-500">
                Not rated yet
              </span>
            )}
          </div>
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-blue-50 text-primary/70 transition-colors group-hover:bg-blue-100 group-hover:text-primary">
            <Quote aria-hidden="true" className="h-4 w-4 fill-current" />
          </span>
        </div>
        <blockquote
          className={`mt-3 flex-1 break-words text-sm leading-6 text-slate-700 [overflow-wrap:anywhere] ${
            expandedTestimonialId === testimonial.id ? "" : "line-clamp-5"
          }`}
        >
          “{testimonial.content}”
        </blockquote>
        {testimonial.content.length > 150 && (
          <button
            type="button"
            aria-expanded={expandedTestimonialId === testimonial.id}
            onClick={() =>
              setExpandedTestimonialId((current) =>
                current === testimonial.id ? null : testimonial.id,
              )
            }
            className="mt-2 self-start rounded-md text-xs font-bold text-primary transition-colors hover:text-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {expandedTestimonialId === testimonial.id ? "Show less" : "Read full story"}
          </button>
        )}
        <div className="mt-4 flex items-center gap-3 border-t border-slate-200 pt-3">
          {testimonial.photo ? (
            <img
              src={testimonial.photo}
              alt={`${testimonial.name}'s profile`}
              className="h-10 w-10 shrink-0 rounded-full border border-slate-200 object-cover"
            />
          ) : (
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-blue-100 to-slate-100 text-sm font-extrabold text-primary ring-1 ring-blue-100">
              {testimonial.name.trim().slice(0, 1).toUpperCase() || "?"}
            </span>
          )}
          <div className="min-w-0">
            <p className="break-words text-sm font-bold text-charcoal">{testimonial.name}</p>
            <p className="mt-0.5 break-words text-xs text-slate-500">
              {testimonial.role || testimonial.team || "JERSEYMINDS customer"}
            </p>
          </div>
        </div>
      </article>
    );
  });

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
          <source src="/Football_jersey_promotional_anim…_0ac3e2d3_1080p.mp4" type="video/mp4" />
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

      {(settings.homeCategoryIds === undefined || displayCategories.length > 0) && (
        <section className="container-page py-16">
          <SectionHeader
            title={settings.homeCategoryTitle}
            subtitle={settings.homeCategorySubtitle}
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
                <p className="absolute bottom-0 left-0 right-0 p-3 font-sans text-sm font-semibold uppercase leading-tight text-white sm:text-base">
                  {c.name}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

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

      {/* Why JERCYMINDS */}
      <section ref={whySectionRef} className="container-page py-16">
        <SectionHeader
          title="Why Choose JERCYMINDS"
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
                <h3 className="relative mt-6 font-sans text-xl font-semibold tracking-wide text-foreground transition-colors duration-300 group-hover:text-primary">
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

      {/* Testimonials */}
      <section className="bg-gradient-to-b from-blue-50/70 via-white to-slate-50">
        <div className="container-page py-12 sm:py-16">
          <div className="mx-auto max-w-3xl text-center">
            <p className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-white px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-primary shadow-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              JERSEYMINDS stories
            </p>
            <h2 className="mt-5 font-display text-4xl font-extrabold leading-none text-charcoal sm:text-6xl">
              Your Voice. Our Inspiration.
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
              Every team has a story. Share your experience with JERSEYMINDS.
            </p>
          </div>

          <div className="mx-auto mt-9 max-w-4xl rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.32)] ring-1 ring-slate-900/5 sm:p-8 lg:p-10">
            <div className="mb-7 flex flex-col gap-4 border-b border-slate-100 pb-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
                  Share your story
                </p>
                <h3 className="mt-1 font-display text-2xl font-bold text-charcoal">
                  Your testimonial
                </h3>
                <p className="mt-1 text-sm leading-6 text-slate-500">
                  A few details help us celebrate your team’s experience.
                </p>
              </div>
              <div className="inline-flex w-fit items-center gap-2 rounded-full border border-blue-100 bg-blue-50/70 px-3.5 py-2.5 text-xs font-semibold text-slate-700">
                <ShieldCheck aria-hidden="true" className="h-4 w-4 text-primary" />
                Your contact details stay private
              </div>
            </div>

            <form
              onSubmit={submitTestimonial}
              className="grid gap-x-6 gap-y-5 sm:grid-cols-2 sm:gap-y-6"
            >
              <label className="label-text text-slate-700">
                Full Name *
                <input
                  name="name"
                  value={testimonialDraft.name}
                  onChange={(event) =>
                    setTestimonialDraft((draft) => ({ ...draft, name: event.target.value }))
                  }
                  required
                  maxLength={100}
                  autoComplete="name"
                  className="field mt-2 rounded-xl border-slate-200 bg-slate-50/60"
                  placeholder="Enter your full name"
                />
              </label>
              <label className="label-text text-slate-700">
                Email Address *
                <input
                  name="email"
                  type="email"
                  value={testimonialDraft.email}
                  onChange={(event) =>
                    setTestimonialDraft((draft) => ({ ...draft, email: event.target.value }))
                  }
                  required
                  maxLength={254}
                  autoComplete="email"
                  className="field mt-2 rounded-xl border-slate-200 bg-slate-50/60"
                  placeholder="you@example.com"
                />
              </label>
              <label className="label-text text-slate-700">
                Mobile Number *
                <input
                  name="phone"
                  type="tel"
                  value={testimonialDraft.phone}
                  onChange={(event) =>
                    setTestimonialDraft((draft) => ({ ...draft, phone: event.target.value }))
                  }
                  required
                  minLength={7}
                  maxLength={30}
                  autoComplete="tel"
                  className="field mt-2 rounded-xl border-slate-200 bg-slate-50/60"
                  placeholder="+91 98765 43210"
                />
              </label>
              <label className="label-text text-slate-700">
                Designation / Role
                <input
                  name="role"
                  value={testimonialDraft.role}
                  onChange={(event) =>
                    setTestimonialDraft((draft) => ({ ...draft, role: event.target.value }))
                  }
                  maxLength={100}
                  className="field mt-2 rounded-xl border-slate-200 bg-slate-50/60"
                  placeholder="e.g., Team Captain, Coach"
                />
              </label>
              <label className="label-text text-slate-700 sm:col-span-2">
                Feedback Message *
                <textarea
                  name="content"
                  value={testimonialDraft.content}
                  onChange={(event) =>
                    setTestimonialDraft((draft) => ({ ...draft, content: event.target.value }))
                  }
                  required
                  minLength={10}
                  maxLength={1500}
                  rows={4}
                  className="field mt-2 resize-y rounded-xl border-slate-200 bg-slate-50/60 leading-6"
                  placeholder="Tell us what made your team’s experience memorable..."
                />
                <span className="mt-1 block text-right text-xs font-normal normal-case tracking-normal text-slate-400">
                  {testimonialDraft.content.length}/1500 characters
                </span>
              </label>
              <div>
                <p className="label-text text-slate-700">Star Rating *</p>
                <div
                  role="group"
                  aria-label="Rate your experience from 1 to 5 stars"
                  className="mt-2 flex min-h-12 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50/60 px-3"
                  onMouseLeave={() => setTestimonialHoverRating(0)}
                >
                  {[1, 2, 3, 4, 5].map((star) => {
                    const activeRating = testimonialHoverRating || testimonialDraft.rating;
                    const active = star <= activeRating;
                    return (
                      <button
                        key={star}
                        type="button"
                        aria-label={`Rate ${star} ${star === 1 ? "star" : "stars"}`}
                        aria-pressed={testimonialDraft.rating === star}
                        onClick={() => setTestimonialDraft((draft) => ({ ...draft, rating: star }))}
                        onMouseEnter={() => setTestimonialHoverRating(star)}
                        onFocus={() => setTestimonialHoverRating(star)}
                        onBlur={() => setTestimonialHoverRating(0)}
                        className="rounded-md p-1 text-amber-400 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        <Star
                          aria-hidden="true"
                          className={`h-6 w-6 ${active ? "fill-current" : "text-slate-300"}`}
                        />
                      </button>
                    );
                  })}
                  <span aria-live="polite" className="ml-auto text-sm font-semibold text-slate-600">
                    {testimonialDraft.rating} / 5
                  </span>
                </div>
              </div>
              <div>
                <p className="label-text text-slate-700">
                  Photo <span className="font-normal normal-case tracking-normal">(optional)</span>
                </p>
                <label
                  htmlFor="testimonial-photo"
                  onDragOver={(event) => {
                    event.preventDefault();
                    setTestimonialPhotoDragActive(true);
                  }}
                  onDragLeave={(event) => {
                    const nextTarget = event.relatedTarget;
                    if (
                      !(nextTarget instanceof Node) ||
                      !event.currentTarget.contains(nextTarget)
                    ) {
                      setTestimonialPhotoDragActive(false);
                    }
                  }}
                  onDrop={handleTestimonialPhotoDrop}
                  className={`mt-2 flex min-h-[4.25rem] cursor-pointer items-center justify-center gap-3 rounded-xl border border-dashed p-3 transition-colors focus-within:ring-2 focus-within:ring-primary/30 ${
                    testimonialPhotoDragActive
                      ? "border-primary bg-blue-50"
                      : "border-slate-300 bg-slate-50/60 hover:border-primary/60"
                  }`}
                >
                  <input
                    ref={testimonialPhotoInputRef}
                    id="testimonial-photo"
                    name="photo"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleTestimonialPhotoChange}
                    disabled={testimonialPhotoProcessing}
                    aria-describedby="testimonial-photo-help"
                    className="sr-only"
                  />
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-primary shadow-sm">
                    {testimonialPhotoProcessing ? (
                      <span className="h-5 w-5 animate-spin rounded-full border-2 border-primary/25 border-t-primary" />
                    ) : (
                      <Upload aria-hidden="true" className="h-5 w-5" />
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-slate-800">
                      {testimonialPhotoProcessing
                        ? "Preparing your photo…"
                        : testimonialPhotoDragActive
                          ? "Drop your photo here"
                          : "Choose a photo or drag it here"}
                    </span>
                    <span className="mt-0.5 block text-xs font-normal text-slate-500">
                      JPG, PNG, or WebP · up to 10 MB
                    </span>
                  </span>
                </label>
                <p id="testimonial-photo-help" className="sr-only">
                  Your photo is optimized before upload.
                </p>
                {testimonialDraft.photo && (
                  <div className="mt-3 flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-2.5">
                    <img
                      src={testimonialDraft.photo}
                      alt="Selected testimonial portrait preview"
                      className="h-12 w-12 rounded-lg object-cover"
                    />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-700">
                      {testimonialPhotoName || "Selected photo"}
                    </span>
                    <button
                      type="button"
                      aria-label="Remove selected photo"
                      onClick={() => {
                        setTestimonialDraft((draft) => ({ ...draft, photo: "" }));
                        setTestimonialPhotoName("");
                        if (testimonialPhotoInputRef.current) {
                          testimonialPhotoInputRef.current.value = "";
                        }
                      }}
                      className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
                    >
                      <X aria-hidden="true" className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
              {testimonialSubmitError && (
                <p
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800 sm:col-span-2"
                >
                  <CircleAlert aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                  {testimonialSubmitError}
                </p>
              )}
              {testimonialSubmitSuccess && (
                <p
                  role="status"
                  className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 sm:col-span-2"
                >
                  <CheckCircle2 aria-hidden="true" className="h-4 w-4 shrink-0" />
                  {testimonialSubmitSuccess}
                </p>
              )}
              <div className="sm:col-span-2">
                <Button
                  type="submit"
                  disabled={testimonialSubmitting || testimonialPhotoProcessing}
                  className="w-full rounded-xl py-6 text-base font-bold shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary/25"
                >
                  {testimonialSubmitting ? "Submitting your story…" : "Submit Feedback"}
                </Button>
              </div>
            </form>
          </div>

          <div className="mx-auto mt-14 max-w-6xl border-t border-slate-200/80 pt-10">
            <div className="mb-7 text-center">
              <h3 className="font-display text-3xl font-extrabold text-charcoal sm:text-4xl">
                What Our Customers Say
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-600 sm:text-base">
                Real experiences from teams and players who trust JERSEYMINDS.
              </p>
            </div>
            {testimonialsError && (
              <p
                role="alert"
                className="mx-auto mt-6 max-w-2xl rounded-xl border border-destructive/20 bg-white p-4 text-center text-sm text-destructive shadow-sm"
              >
                {testimonialsError}
              </p>
            )}
            {testimonialsLoading ? (
              <p className="mt-8 text-center text-sm text-slate-500">Loading testimonials…</p>
            ) : testimonials.length > 0 ? (
              <div
                role={isTestimonialCarousel ? "region" : "list"}
                aria-label="Approved testimonials"
                aria-roledescription={isTestimonialCarousel ? "carousel" : undefined}
                tabIndex={isTestimonialCarousel ? 0 : undefined}
                className={
                  isTestimonialCarousel
                    ? "testimonial-marquee"
                    : `grid justify-items-center gap-6 ${
                        testimonials.length === 1
                          ? "grid-cols-1"
                          : testimonials.length === 2
                            ? "grid-cols-1 md:grid-cols-2"
                            : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
                      }`
                }
              >
                <div
                  className={isTestimonialCarousel ? "testimonial-marquee-track" : "contents"}
                  style={
                    isTestimonialCarousel
                      ? { animationDuration: `${Math.max(40, testimonials.length * 10)}s` }
                      : undefined
                  }
                >
                  <div
                    role={isTestimonialCarousel ? "list" : undefined}
                    aria-label={isTestimonialCarousel ? "Testimonials" : undefined}
                    className={isTestimonialCarousel ? "testimonial-marquee-group" : "contents"}
                  >
                    {testimonialCards}
                  </div>
                  {isTestimonialCarousel && (
                    <div
                      aria-hidden="true"
                      inert
                      className="testimonial-marquee-group testimonial-marquee-duplicate"
                    >
                      {testimonialCards}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              !testimonialsError && (
                <p className="mx-auto max-w-2xl rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                  No approved testimonials yet. Be the first to share your team’s experience.
                </p>
              )
            )}
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
