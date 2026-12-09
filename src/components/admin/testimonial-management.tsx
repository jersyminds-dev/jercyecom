"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Mail, Phone, RefreshCw, RotateCcw, Star, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Testimonial, TestimonialStatus } from "@/lib/types";

function isTestimonial(value: unknown): value is Testimonial {
  if (typeof value !== "object" || value === null) return false;
  const testimonial = value as Record<string, unknown>;
  return (
    typeof testimonial["id"] === "string" &&
    typeof testimonial["name"] === "string" &&
    typeof testimonial["content"] === "string" &&
    (testimonial["team"] === undefined || typeof testimonial["team"] === "string") &&
    (testimonial["role"] === undefined || typeof testimonial["role"] === "string") &&
    (testimonial["email"] === undefined || typeof testimonial["email"] === "string") &&
    (testimonial["phone"] === undefined || typeof testimonial["phone"] === "string") &&
    (testimonial["rating"] === undefined || typeof testimonial["rating"] === "number") &&
    (testimonial["photo"] === undefined || typeof testimonial["photo"] === "string") &&
    (testimonial["status"] === "pending" || testimonial["status"] === "approved") &&
    typeof testimonial["createdAt"] === "string" &&
    (testimonial["approvedAt"] === undefined || typeof testimonial["approvedAt"] === "string")
  );
}

function getErrorMessage(body: unknown, fallback: string): string {
  return typeof body === "object" &&
    body !== null &&
    "error" in body &&
    typeof body.error === "string"
    ? body.error
    : fallback;
}

function formatSubmittedAt(value: string): string {
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return value;
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(timestamp);
}

