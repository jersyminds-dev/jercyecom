"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { isCertificateShowcaseList } from "@/lib/client-validation";
import { optimizeImageForStorage } from "@/lib/image-optimization";
import type { CertificateShowcaseItem } from "@/lib/types";

const MAX_IMAGE_UPLOAD_BYTES = 10 * 1024 * 1024;

interface CertificateGalleryResponse {
  certificates: CertificateShowcaseItem[];
  revision: number;
  error?: string;
}

function isCertificateGalleryResponse(value: unknown): value is CertificateGalleryResponse {
  return (
    typeof value === "object" &&
    value !== null &&
    "certificates" in value &&
    isCertificateShowcaseList(value.certificates) &&
    "revision" in value &&
    typeof value.revision === "number" &&
    Number.isInteger(value.revision) &&
    value.revision >= 0 &&
    (!("error" in value) || typeof value.error === "string")
  );
}

function createCertificateId(): string {
  return `certificate-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function getErrorMessage(body: unknown, fallback: string): string {
  return typeof body === "object" &&
    body !== null &&
    "error" in body &&
    typeof body.error === "string"
    ? body.error
    : fallback;
}

export function CertificateManagement() {
  const [certificates, setCertificates] = useState<CertificateShowcaseItem[]>([]);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [caption, setCaption] = useState("");
  const [displayOrder, setDisplayOrder] = useState("0");
  const [imageUrl, setImageUrl] = useState("");
  const [uploadedImage, setUploadedImage] = useState("");
  const [uploadedFileName, setUploadedFileName] = useState("");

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
        if (!response.ok) throw new Error(getErrorMessage(body, "Could not load certificates."));
        if (!isCertificateGalleryResponse(body)) {
          throw new Error("The certificates service returned invalid data.");
        }
        return body;
      })
      .then((body) => {
        if (cancelled) return;
        setCertificates(body.certificates);
        setRevision(body.revision);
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

  function resetForm() {
    setFormOpen(false);
    setEditingId(null);
    setName("");
    setCaption("");
    setDisplayOrder(String(certificates.length));
    setImageUrl("");
    setUploadedImage("");
    setUploadedFileName("");
    setError("");
  }

  function startNewCertificate() {
    setEditingId(null);
    setName("");
    setCaption("");
    setDisplayOrder(String(certificates.length));
    setImageUrl("");
    setUploadedImage("");
    setUploadedFileName("");
    setError("");
    setNotice("");
    setFormOpen(true);
  }

  function startEditing(certificate: CertificateShowcaseItem) {
    setEditingId(certificate.id);
    setName(certificate.name);
    setCaption(certificate.caption ?? "");
    setDisplayOrder(String(certificate.displayOrder));
    setImageUrl(certificate.image.startsWith("data:image/") ? "" : certificate.image);
    setUploadedImage(certificate.image.startsWith("data:image/") ? certificate.image : "");
    setUploadedFileName(
      certificate.image.startsWith("data:image/") ? "Uploaded certificate image" : "",
    );
    setError("");
    setNotice("");
    setFormOpen(true);
  }

  async function uploadImage(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setError("");

    try {
      if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
        throw new Error("Choose a PNG, JPG, or WEBP certificate image.");
      }
      if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
        throw new Error("The certificate image must be 10 MB or smaller.");
      }
      setUploadedImage(await optimizeImageForStorage(file));
      setUploadedFileName(file.name);
      setImageUrl("");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "The certificate image could not be uploaded.",
      );
    } finally {
      input.value = "";
    }
  }

  async function persistCertificates(nextCertificates: CertificateShowcaseItem[]) {
    const response = await fetch("/api/certificates", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ certificates: nextCertificates, revision }),
    });

    let body: unknown;
    try {
      body = await response.json();
    } catch {
      throw new Error("The certificates service returned an invalid response.");
    }

    if (response.status === 409 && isCertificateGalleryResponse(body)) {
      setCertificates(body.certificates);
      setRevision(body.revision);
      throw new Error(body.error ?? "The certificate gallery changed. Refresh and try again.");
    }
    if (!response.ok) throw new Error(getErrorMessage(body, "Could not save certificates."));
    if (!isCertificateGalleryResponse(body)) {
      throw new Error("The certificates service returned invalid data.");
    }
    if (body.revision <= revision) {
      throw new Error("The certificates service returned an invalid revision.");
    }

    setCertificates(body.certificates);
    setRevision(body.revision);
  }

  async function submitCertificate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();
    const image = uploadedImage || imageUrl.trim();
    const order = Number(displayOrder);

    if (!trimmedName || !image) {
      setError("Enter a certificate title and add an image.");
      return;
    }
    if (!Number.isInteger(order) || order < 0) {
      setError("Display order must be a whole number greater than or equal to zero.");
      return;
    }
    if (!editingId && certificates.length >= 40) {
      setError("You can add up to 40 certificates.");
      return;
    }

    const existing = certificates.find((certificate) => certificate.id === editingId);
    const now = new Date().toISOString();
    const nextCertificate: CertificateShowcaseItem = {
      id: existing?.id ?? createCertificateId(),
      name: trimmedName,
      image,
      ...(caption.trim() ? { caption: caption.trim() } : {}),
      displayOrder: order,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    const nextCertificates = [
      ...certificates.filter((certificate) => certificate.id !== nextCertificate.id),
      nextCertificate,
    ].sort((a, b) => a.displayOrder - b.displayOrder);

    setSaving(true);
    setError("");
    setNotice("");
    try {
      await persistCertificates(nextCertificates);
      setNotice(existing ? "Certificate updated." : "Certificate added.");
      resetForm();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save certificate.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteCertificate(certificate: CertificateShowcaseItem) {
    if (!window.confirm(`Remove "${certificate.name}" from the certificates page?`)) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await persistCertificates(
        certificates.filter((item) => item.id !== certificate.id),
      );
      if (editingId === certificate.id) resetForm();
      setNotice("Certificate removed.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not remove certificate.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold">Certificates</h2>
          <p className="mt-1 text-sm text-slate-500">
            Manage the certificates shown on the public Certificates page.
          </p>
        </div>
        {!formOpen && (
          <Button type="button" onClick={startNewCertificate}>
            Add certificate
          </Button>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {notice}
        </p>
      )}

      {formOpen && (
        <form
          onSubmit={submitCertificate}
          className="mt-5 grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2"
        >
          <h3 className="font-semibold sm:col-span-2">
            {editingId ? "Edit certificate" : "Add a certificate"}
          </h3>
          <label className="label-text">
            Certificate title
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={120}
              required
              className="field mt-1"
            />
          </label>
          <label className="label-text">
            Display order
            <input
              type="number"
              min="0"
              step="1"
              value={displayOrder}
              onChange={(event) => setDisplayOrder(event.target.value)}
              required
              className="field mt-1"
            />
          </label>
          <label className="label-text sm:col-span-2">
            Caption (optional)
            <input
              value={caption}
              onChange={(event) => setCaption(event.target.value)}
              maxLength={240}
              className="field mt-1"
            />
          </label>
          <label className="label-text sm:col-span-2">
            Image URL
            <input
              value={imageUrl}
              onChange={(event) => {
                setImageUrl(event.target.value);
                setUploadedImage("");
                setUploadedFileName("");
              }}
              placeholder="https://example.com/certificate.jpg"
              className="field mt-1"
            />
          </label>
          <label className="label-text sm:col-span-2">
            Or upload an image (PNG, JPG, WEBP; max 10 MB)
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={uploadImage}
              className="mt-1 block w-full rounded-md border border-slate-200 bg-white p-2 text-sm"
            />
            {uploadedFileName && (
              <span className="mt-1 block text-xs font-normal normal-case text-slate-500">
                Ready: {uploadedFileName}
              </span>
            )}
          </label>
          {(uploadedImage || imageUrl) && (
            <div className="sm:col-span-2">
              <img
                src={uploadedImage || imageUrl}
                alt={name.trim() || "Certificate preview"}
                className="h-52 w-full rounded-lg border border-slate-200 bg-white object-contain p-2 sm:w-72"
              />
            </div>
          )}
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : editingId ? "Save changes" : "Add certificate"}
            </Button>
            <Button type="button" variant="outline" onClick={resetForm} disabled={saving}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="mt-5 text-sm text-slate-500">Loading certificates…</p>
      ) : certificates.length > 0 ? (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {certificates.map((certificate) => (
            <article key={certificate.id} className="overflow-hidden rounded-xl border border-slate-200">
              <img
                src={certificate.image}
                alt={certificate.name}
                className="aspect-[3/4] w-full bg-white object-contain p-2"
              />
              <div className="flex items-start justify-between gap-3 p-4">
                <div className="min-w-0">
                  <h3 className="font-semibold">{certificate.name}</h3>
                  {certificate.caption && (
                    <p className="mt-1 text-sm text-slate-500">{certificate.caption}</p>
                  )}
                  <p className="mt-2 text-xs text-slate-400">Order: {certificate.displayOrder}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => startEditing(certificate)}
                  >
                    Edit
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={saving}
                    onClick={() => void deleteCertificate(certificate)}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        !loading && (
          <p className="mt-5 rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
            No certificates yet. Add one to show it on the public page.
          </p>
        )
      )}
    </section>
  );
}
