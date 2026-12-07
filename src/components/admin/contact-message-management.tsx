"use client";

import { useCallback, useEffect, useState } from "react";
import { Mail, Phone, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ContactMessage } from "@/lib/types";

function isContactMessage(value: unknown): value is ContactMessage {
  if (typeof value !== "object" || value === null) return false;
  const message = value as Record<string, unknown>;
  return (
    typeof message["id"] === "string" &&
    typeof message["name"] === "string" &&
    typeof message["phone"] === "string" &&
    typeof message["email"] === "string" &&
    typeof message["description"] === "string" &&
    typeof message["createdAt"] === "string"
  );
}

function formatSubmittedAt(value: string): string {
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return value;
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(timestamp);
}

export function ContactMessageManagement() {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadMessages = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/contact", { cache: "no-store" });
      let body: unknown;
      try {
        body = await response.json();
      } catch {
        throw new Error("The contact message service returned an invalid response.");
      }

      if (!response.ok) {
        const message =
          typeof body === "object" &&
          body !== null &&
          "error" in body &&
          typeof body.error === "string"
            ? body.error
            : "Could not load contact messages.";
        throw new Error(message);
      }
      if (
        typeof body !== "object" ||
        body === null ||
        !("messages" in body) ||
        !Array.isArray(body.messages) ||
        !body.messages.every(isContactMessage)
      ) {
        throw new Error("The contact message service returned invalid data.");
      }
      setMessages(body.messages);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load contact messages.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  return (
    <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold">Contact messages</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Messages submitted through the Contact page. Showing the latest 200.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => void loadMessages()}
          disabled={loading}
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-destructive/30 bg-destructive/5 p-3"
        >
          <p className="text-sm text-destructive">{error}</p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="mt-2"
            onClick={() => void loadMessages()}
            disabled={loading}
          >
            Try again
          </Button>
        </div>
      )}

      {loading && messages.length === 0 ? (
        <p className="mt-5 text-sm text-muted-foreground">Loading contact messages…</p>
      ) : messages.length > 0 ? (
        <div className="mt-5 space-y-3">
          {messages.map((message) => (
            <article key={message.id} className="rounded-xl border border-slate-200 p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold">{message.name}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Received {formatSubmittedAt(message.createdAt)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
                  <a
                    href={`mailto:${message.email}`}
                    className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
                  >
                    <Mail className="h-4 w-4" />
                    {message.email}
                  </a>
                  <a
                    href={`tel:${message.phone}`}
                    className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
                  >
                    <Phone className="h-4 w-4" />
                    {message.phone}
                  </a>
                </div>
              </div>
              <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">
                {message.description}
              </p>
            </article>
          ))}
        </div>
      ) : (
        !loading &&
        !error && (
          <p className="mt-5 rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-muted-foreground">
            No contact messages yet.
          </p>
        )
      )}
    </section>
  );
}
