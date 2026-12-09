"use client";

import { useEffect, useState } from "react";
import { BackButton } from "@/components/site/back-button";
import { isCertificateShowcaseList } from "@/lib/client-validation";
import type { CertificateShowcaseItem } from "@/lib/types";

export function CertificatesPage() {
  const [certificates, setCertificates] = useState<CertificateShowcaseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/certificates", { cache: "no-store" })
      .then(async (response) => {
        let body: unknown;
        try {
          body = await response.json();
        } catch {
          throw new Error("The certificates service returned an invalid response.");
        }
        if (!response.ok) {
          const message =
            typeof body === "object" &&
            body !== null &&
            "error" in body &&
            typeof body.error === "string"
              ? body.error
              : "Could not load certificates.";
          throw new Error(message);
        }
        const items =
          typeof body === "object" && body !== null && "certificates" in body
            ? body.certificates
            : undefined;
        if (!isCertificateShowcaseList(items)) {
          throw new Error("The certificates service returned invalid data.");
        }
        return items;
      })
      .then((items) => {
        if (!cancelled) setCertificates(items);
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : "Could not load certificates.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="min-h-[65vh] bg-gradient-to-br from-teal-600 via-cyan-500 to-cyan-400">
      <div className="container-page py-12 sm:py-16">
        <BackButton fallbackHref="/" className="mb-6" />
        <h1 className="mb-10 text-center font-display text-4xl font-extrabold text-charcoal sm:text-5xl">
          Certificates
        </h1>

        {loading ? (
          <p className="py-12 text-center text-sm text-charcoal/70">Loading certificates…</p>
        ) : error ? (
          <p role="alert" className="rounded-xl border border-red-200 bg-white/90 px-4 py-6 text-center text-sm text-red-700">
            {error}
          </p>
        ) : certificates.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {certificates.map((certificate) => (
              <article
                key={certificate.id}
                className="overflow-hidden rounded-xl border border-white/50 bg-white shadow-lg shadow-cyan-950/10"
              >
                <a
                  href={certificate.image}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`View certificate: ${certificate.name}`}
                  className="block aspect-[3/4] bg-white"
                >
                  <img
                    src={certificate.image}
                    alt={certificate.name}
                    loading="lazy"
                    className="h-full w-full object-contain p-2 transition-transform duration-300 hover:scale-[1.02]"
                  />
                </a>
                <div className="p-4">
                  <h2 className="font-semibold text-charcoal">{certificate.name}</h2>
                  {certificate.caption && (
                    <p className="mt-1 text-sm text-muted-foreground">{certificate.caption}</p>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-white/70 bg-white/80 px-4 py-12 text-center text-sm text-charcoal/70">
            Certificates will appear here soon.
          </p>
        )}
      </div>
    </div>
  );
}
