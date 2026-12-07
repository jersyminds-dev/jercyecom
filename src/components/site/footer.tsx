"use client";

import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { getUniqueCategories, useStore } from "@/lib/store";

export function Footer() {
  const { categories, settings } = useStore();
  const displayCategories = getUniqueCategories(categories);

  return (
    <footer className="bg-charcoal text-white">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Link
            href="/"
            aria-label="Jersey Minds Home"
            className="inline-flex items-center rounded-xl bg-white px-3.5 py-2 shadow-md ring-1 ring-white/15 transition-opacity hover:opacity-95"
          >
            <img
              src="/images/logo%20(1).svg?v=2"
              alt="Jersey Minds — Custom Sports & Corporate Jerseys"
              width={981}
              height={683}
              className="h-20 w-auto object-contain sm:h-24"
            />
          </Link>
          <p className="mt-3 text-xs font-semibold uppercase tracking-[0.2em] text-white/60">
            Design Your Team. Define Your Identity.
          </p>
          <p className="mt-4 text-sm leading-relaxed text-white/70">
            Custom teamwear and premium sportswear, made for every team — from local clubs to
            national squads.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-bold tracking-widest text-primary">Shop</h3>
          <ul className="mt-4 space-y-2 text-sm text-white/75">
            {displayCategories.slice(0, 6).map((c) => (
              <li key={c.id}>
                <Link
                  href={`/shop?category=${encodeURIComponent(c.slug)}`}
                  className="transition-colors hover:text-white"
                >
                  {c.name}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/shop"
                className="font-semibold text-white transition-colors hover:text-primary"
              >
                All Categories
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold tracking-widest text-primary">Company</h3>
          <ul className="mt-4 space-y-2 text-sm text-white/75">
            <li>
              <Link href="/" className="transition-colors hover:text-white">
                Home
              </Link>
            </li>
            <li>
              <Link href="/custom-teamwear" className="transition-colors hover:text-white">
                Custom Teamwear
              </Link>
            </li>
            <li>
              <Link href="/about-us" className="transition-colors hover:text-white">
                About Us
              </Link>
            </li>
            <li>
              <Link href="/contact" className="transition-colors hover:text-white">
                Contact Us
              </Link>
            </li>
            <li>
              <Link href="/cart" className="transition-colors hover:text-white">
                Cart
              </Link>
            </li>
            <li>
              <Link
                href="/admin/login"
                className="font-semibold text-white transition-colors hover:text-primary"
              >
                Admin Login
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold tracking-widest text-primary">Get in Touch</h3>
          <ul className="mt-4 space-y-3 text-sm text-white/75">
            {settings.contactPhone.trim() && (
              <li className="flex gap-3">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>{settings.contactPhone}</span>
              </li>
            )}
            {settings.contactEmail.trim() && (
              <li className="flex gap-3">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>{settings.contactEmail}</span>
              </li>
            )}
            {settings.contactAddress.trim() && (
              <li className="flex gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>{settings.contactAddress}</span>
              </li>
            )}
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-page flex flex-col items-center justify-between gap-2 py-5 text-xs text-white/50 sm:flex-row">
          <span>© {new Date().getFullYear()} JERZCRAFT. All rights reserved.</span>
          <span>Online payment is unavailable; orders are recorded without collecting payment.</span>
        </div>
      </div>
    </footer>
  );
}
