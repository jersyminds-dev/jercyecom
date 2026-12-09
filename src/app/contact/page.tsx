"use client";

import Link from "next/link";
import { Mail, MapPin, Phone, Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import { BackButton } from "@/components/site/back-button";
import { SiteLayout } from "@/components/site/site-layout";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";

export default function ContactPage() {
  const { settings } = useStore();
  const [emailNotice, setEmailNotice] = useState("");
  const [noticeIsSuccess, setNoticeIsSuccess] = useState(false);
  const [sending, setSending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const form = event.currentTarget;
    setEmailNotice("");
    setNoticeIsSuccess(false);
    setSending(true);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(formData.get("name") ?? ""),
          phone: String(formData.get("phone") ?? ""),
          email: String(formData.get("email") ?? ""),
          description: String(formData.get("description") ?? ""),
        }),
      });
      const result = (await response.json()) as {
        error?: string;
        success?: boolean;
        emailSent?: boolean;
      };
      if (!response.ok || !result.success) {
        setEmailNotice(result.error ?? "Your message could not be sent. Please try again.");
        return;
      }
      form.reset();
      setNoticeIsSuccess(true);
      setEmailNotice(
        result.emailSent
          ? "Thanks for contacting us. Your message has been sent and saved for our team."
          : "Your message has been saved for our team. Email notification is unavailable right now, so you do not need to submit again.",
      );
    } catch {
      setEmailNotice("Could not send your message. Check your connection and try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <SiteLayout>
      <section className="container-page py-14">
        <BackButton fallbackHref="/" className="mb-5" />
        <p className="text-xs font-bold uppercase tracking-[0.3em] text-primary">
          We’re here to help
        </p>
        <h1 className="mt-3 font-display text-4xl font-extrabold">Contact JERSEYMINDS</h1>
        <p className="mt-3 max-w-xl text-muted-foreground">
          Questions about sizing, an existing order or a custom team kit? Get in touch with us.
        </p>
        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="space-y-4">
            {settings.contactPhone.trim() && (
              <a
                className="block rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary"
                href={`tel:${settings.contactPhone}`}
              >
                <Phone className="mb-3 text-primary" />
                <span className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Call us
                </span>
                <span className="mt-1 block font-semibold">{settings.contactPhone}</span>
              </a>
            )}
            {settings.contactEmail.trim() && (
              <a
                className="block rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary"
                href={`mailto:${settings.contactEmail}`}
              >
                <Mail className="mb-3 text-primary" />
                <span className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Email us
                </span>
                <span className="mt-1 block font-semibold">{settings.contactEmail}</span>
              </a>
            )}
            {settings.contactAddress.trim() && (
              <div className="rounded-xl border border-border bg-card p-5">
                <MapPin className="mb-3 text-primary" />
                <span className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Visit us
                </span>
                <span className="mt-1 block font-semibold">{settings.contactAddress}</span>
              </div>
            )}
            <Button asChild className="mt-2">
              <Link href="/custom-teamwear">Request custom teamwear</Link>
            </Button>
          </div>

          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-7"
          >
            <h2 className="font-display text-2xl font-bold">Send us a message</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Send your question directly to our team.
            </p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold">
                Name <span className="text-destructive">*</span>
                <input
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  maxLength={100}
                  placeholder="Your name"
                  className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2.5 font-normal outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                />
              </label>
              <label className="text-sm font-semibold">
                Contact number <span className="text-destructive">*</span>
                <input
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  required
                  maxLength={30}
                  placeholder="Your phone number"
                  className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2.5 font-normal outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                />
              </label>
              <label className="text-sm font-semibold sm:col-span-2">
                Email <span className="text-destructive">*</span>
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                  placeholder="you@example.com"
                  className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2.5 font-normal outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                />
              </label>
              <label className="text-sm font-semibold sm:col-span-2">
                Description <span className="text-destructive">*</span>
                <textarea
                  name="description"
                  required
                  rows={5}
                  maxLength={3000}
                  placeholder="How can we help?"
                  className="mt-1.5 w-full resize-y rounded-lg border border-input bg-background px-3 py-2.5 font-normal outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                />
              </label>
            </div>
            {emailNotice && (
              <p
                role="status"
                className={`mt-4 text-sm ${noticeIsSuccess ? "text-emerald-700" : "text-destructive"}`}
              >
                {emailNotice}
              </p>
            )}
            <Button type="submit" className="mt-5" disabled={sending}>
              <Send className="h-4 w-4" />
              {sending ? "Sending…" : "Send message"}
            </Button>
          </form>
        </div>
      </section>
    </SiteLayout>
  );
}
