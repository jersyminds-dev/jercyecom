"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Check, Shirt, UsersRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BackButton } from "@/components/site/back-button";
import { SiteLayout } from "@/components/site/site-layout";

const REASONS = [
  {
    icon: UsersRound,
    title: "Team-first service",
    description:
      "We listen to your sport, squad and goals, then help you find options that fit the way you play.",
  },
  {
    icon: Shirt,
    title: "Made to make it yours",
    description:
      "Explore custom teamwear and a broad range of sports clothing, footwear and equipment.",
  },
  {
    icon: BadgeCheck,
    title: "Care in every detail",
    description:
      "From choosing the right kit to getting it ready for game day, we focus on quality and dependable support.",
  },
];

const PRODUCT_TYPES = [
  "Custom team kits",
  "Cricket and football wear",
  "Training apparel and tracksuits",
  "Sports footwear and equipment",
  "Accessories for training and match day",
];

function useSectionReveal() {
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return { ref, visible };
}

export function AboutUsPage() {
  const reasonsReveal = useSectionReveal();
  const offerReveal = useSectionReveal();

  return (
    <SiteLayout>
      <div className="overflow-hidden">
        <section className="relative isolate overflow-hidden bg-gradient-to-br from-[#080d18] via-charcoal to-[#10234a] text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_78%_38%,rgba(37,99,235,0.24),transparent_45%)]"
          />
          <div className="container-page relative grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[0.92fr_1.08fr] lg:gap-14 lg:py-20">
            <div className="hero-copy-enter max-w-2xl">
              <BackButton variant="dark" fallbackHref="/" className="mb-5" />
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
                Our story
              </p>
              <h1 className="mt-4 max-w-[14ch] font-display text-5xl font-bold leading-[0.98] sm:text-6xl lg:text-7xl">
                Made for the <span className="text-blue-300">love of the game.</span>
              </h1>
              <p className="mt-6 max-w-xl text-base leading-7 text-slate-200/85 sm:text-lg sm:leading-8">
                JERSEYMINDS helps athletes, clubs and teams find sportswear and equipment that feels
                right for the way they play. From everyday training to match day, we make it easier
                to get your team ready.
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link
                  href="/custom-teamwear"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/20 transition-all hover:-translate-y-0.5 hover:bg-primary-dark hover:shadow-primary/30"
                >
                  Explore teamwear
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex min-h-12 items-center justify-center rounded-lg border border-white/25 bg-white/[0.03] px-5 py-3 text-sm font-bold text-white transition-all hover:border-white/60 hover:bg-white/10"
                >
                  Talk to us
                </Link>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-2xl">
              <div className="absolute -bottom-4 -left-4 h-2/3 w-2/3 rounded-[2rem] bg-gradient-to-br from-primary to-sky-400/70" />
              <div className="relative overflow-hidden rounded-[1.75rem] border border-white/15 bg-white/5 shadow-[0_32px_80px_-24px_rgba(0,0,0,0.65)]">
                <Image
                  src="/images/about-us.jpg"
                  alt="The JERCYMINDS team at their showroom, surrounded by sports awards and certificates."
                  width={1152}
                  height={864}
                  loading="eager"
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="aspect-[4/3] w-full object-cover object-center"
                />
              </div>
              <div className="absolute -bottom-5 right-4 rounded-2xl border border-white/70 bg-white px-5 py-3.5 text-charcoal shadow-xl sm:right-7">
                <p className="font-sans text-lg font-bold">Gear up. Show up.</p>
                <p className="text-xs text-slate-500">For every team and every game</p>
              </div>
            </div>
          </div>
        </section>

        <section className="container-page grid gap-8 py-16 sm:py-24 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16">
          <div className="border-l-2 border-primary/70 pl-5 sm:pl-7">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Who we are</p>
            <h2 className="mt-3 font-display text-4xl font-bold leading-tight text-charcoal sm:text-5xl">
              Built around teams, sport and ambition.
            </h2>
          </div>
          <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 via-white to-blue-50/60 p-6 shadow-sm sm:p-9">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-primary/[0.08] blur-3xl"
            />
            <div className="relative space-y-5 text-base leading-8 text-slate-600 sm:text-lg">
              <p>
                The right kit can help a team feel united and ready to compete. We bring together
                sportswear, equipment and custom teamwear so players can focus on what they came to
                do: play their game.
              </p>
              <p>
                Whether you are putting together a club kit, choosing training essentials or looking
                for equipment for your sport, our team is here to help you compare options and find
                a practical fit for your needs.
              </p>
            </div>
          </div>
        </section>

        <section
          ref={reasonsReveal.ref}
          className="relative isolate overflow-hidden bg-slate-50 py-16 sm:py-20"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_12%_18%,rgba(37,99,235,0.07),transparent_28%),radial-gradient(circle_at_92%_82%,rgba(37,99,235,0.06),transparent_28%)]"
          />
          <div className="container-page relative">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-primary">
                The JERCYMINDS difference
              </p>
              <h2 className="mt-3 font-display text-4xl font-bold text-charcoal sm:text-5xl">
                Here for your next big moment
              </h2>
              <p className="mt-4 text-base leading-7 text-slate-600">
                Good gear is only part of the picture. We bring thoughtful service and a team
                mindset to every step.
              </p>
            </div>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {REASONS.map(({ icon: Icon, title, description }, index) => (
                <div
                  key={title}
                  className={`h-full transition-all duration-500 ease-out ${
                    reasonsReveal.visible
                      ? "translate-y-0 scale-100 opacity-100"
                      : "translate-y-6 scale-[0.97] opacity-0"
                  }`}
                  style={{ transitionDelay: reasonsReveal.visible ? `${index * 100}ms` : "0ms" }}
                >
                  <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-white via-white to-blue-50/70 p-6 shadow-sm transition-all duration-300 ease-out hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg sm:p-8">
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary/30 via-primary to-sky-300"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-primary/10 opacity-40 blur-2xl transition-opacity duration-500 group-hover:opacity-100"
                    />
                    <div className="relative flex items-start justify-between">
                      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/10 transition-all duration-300 group-hover:rotate-[-4deg] group-hover:bg-primary group-hover:text-white">
                        <Icon className="h-6 w-6" aria-hidden="true" />
                      </span>
                      <span
                        aria-hidden="true"
                        className="font-display text-5xl font-semibold leading-none text-slate-100 transition-colors group-hover:text-primary/15"
                      >
                        0{index + 1}
                      </span>
                    </div>
                    <h3 className="relative mt-5 font-display text-2xl font-semibold text-charcoal transition-colors duration-300 group-hover:text-primary">
                      {title}
                    </h3>
                    <p className="relative mt-3 flex-1 text-[15px] leading-7 text-slate-600">
                      {description}
                    </p>
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 bg-gradient-to-r from-primary to-sky-400 transition-transform duration-300 ease-out group-hover:scale-x-100"
                    />
                  </article>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section
          ref={offerReveal.ref}
          className="container-page grid gap-10 py-16 sm:py-20 lg:grid-cols-2 lg:items-center"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              What we offer
            </p>
            <h2 className="mt-3 font-display text-4xl font-bold leading-tight text-charcoal sm:text-5xl">
              Everything your game calls for
            </h2>
            <p className="mt-4 max-w-xl text-base leading-7 text-slate-600">
              Find a starting point for your team, your training and the sports you love.
            </p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2">
            {PRODUCT_TYPES.map((product, index) => (
              <li
                key={product}
                className={`transition-all duration-500 ease-out ${
                  offerReveal.visible
                    ? "translate-y-0 scale-100 opacity-100"
                    : "translate-y-4 scale-[0.97] opacity-0"
                }`}
                style={{ transitionDelay: offerReveal.visible ? `${index * 80}ms` : "0ms" }}
              >
                <div className="group flex min-h-[76px] items-center gap-3 rounded-xl border border-slate-200/90 bg-white px-4 py-3.5 text-sm font-semibold text-charcoal shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-blue-50/50 hover:text-primary hover:shadow-md">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary/10 to-sky-100 text-primary ring-1 ring-primary/10 transition-all group-hover:from-primary group-hover:to-primary group-hover:text-white">
                    <Check aria-hidden="true" className="h-4 w-4" />
                  </span>
                  <span className="leading-6">{product}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-charcoal py-10 text-white sm:py-14">
          <div className="container-page">
            <div className="relative isolate flex flex-col items-start justify-between gap-7 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-charcoal-soft via-charcoal to-[#10234a] px-6 py-9 shadow-2xl sm:flex-row sm:items-center sm:px-10 sm:py-11">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border border-white/10"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -right-4 -top-12 h-48 w-48 rounded-full border border-white/10"
              />
              <span
                aria-hidden="true"
                className="absolute bottom-8 left-0 top-8 w-1 rounded-r-full bg-primary"
              />
              <div className="relative">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-300">
                  Your team. Your identity.
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold sm:text-4xl">
                  Let’s get your team game-ready.
                </h2>
              </div>
              <Link
                href="/custom-teamwear"
                className="relative inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/20 transition-colors hover:bg-primary-dark"
              >
                Start with custom teamwear
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </SiteLayout>
  );
}
