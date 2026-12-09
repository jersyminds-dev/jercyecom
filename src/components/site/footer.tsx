"use client";

import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { useStore } from "@/lib/store";

const FOOTER_CONTACT_FALLBACK = {
  phone: "086990 09165",
  email: "info@jerseyminds.com",
  address: "31-B, New Adarsh Nagar, Basti Nau, J.P. Nagar, Jalandhar, Punjab 144002",
} as const;

const LEGACY_CONTACT_VALUES = new Set([
  "+91 98765 43210",
  "hello@jerzova.com",
  "JERSEYMINDS Sportswear, Plot 14, Textile Park Road, Surat, Gujarat 395002",
  "JERZCRAFT Sportswear, Plot 14, Textile Park Road, Surat, Gujarat 395002",
  "JERZOVA Sportswear, Plot 14, Textile Park Road, Surat, Gujarat 395002",
]);

function resolveFooterField(value: string, fallback: string): string {
  const trimmed = value.trim();
  return !trimmed || LEGACY_CONTACT_VALUES.has(trimmed) ? fallback : trimmed;
}

export function Footer() {
  const { settings } = useStore();
  const contactPhone = resolveFooterField(settings.contactPhone, FOOTER_CONTACT_FALLBACK.phone);
  const contactEmail = resolveFooterField(settings.contactEmail, FOOTER_CONTACT_FALLBACK.email);
  const contactAddress = resolveFooterField(
    settings.contactAddress,
    FOOTER_CONTACT_FALLBACK.address,
  );

  return (
    <footer className="border-t border-white/10 bg-charcoal text-white">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_minmax(10rem,0.8fr)_minmax(15rem,1fr)] lg:gap-14">
        <div className="sm:col-span-2 lg:col-span-1 lg:max-w-xs">
          <Link
            href="/"
            aria-label="JERSEYMINDS Home"
            className="inline-flex items-center rounded-xl bg-[#F5F0E6] px-4 py-2.5 shadow-md ring-1 ring-white/10 transition-opacity hover:opacity-95"
          >
            <img
              src="/images/logo%20(1).svg?v=2"
              alt="JERSEYMINDS — Custom Sports & Corporate Jerseys"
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
            <li className="flex items-start gap-3">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <a
                href={`tel:${contactPhone.replace(/\s+/g, "")}`}
                className="transition-colors hover:text-white"
              >
                {contactPhone}
              </a>
            </li>
            <li className="flex items-start gap-3">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <a href={`mailto:${contactEmail}`} className="transition-colors hover:text-white">
                {contactEmail}
              </a>
            </li>
            <li className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span className="leading-relaxed">{contactAddress}</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-page flex flex-col items-center justify-between gap-2 py-5 text-xs text-white/50 sm:flex-row">
          <span>© {new Date().getFullYear()} JERSEYMINDS. All rights reserved.</span>
          <span>Our team will contact you to confirm submitted orders.</span>
        </div>
      </div>
    </footer>
  );
}
