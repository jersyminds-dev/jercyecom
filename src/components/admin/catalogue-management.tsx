"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { isCatalogueList, MAX_CATALOGUE_PDF_BYTES } from "@/lib/catalogue-validation";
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
    Number.isInteger(value.revision) &&
    value.revision >= 0 &&
    (!("error" in value) || typeof value.error === "string")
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

function createCatalogueId(): string {
  return `catalogue-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function CatalogueManagement() {
  const [catalogues, setCatalogues] = useState<CatalogueItem[]>([]);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [displayOrder, setDisplayOrder] = useState("0");
  const [pdfUrl, setPdfUrl] = useState("");
  const [pdfData, setPdfData] = useState("");
  const [pdfFileId, setPdfFileId] = useState("");
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfFileName, setPdfFileName] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/catalogues?includePdfData=true", { cache: "no-store" })
      .then(async (response) => {
        let body: unknown;
        try {
          body = await response.json();
        } catch {
          throw new Error("The catalogues service returned an invalid response.");
        }
        if (!response.ok) throw new Error(getErrorMessage(body, "Could not load catalogues."));
        if (!isCatalogueResponse(body)) {
          throw new Error("The catalogues service returned invalid data.");
        }
        return body;
      })
      .then((body) => {
        if (cancelled) return;
        setCatalogues(body.catalogues);
        setRevision(body.revision);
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

  function resetForm() {
    setFormOpen(false);
    setEditingId(null);
    setName("");
    setDisplayOrder(String(catalogues.length));
    setPdfUrl("");
    setPdfData("");
    setPdfFileId("");
    setPdfFile(null);
    setPdfFileName("");
    setError("");
  }

  function startNewCatalogue() {
    setEditingId(null);
    setName("");
    setDisplayOrder(String(catalogues.length));
    setPdfUrl("");
    setPdfData("");
    setPdfFileId("");
    setPdfFile(null);
    setPdfFileName("");
    setError("");
    setNotice("");
    setFormOpen(true);
  }

  function startEditing(catalogue: CatalogueItem) {
    setEditingId(catalogue.id);
    setName(catalogue.name);
    setDisplayOrder(String(catalogue.displayOrder));
    setPdfUrl(catalogue.pdfData || catalogue.pdfFileId ? "" : (catalogue.pdfUrl ?? ""));
    setPdfData(catalogue.pdfData ?? "");
    setPdfFileId(catalogue.pdfFileId ?? "");
    setPdfFile(null);
    setPdfFileName(catalogue.pdfData || catalogue.pdfFileId ? "Uploaded PDF" : "");
    setError("");
    setNotice("");
    setFormOpen(true);
  }

  async function uploadPdf(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setError("");

    try {
      if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
        throw new Error("Choose a PDF catalogue.");
      }
      if (file.size > MAX_CATALOGUE_PDF_BYTES) {
        throw new Error("Each uploaded PDF must be 25 MB or smaller.");
      }
      const header = new Uint8Array(await file.slice(0, 5).arrayBuffer());
      if (new TextDecoder().decode(header) !== "%PDF-") {
        throw new Error("The selected file is not a valid PDF.");
      }
      setPdfFile(file);
      setPdfData("");
      setPdfFileId("");
      setPdfFileName(file.name);
      setPdfUrl("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not upload the selected PDF.");
    } finally {
      input.value = "";
    }
  }

  async function persistCatalogues(nextCatalogues: CatalogueItem[]) {
    const response = await fetch("/api/catalogues", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ catalogues: nextCatalogues, revision }),
    });

    let body: unknown;
    try {
      body = await response.json();
    } catch {
      throw new Error("The catalogues service returned an invalid response.");
    }
    if (response.status === 409 && isCatalogueResponse(body)) {
      setCatalogues(body.catalogues);
      setRevision(body.revision);
      throw new Error(body.error ?? "Catalogues changed in another session. Try again.");
    }
    if (!response.ok) throw new Error(getErrorMessage(body, "Could not save catalogues."));
    if (!isCatalogueResponse(body)) {
      throw new Error("The catalogues service returned invalid data.");
    }
    if (body.revision <= revision) {
      throw new Error("The catalogues service returned an invalid revision.");
    }

    setCatalogues(body.catalogues);
    setRevision(body.revision);
  }

  async function uploadPdfFile(file: File): Promise<string> {
    const formData = new FormData();
    formData.append("file", file);
    const response = await fetch("/api/catalogues/upload", {
      method: "POST",
      body: formData,
    });

    let body: unknown;
    try {
      body = await response.json();
    } catch {
      throw new Error("The PDF upload service returned an invalid response.");
    }
    if (!response.ok) throw new Error(getErrorMessage(body, "Could not upload the PDF."));
    if (
      typeof body !== "object" ||
      body === null ||
      !("fileId" in body) ||
      typeof body.fileId !== "string" ||
      !/^[a-f\d]{24}$/i.test(body.fileId)
    ) {
      throw new Error("The PDF upload service returned an invalid file ID.");
    }
    return body.fileId;
  }

  async function removeUncommittedPdf(fileId: string): Promise<void> {
    const response = await fetch(`/api/catalogues/upload/${encodeURIComponent(fileId)}`, {
      method: "DELETE",
    });
    if (response.ok) return;
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      throw new Error("The temporary PDF could not be removed.");
    }
    throw new Error(getErrorMessage(body, "The temporary PDF could not be removed."));
  }

  async function submitCatalogue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();
    const externalPdfUrl = pdfUrl.trim();
    const order = Number(displayOrder);

    if (!trimmedName || (!pdfFile && !pdfFileId && !pdfData && !externalPdfUrl)) {
      setError("Enter a catalogue name and upload a PDF or enter its URL.");
      return;
    }
    if (!Number.isInteger(order) || order < 0) {
      setError("Display order must be a whole number greater than or equal to zero.");
      return;
    }
    if (!editingId && catalogues.length >= 30) {
      setError("You can add up to 30 catalogues.");
      return;
    }
    if (externalPdfUrl) {
      try {
        const parsed = new URL(externalPdfUrl, window.location.origin);
        const isLocalPath = externalPdfUrl.startsWith("/") && !externalPdfUrl.startsWith("//");
        if (
          !parsed.pathname.toLowerCase().endsWith(".pdf") ||
          (!isLocalPath && parsed.protocol !== "https:")
        ) {
          throw new Error("Enter a root-relative or HTTPS PDF URL.");
        }
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Enter a valid PDF URL.");
        return;
      }
    }

    const existing = catalogues.find((catalogue) => catalogue.id === editingId);
    setSaving(true);
    setError("");
    setNotice("");
    let uncommittedFileId: string | null = null;
    try {
      if (pdfFile) uncommittedFileId = await uploadPdfFile(pdfFile);

      const now = new Date().toISOString();
      const nextCatalogue: CatalogueItem = {
        id: existing?.id ?? createCatalogueId(),
        name: trimmedName,
        ...(uncommittedFileId
          ? { pdfFileId: uncommittedFileId }
          : pdfFileId
            ? { pdfFileId }
            : pdfData
              ? { pdfData }
              : { pdfUrl: externalPdfUrl }),
        displayOrder: order,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };
      const nextCatalogues = [
        ...catalogues.filter((catalogue) => catalogue.id !== nextCatalogue.id),
        nextCatalogue,
      ].sort((a, b) => a.displayOrder - b.displayOrder);

      await persistCatalogues(nextCatalogues);
      uncommittedFileId = null;
      setNotice(existing ? "Catalogue updated." : "Catalogue added.");
      resetForm();
    } catch (cause) {
      let message = cause instanceof Error ? cause.message : "Could not save catalogue.";
      if (uncommittedFileId) {
        try {
          await removeUncommittedPdf(uncommittedFileId);
        } catch (cleanupError) {
          message = `${message} ${cleanupError instanceof Error ? cleanupError.message : "Temporary PDF cleanup failed."}`;
        }
      }
      setError(message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteCatalogue(catalogue: CatalogueItem) {
    if (!window.confirm(`Remove "${catalogue.name}" from the catalogues page?`)) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await persistCatalogues(catalogues.filter((item) => item.id !== catalogue.id));
      if (editingId === catalogue.id) resetForm();
      setNotice("Catalogue removed.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not remove catalogue.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold">PDF catalogues</h2>
          <p className="mt-1 text-sm text-slate-500">
            Upload or link PDFs shown on the public Catalogues page.
          </p>
        </div>
        {!formOpen && (
          <Button type="button" onClick={startNewCatalogue}>
            Add catalogue
          </Button>
        )}
      </div>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700"
        >
          {notice}
        </p>
      )}

      {formOpen && (
        <form
          onSubmit={submitCatalogue}
          className="mt-5 grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2"
        >
          <h3 className="font-semibold sm:col-span-2">
            {editingId ? "Edit catalogue" : "Add a catalogue"}
          </h3>
          <label className="label-text">
            Catalogue name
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
            PDF URL (optional if uploading)
            <input
              value={pdfUrl}
              onChange={(event) => {
                setPdfUrl(event.target.value);
                setPdfData("");
                setPdfFileId("");
                setPdfFile(null);
                setPdfFileName("");
              }}
              placeholder="https://example.com/catalogue.pdf"
              className="field mt-1"
            />
          </label>
          <label className="label-text sm:col-span-2">
            Or upload a PDF (max 25 MB per file)
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={uploadPdf}
              className="mt-1 block w-full rounded-md border border-slate-200 bg-white p-2 text-sm"
            />
            {pdfFileName && (
              <span className="mt-1 block text-xs font-normal normal-case text-slate-500">
                Ready: {pdfFileName}
              </span>
            )}
          </label>
          {(pdfData || pdfFileId) && (
            <p className="text-xs text-slate-500 sm:col-span-2">
              The current uploaded PDF will be kept unless you choose a new URL or upload.
            </p>
          )}
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : editingId ? "Save changes" : "Add catalogue"}
            </Button>
            <Button type="button" variant="outline" onClick={resetForm} disabled={saving}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="mt-5 text-sm text-slate-500">Loading catalogues…</p>
      ) : catalogues.length > 0 ? (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {catalogues.map((catalogue) => (
            <article
              key={catalogue.id}
              className="overflow-hidden rounded-xl border border-slate-200"
            >
              <div className="flex h-64 items-center justify-center bg-slate-100 p-4 text-center">
                <div>
                  <p className="font-semibold">{catalogue.name}</p>
                  <a
                    href={
                      catalogue.pdfUrl ?? `/api/catalogues/${encodeURIComponent(catalogue.id)}/file`
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-block text-sm font-semibold text-primary hover:underline"
                  >
                    Preview PDF
                  </a>
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 p-4">
                <p className="min-w-0 truncate text-xs text-slate-500">
                  Order: {catalogue.displayOrder}
                </p>
                <div className="flex shrink-0 gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => startEditing(catalogue)}
                  >
                    Edit
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={saving}
                    onClick={() => void deleteCatalogue(catalogue)}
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
            No PDF catalogues yet. Add one to show it on the public page.
          </p>
        )
      )}
    </section>
  );
}
