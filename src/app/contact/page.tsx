"use client";

import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { SiteLayout } from "@/components/site/site-layout";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";

export default function ContactPage() {
  const { settings } = useStore();
  return (
    <SiteLayout>
      <section className="container-page py-14">
        <p className="text-xs font-bold uppercase tracking-[0.3em] text-primary">
          We’re here to help
        </p>
        <h1 className="mt-3 font-display text-4xl font-extrabold">Contact JERZCRAFT</h1>
        <p className="mt-3 max-w-xl text-muted-foreground">
          Questions about sizing, an existing order or a custom team kit? Get in touch with us.
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <a
            className="rounded-xl border border-border bg-card p-5"
            href={`tel:${settings.contactPhone}`}
          >
            <Phone className="mb-3 text-primary" />
            {settings.contactPhone}
          </a>
          <a
            className="rounded-xl border border-border bg-card p-5"
            href={`mailto:${settings.contactEmail}`}
          >
            <Mail className="mb-3 text-primary" />
            {settings.contactEmail}
          </a>
          <div className="rounded-xl border border-border bg-card p-5">
            <MapPin className="mb-3 text-primary" />
            {settings.contactAddress}
          </div>
        </div>
        <Button asChild className="mt-8">
          <Link href="/custom-teamwear">Request custom teamwear</Link>
        </Button>
      </section>
    </SiteLayout>
  );
}
