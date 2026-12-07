import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Shirt, UsersRound } from "lucide-react";
import { SiteLayout } from "@/components/site/site-layout";

export const metadata: Metadata = {
  title: "About Us — JERZCRAFT",
  description:
    "Discover JERZCRAFT: sportswear, team kits and equipment selected to help athletes and teams play with confidence.",
};

const reasons = [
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

const productTypes = [
  "Custom team kits",
  "Cricket and football wear",
  "Training apparel and tracksuits",
  "Sports footwear and equipment",
  "Accessories for training and match day",
];

export default function AboutUsPage() {
  return (
    <SiteLayout>
      <div className="overflow-hidden">
        <section className="bg-charcoal text-white">
          <div className="container-page grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[0.92fr_1.08fr] lg:gap-14 lg:py-20">
            <div className="max-w-2xl">
              <p className="text-sm font-bold uppercase tracking-[0.22em] text-primary">
                Our story
              </p>
              <h1 className="mt-4 font-display text-5xl font-extrabold uppercase leading-[0.98] sm:text-6xl lg:text-7xl">
                Made for the love of the game.
              </h1>
              <p className="mt-6 max-w-xl text-base leading-7 text-white/75 sm:text-lg sm:leading-8">
                JERZCRAFT helps athletes, clubs and teams find sportswear and equipment that feels
                right for the way they play. From everyday training to match day, we make it easier
                to get your team ready.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/custom-teamwear"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-primary px-5 py-3 text-sm font-bold uppercase tracking-wide text-primary-foreground transition-colors hover:bg-primary-dark"
                >
                  Explore teamwear
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex min-h-12 items-center justify-center rounded-md border border-white/30 px-5 py-3 text-sm font-bold uppercase tracking-wide text-white transition-colors hover:border-white hover:bg-white/10"
                >
                  Talk to us
                </Link>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-2xl">
              <div className="absolute -bottom-4 -left-4 h-2/3 w-2/3 rounded-3xl bg-primary/80" />
              <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-white/5 shadow-2xl">
                <Image
                  src="/images/about-us.jpg"
                  alt="The JERZCRAFT team at their showroom, surrounded by sports awards and certificates."
                  width={1152}
                  height={864}
                  loading="eager"
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="aspect-[4/3] w-full object-cover object-center"
                />
              </div>
              <div className="absolute -bottom-5 right-4 rounded-xl border border-slate-200 bg-white px-5 py-3 text-charcoal shadow-lg sm:right-7">
                <p className="font-display text-lg font-bold uppercase">Gear up. Show up.</p>
                <p className="text-xs text-slate-500">For every team and every game</p>
              </div>
            </div>
          </div>
        </section>

        <section className="container-page grid gap-8 py-16 sm:py-20 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-primary">Who we are</p>
            <h2 className="mt-3 font-display text-4xl font-bold uppercase leading-tight text-charcoal sm:text-5xl">
              Built around teams, sport and ambition.
            </h2>
          </div>
          <div className="space-y-5 text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
            <p>
              The right kit can help a team feel united and ready to compete. We bring together
              sportswear, equipment and custom teamwear so players can focus on what they came to
              do: play their game.
            </p>
            <p>
              Whether you are putting together a club kit, choosing training essentials or looking
              for equipment for your sport, our team is here to help you compare options and find a
              practical fit for your needs.
            </p>
          </div>
        </section>

        <section className="bg-slate-50 py-16 sm:py-20">
          <div className="container-page">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-primary">
                The JERZCRAFT difference
              </p>
              <h2 className="mt-3 font-display text-4xl font-bold uppercase text-charcoal sm:text-5xl">
                Here for your next big moment
              </h2>
              <p className="mt-4 text-base leading-7 text-slate-600">
                Good gear is only part of the picture. We bring thoughtful service and a team
                mindset to every step.
              </p>
            </div>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {reasons.map(({ icon: Icon, title, description }) => (
                <article
                  key={title}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md sm:p-8"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 font-display text-2xl font-bold uppercase text-charcoal">
                    {title}
                  </h3>
                  <p className="mt-3 text-sm leading-6 text-slate-600">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="container-page grid gap-10 py-16 sm:py-20 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-primary">
              What we offer
            </p>
            <h2 className="mt-3 font-display text-4xl font-bold uppercase leading-tight text-charcoal sm:text-5xl">
              Everything your game calls for
            </h2>
            <p className="mt-4 max-w-xl text-base leading-7 text-slate-600">
              Find a starting point for your team, your training and the sports you love.
            </p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {productTypes.map((product) => (
              <li
                key={product}
                className="flex min-h-16 items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-charcoal shadow-sm"
              >
                <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />
                {product}
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-charcoal py-14 text-white sm:py-16">
          <div className="container-page flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-primary">
                Your team. Your identity.
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold uppercase sm:text-4xl">
                Let’s get your team game-ready.
              </h2>
            </div>
            <Link
              href="/custom-teamwear"
              className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-5 py-3 text-sm font-bold uppercase tracking-wide text-primary-foreground transition-colors hover:bg-primary-dark"
            >
              Start with custom teamwear
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </div>
    </SiteLayout>
  );
}
