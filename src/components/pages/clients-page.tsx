"use client";

import { useEffect, useState } from "react";
import { BackButton } from "@/components/site/back-button";
import { isClientShowcaseList } from "@/lib/client-validation";
import type { ClientShowcaseItem } from "@/lib/types";

export function ClientsPage() {
  const [clients, setClients] = useState<ClientShowcaseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/clients", { cache: "no-store" })
      .then(async (response) => {
        let body: unknown;
        try {
          body = await response.json();
        } catch {
          throw new Error("The client gallery returned an invalid response.");
        }
        if (!response.ok) {
          const message =
            typeof body === "object" &&
            body !== null &&
            "error" in body &&
            typeof body.error === "string"
              ? body.error
              : "Could not load client gallery.";
          throw new Error(message);
        }
        const clients =
          typeof body === "object" && body !== null && "clients" in body
            ? body.clients
            : undefined;
        if (!isClientShowcaseList(clients)) {
          throw new Error("The client gallery returned invalid data.");
        }
        return clients;
      })
      .then((items) => {
        if (!cancelled) setClients(items);
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : "Could not load client gallery.");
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
      <header className="mb-10 text-center">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Our community</p>
        <h1 className="mt-2 font-display text-4xl font-extrabold sm:text-5xl">Our Clients</h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-muted-foreground sm:text-base">
          Teams and organizations who trust JERSEYMINDS for their sportswear.
        </p>
      </header>

      {loading ? (
        <p className="py-12 text-center text-sm text-muted-foreground">Loading client gallery…</p>
      ) : error ? (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-6 text-center text-sm text-red-700">
          {error}
        </p>
      ) : clients.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {clients.map((client) => (
            <article key={client.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="aspect-[3/2] overflow-hidden bg-slate-100">
                <img
                  src={client.image}
                  alt={client.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.03]"
                />
              </div>
              {(client.name || client.caption) && (
                <div className="p-4">
                  <h2 className="font-semibold">{client.name}</h2>
                  {client.caption && (
                    <p className="mt-1 text-sm text-muted-foreground">{client.caption}</p>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-12 text-center text-sm text-muted-foreground">
          Client photos will appear here soon.
        </p>
      )}
    </div>
  );
}
