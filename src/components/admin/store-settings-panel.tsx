"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Globe, Mail, MapPin, Phone, RotateCcw, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { WebsiteSettings } from "@/lib/types";

interface StoreSettingsPanelProps {
  settings: WebsiteSettings;
  onSave: (patch: Partial<WebsiteSettings>) => Promise<void>;
  onNotice: (message: string) => void;
}

/**
 * Controlled store settings editor synced to async Store hydration so saved
 * storefront & contact fields populate reliably and report real API errors.
 */
export function StoreSettingsPanel({ settings, onSave, onNotice }: StoreSettingsPanelProps) {
  const [announcement, setAnnouncement] = useState(settings.announcement);
  const [heroTitle, setHeroTitle] = useState(settings.heroTitle);
  const [heroSubtitle, setHeroSubtitle] = useState(settings.heroSubtitle);
  const [freeShippingAbove, setFreeShippingAbove] = useState(String(settings.freeShippingAbove));
  const [contactEmail, setContactEmail] = useState(settings.contactEmail);
  const [contactPhone, setContactPhone] = useState(settings.contactPhone);
  const [contactAddress, setContactAddress] = useState(settings.contactAddress);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setAnnouncement(settings.announcement);
    setHeroTitle(settings.heroTitle);
    setHeroSubtitle(settings.heroSubtitle);
    setFreeShippingAbove(String(settings.freeShippingAbove));
    setContactEmail(settings.contactEmail);
    setContactPhone(settings.contactPhone);
    setContactAddress(settings.contactAddress);
  }, [settings]);

  function resetDraft() {
    setAnnouncement(settings.announcement);
    setHeroTitle(settings.heroTitle);
    setHeroSubtitle(settings.heroSubtitle);
    setFreeShippingAbove(String(settings.freeShippingAbove));
    setContactEmail(settings.contactEmail);
    setContactPhone(settings.contactPhone);
    setContactAddress(settings.contactAddress);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      await onSave({
        announcement: announcement.trim(),
        heroTitle: heroTitle.trim(),
        heroSubtitle: heroSubtitle.trim(),
        contactEmail: contactEmail.trim(),
        contactPhone: contactPhone.trim(),
        contactAddress: contactAddress.trim(),
        freeShippingAbove: Math.max(0, Number(freeShippingAbove) || 0),
      });
      onNotice("Store settings saved.");
    } catch (error) {
      onNotice(error instanceof Error ? error.message : "Could not save store settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-primary">
              <Globe className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">
                Storefront &amp; messaging
              </h2>
              <p className="text-xs text-slate-500">
                Configure homepage copy, announcements, and shipping thresholds.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Announcement bar
              <input
                name="announcement"
                value={announcement}
                onChange={(event) => setAnnouncement(event.target.value)}
                placeholder="Custom Sports & Corporate Jerseys · Fast Pan-India Dispatch"
                className="field mt-1.5 font-normal normal-case tracking-normal"
              />
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Homepage headline
                <input
                  name="heroTitle"
                  value={heroTitle}
                  onChange={(event) => setHeroTitle(event.target.value)}
                  placeholder="Design Your Team. Define Your Identity."
                  className="field mt-1.5 font-normal normal-case tracking-normal"
                />
              </label>

              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Free shipping threshold (₹)
                <input
                  name="freeShippingAbove"
                  type="number"
                  min="0"
                  value={freeShippingAbove}
                  onChange={(event) => setFreeShippingAbove(event.target.value)}
                  className="field mt-1.5 font-normal normal-case tracking-normal"
                />
              </label>
            </div>

            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Homepage subtitle
              <textarea
                name="heroSubtitle"
                rows={3}
                value={heroSubtitle}
                onChange={(event) => setHeroSubtitle(event.target.value)}
                placeholder="Premium sportswear and fully customised team kits."
                className="field mt-1.5 resize-y font-normal normal-case tracking-normal"
              />
            </label>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
              <Phone className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">Contact information</h2>
              <p className="text-xs text-slate-500">
                Displayed across the website footer and Contact Us page.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                Contact email
              </span>
              <input
                name="contactEmail"
                type="email"
                value={contactEmail}
                onChange={(event) => setContactEmail(event.target.value)}
                placeholder="info@jerseyminds.com"
                className="field mt-1.5 font-normal normal-case tracking-normal"
              />
            </label>

            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                Contact phone
              </span>
              <input
                name="contactPhone"
                value={contactPhone}
                onChange={(event) => setContactPhone(event.target.value)}
                placeholder="086990 09165"
                className="field mt-1.5 font-normal normal-case tracking-normal"
              />
            </label>

            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                Contact address
              </span>
              <textarea
                name="contactAddress"
                rows={3}
                value={contactAddress}
                onChange={(event) => setContactAddress(event.target.value)}
                placeholder="31-B, New Adarsh Nagar, Basti Nau, J.P. Nagar, Jalandhar, Punjab 144002"
                className="field mt-1.5 resize-y font-normal normal-case tracking-normal"
              />
            </label>
          </div>
        </section>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
        <Button type="button" variant="outline" onClick={resetDraft} disabled={saving}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Reset changes
        </Button>
        <Button type="submit" disabled={saving}>
          <Save className="h-4 w-4" aria-hidden="true" />
          {saving ? "Saving…" : "Save settings"}
        </Button>
      </div>
    </form>
  );
}