export function TestimonialManagement() {
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadTestimonials = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/testimonials", { cache: "no-store" });
      let body: unknown;
      try {
        body = await response.json();
      } catch {
        throw new Error("The testimonial service returned an invalid response.");
      }

      if (!response.ok) throw new Error(getErrorMessage(body, "Could not load testimonials."));
      if (
        typeof body !== "object" ||
        body === null ||
        !("testimonials" in body) ||
        !Array.isArray(body.testimonials) ||
        !body.testimonials.every(isTestimonial)
      ) {
        throw new Error("The testimonial service returned invalid data.");
      }
      setTestimonials(body.testimonials);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load testimonials.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTestimonials();
  }, [loadTestimonials]);

  const updateStatus = async (testimonial: Testimonial, status: TestimonialStatus) => {
    setUpdatingId(testimonial.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch(
        `/api/admin/testimonials/${encodeURIComponent(testimonial.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        },
      );
      let body: unknown;
      try {
        body = await response.json();
      } catch {
        throw new Error("The testimonial service returned an invalid response.");
      }

      if (!response.ok) throw new Error(getErrorMessage(body, "Could not update testimonial."));
      setTestimonials((current) =>
        current.map((item) =>
          item.id === testimonial.id
            ? {
                ...item,
                status,
                ...(status === "approved" ? { approvedAt: new Date().toISOString() } : {}),
              }
            : item,
        ),
      );
      setNotice(
        status === "approved" ? "Testimonial approved and published." : "Approval removed.",
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update testimonial.");
    } finally {
      setUpdatingId(null);
    }
  };

  const deleteTestimonial = async (testimonial: Testimonial) => {
    if (
      !window.confirm(
        `Permanently delete the feedback from "${testimonial.name}"? This cannot be undone.`,
      )
    ) {
      return;
    }

    setDeletingId(testimonial.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch(
        `/api/admin/testimonials/${encodeURIComponent(testimonial.id)}`,
        { method: "DELETE" },
      );
      let body: unknown;
      try {
        body = await response.json();
      } catch {
        throw new Error("The testimonial service returned an invalid response.");
      }

      if (!response.ok) throw new Error(getErrorMessage(body, "Could not delete testimonial."));
      if (
        typeof body !== "object" ||
        body === null ||
        !("success" in body) ||
        body.success !== true
      ) {
        throw new Error("The testimonial service returned an unexpected response.");
      }

      setTestimonials((current) => current.filter((item) => item.id !== testimonial.id));
      setNotice(`Testimonial from "${testimonial.name}" deleted.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete testimonial.");
    } finally {
      setDeletingId(null);
    }
  };

  const pendingCount = testimonials.filter(
    (testimonial) => testimonial.status === "pending",
  ).length;
  const approvedCount = testimonials.length - pendingCount;

  return (
    <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold">Testimonials</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Review submissions. Approved testimonials are published on the homepage.
          </p>
          <p className="mt-2 text-xs font-semibold text-slate-500">
            {pendingCount} pending · {approvedCount} approved
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => void loadTestimonials()}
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
            onClick={() => void loadTestimonials()}
            disabled={loading}
          >
            Try again
          </Button>
        </div>
      )}
      {notice && (
        <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
          {notice}
        </p>
      )}

      {loading && testimonials.length === 0 ? (
        <p className="mt-5 text-sm text-muted-foreground">Loading testimonials…</p>
      ) : testimonials.length > 0 ? (
        <div className="mt-5 space-y-3">
          {testimonials.map((testimonial) => (
            <article key={testimonial.id} className="rounded-xl border border-slate-200 p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold">{testimonial.name}</h3>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${
                        testimonial.status === "approved"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {testimonial.status}
                    </span>
                  </div>
                  {(testimonial.role || testimonial.team) && (
                    <p className="mt-1 text-sm text-slate-600">
                      {testimonial.role || testimonial.team}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-muted-foreground">
                    Submitted {formatSubmittedAt(testimonial.createdAt)}
                  </p>
                </div>
                {testimonial.photo && (
                  <img
                    src={testimonial.photo}
                    alt={`${testimonial.name}'s profile`}
                    className="h-14 w-14 rounded-full object-cover"
                  />
                )}
                <div className="flex flex-wrap items-center gap-2">
                  {testimonial.email && (
                    <a
                      href={`mailto:${testimonial.email}`}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-sm font-medium text-primary hover:underline"
                    >
                      <Mail className="h-4 w-4" />
                      Contact
                    </a>
                  )}
                  {testimonial.phone && (
                    <a
                      href={`tel:${testimonial.phone}`}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-sm font-medium text-primary hover:underline"
                    >
                      <Phone className="h-4 w-4" />
                      Call
                    </a>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant={testimonial.status === "approved" ? "outline" : "primary"}
                    onClick={() =>
                      void updateStatus(
                        testimonial,
                        testimonial.status === "approved" ? "pending" : "approved",
                      )
                    }
                    disabled={updatingId === testimonial.id || deletingId === testimonial.id}
                  >
                    {testimonial.status === "approved" ? (
                      <RotateCcw className="h-4 w-4" />
                    ) : (
                      <Check className="h-4 w-4" />
                    )}
                    {testimonial.status === "approved" ? "Remove approval" : "Approve"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="border-red-200 text-red-700 hover:border-red-300 hover:bg-red-50 hover:text-red-800"
                    onClick={() => void deleteTestimonial(testimonial)}
                    disabled={updatingId === testimonial.id || deletingId === testimonial.id}
                    aria-label={`Delete testimonial from ${testimonial.name}`}
                  >
                    <Trash2 aria-hidden="true" className="h-4 w-4" />
                    {deletingId === testimonial.id ? "Deleting…" : "Delete"}
                  </Button>
                </div>
              </div>
              <blockquote className="mt-4 whitespace-pre-wrap break-words border-l-2 border-primary/30 pl-4 text-sm leading-6 text-slate-700">
                {testimonial.content}
              </blockquote>
              {typeof testimonial.rating === "number" && (
                <p className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-slate-600">
                  <Star aria-hidden="true" className="h-4 w-4 fill-amber-400 text-amber-400" />
                  {testimonial.rating} / 5
                </p>
              )}
            </article>
          ))}
        </div>
      ) : (
        !loading &&
        !error && (
          <p className="mt-5 rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-muted-foreground">
            No testimonials have been submitted yet.
          </p>
        )
      )}
    </section>
  );
}
