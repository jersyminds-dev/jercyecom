"use client";

import { useEffect, useState } from "react";
import { Maximize2, Minimize2 } from "lucide-react";
import { BackButton } from "@/components/site/back-button";
import { isCatalogueList } from "@/lib/catalogue-validation";
import type { CatalogueItem } from "@/lib/types";

interface CatalogueResponse {
  catalogues: CatalogueItem[];
  revision: number;
  error?: string;
}

function isCatalogueResponse(value: unknown): value is CatalogueResponse {
  return (
    typeof value === "object" &&
    value !== null &&
    "catalogues" in value &&
    isCatalogueList(value.catalogues) &&
    "revision" in value &&
    typeof value.revision === "number" &&
    (!("error" in value) || typeof value.error === "string")
  );
}

function getCatalogueSource(catalogue: CatalogueItem): string {
  if (catalogue.pdfUrl) return catalogue.pdfUrl;
  return `/api/catalogues/${encodeURIComponent(catalogue.id)}/file`;
}

export function CataloguesPage() {
  const [catalogues, setCatalogues] = useState<CatalogueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [maximizedId, setMaximizedId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/catalogues", { cache: "no-store" })
      .then(async (response) => {
        let body: unknown;
        try {
          body = await response.json();
        } catch {
          throw new Error("The catalogues service returned an invalid response.");
        }
        if (!response.ok) {
          const message =
            typeof body === "object" &&
            body !== null &&
            "error" in body &&
            typeof body.error === "string"
              ? body.error
              : "Could not load catalogues.";
          throw new Error(message);
        }
        if (!isCatalogueResponse(body)) {
          throw new Error("The catalogues service returned invalid data.");
        }
        return body.catalogues;
      })
      .then((items) => {
        if (!cancelled) setCatalogues(items);
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : "Could not load catalogues.");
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
    <div className="container-page py-12 sm:py-16">
      <BackButton fallbackHref="/" className="mb-6" />
      <h1 className="mb-10 text-center font-display text-4xl font-extrabold sm:text-5xl">
        Catalogues PDF
      </h1>

      {loading ? (
        <p className="py-12 text-center text-sm text-muted-foreground">Loading catalogues…</p>
      ) : error ? (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-6 text-center text-sm text-red-700"
        >
          {error}
        </p>
      ) : catalogues.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {catalogues.map((catalogue) => {
            const maximized = maximizedId === catalogue.id;
            const source = `${getCatalogueSource(catalogue)}#toolbar=1&navpanes=1&scrollbar=1&view=FitH`;
            return (
              <article
                key={catalogue.id}
                className={`flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm ${
                  maximized ? "fixed inset-3 z-[60] h-[calc(100dvh-1.5rem)]" : ""
                }`}
              >
                <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-800 px-3 py-2 text-white">
                  <h2 className="truncate text-sm font-semibold">{catalogue.name}</h2>
                  <button
                    type="button"
                    aria-label={
                      maximized
                        ? `Restore ${catalogue.name} viewer`
                        : `Maximize ${catalogue.name} viewer`
                    }
                    onClick={() => setMaximizedId(maximized ? null : catalogue.id)}
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-md hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white"
                  >
                    {maximized ? (
                      <Minimize2 className="h-4 w-4" />
                    ) : (
                      <Maximize2 className="h-4 w-4" />
                    )}
                  </button>
                </div>
                <iframe
                  src={source}
                  title={`${catalogue.name} PDF viewer`}
                  className={`w-full flex-1 bg-slate-100 ${
                    maximized ? "min-h-0" : "h-[420px] min-h-[420px]"
                  }`}
                  loading="lazy"
                  allow="fullscreen"
                />
                <div className="border-t border-slate-200 px-4 py-3 text-center">
                  <p className="font-medium">{catalogue.name}</p>
                  <a
                    href={getCatalogueSource(catalogue)}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-block text-xs font-semibold text-primary hover:underline"
                  >
                    Open PDF in a new tab
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-12 text-center text-sm text-muted-foreground">
          PDF catalogues will appear here soon.
        </p>
      )}
    </div>
  );
}
