"use client";

import Link from "next/link";
import { ArrowRight, Mail, MapPin, Phone } from "lucide-react";
import { useStore } from "@/lib/store";

export function Footer() {
  const { settings } = useStore();
  const hasContactInfo =
    Boolean(settings.contactPhone.trim()) ||
    Boolean(settings.contactEmail.trim()) ||
    Boolean(settings.contactAddress.trim());

  return (
    <footer className="border-t border-white/10 bg-charcoal text-white">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:flex lg:items-start lg:justify-between lg:gap-12">
        <div className="sm:col-span-2 lg:max-w-xs">
          <Link
            href="/"
            aria-label="Jersey Minds Home"
            className="inline-flex items-center rounded-xl bg-[#F5F0E6] px-4 py-2.5 shadow-md ring-1 ring-white/10 transition-opacity hover:opacity-95"
          >
            <img
              src="/images/logo%20(1).svg?v=2"
              alt="Jersey Minds — Custom Sports & Corporate Jerseys"
              width={981}
              height={683}
              className="h-20 w-auto object-contain sm:h-[88px]"
            />
          </Link>
          <p className="mt-4 text-xs font-semibold uppercase tracking-[0.2em] text-white/60">
            Design Your Team. Define Your Identity.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-white/70">
            Custom teamwear and premium sportswear, made for every team — from local clubs to
            national squads.
          </p>
        </div>

        <div className="lg:min-w-[160px]">
          <h3 className="border-b border-white/15 pb-3 text-xs font-bold uppercase tracking-[0.2em] text-primary">
            Company
          </h3>
          <ul className="mt-4 space-y-3 text-sm text-white/80">
            <li>
              <Link href="/" className="inline-block transition-colors hover:text-white">
                Home
              </Link>
            </li>
            <li>
              <Link
                href="/custom-teamwear"
                className="inline-block transition-colors hover:text-white"
              >
                Custom Teamwear
              </Link>
            </li>
            <li>
              <Link href="/about-us" className="inline-block transition-colors hover:text-white">
                About Us
              </Link>
            </li>
            <li>
              <Link href="/contact" className="inline-block transition-colors hover:text-white">
                Contact Us
              </Link>
            </li>
            <li>
              <Link href="/cart" className="inline-block transition-colors hover:text-white">
                Cart
              </Link>
            </li>
          </ul>
        </div>

        <div className="lg:max-w-xs">
          <h3 className="border-b border-white/15 pb-3 text-xs font-bold uppercase tracking-[0.2em] text-primary">
            Get in Touch
          </h3>
          <ul className="mt-4 space-y-3 text-sm text-white/80">
            {settings.contactPhone.trim() && (
              <li className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>{settings.contactPhone}</span>
              </li>
            )}
            {settings.contactEmail.trim() && (
              <li className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>{settings.contactEmail}</span>
              </li>
            )}
            {settings.contactAddress.trim() && (
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span className="leading-relaxed">{settings.contactAddress}</span>
              </li>
            )}
            {!hasContactInfo && (
              <li>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-1.5 text-white/80 transition-colors hover:text-white"
                >
                  Message our team <ArrowRight className="h-3.5 w-3.5 text-primary" />
                </Link>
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
