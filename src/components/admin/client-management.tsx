"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { isClientShowcaseList } from "@/lib/client-validation";
import { optimizeImageForStorage } from "@/lib/image-optimization";
import type { ClientShowcaseItem } from "@/lib/types";

const MAX_IMAGE_UPLOAD_BYTES = 10 * 1024 * 1024;

interface GalleryResponse {
  clients: ClientShowcaseItem[];
  revision: number;
  error?: string;
}

function isGalleryResponse(value: unknown): value is GalleryResponse {
  return (
    typeof value === "object" &&
    value !== null &&
    "clients" in value &&
    isClientShowcaseList(value.clients) &&
    "revision" in value &&
    typeof value.revision === "number" &&
    Number.isInteger(value.revision) &&
    value.revision >= 0 &&
    (!("error" in value) || typeof value.error === "string")
  );
}

async function readGalleryResponse(response: Response): Promise<GalleryResponse> {
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error("The client gallery service returned an invalid response.");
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
  if (!isGalleryResponse(body)) {
    throw new Error("The client gallery service returned invalid data.");
  }
  return body;
}

function createClientId(): string {
  return `client-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function ClientManagement() {
  const [clients, setClients] = useState<ClientShowcaseItem[]>([]);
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
    setLoading(true);
    fetch("/api/clients", { cache: "no-store" })
      .then(readGalleryResponse)
      .then((data) => {
        if (cancelled) return;
        setClients(data.clients);
        setRevision(data.revision);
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

  function resetForm() {
    setFormOpen(false);
    setEditingId(null);
    setName("");
    setCaption("");
    setDisplayOrder(String(clients.length));
    setImageUrl("");
    setUploadedImage("");
    setUploadedFileName("");
    setError("");
  }

  function startNewClient() {
    setEditingId(null);
    setName("");
    setCaption("");
    setDisplayOrder(String(clients.length));
    setImageUrl("");
    setUploadedImage("");
    setUploadedFileName("");
    setError("");
    setNotice("");
    setFormOpen(true);
  }

  function startEditing(client: ClientShowcaseItem) {
    setEditingId(client.id);
    setName(client.name);
    setCaption(client.caption ?? "");
    setDisplayOrder(String(client.displayOrder));
    setImageUrl(client.image.startsWith("data:image/") ? "" : client.image);
    setUploadedImage(client.image.startsWith("data:image/") ? client.image : "");
    setUploadedFileName(client.image.startsWith("data:image/") ? "Uploaded gallery image" : "");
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
        throw new Error("Choose a PNG, JPG, or WEBP client image.");
      }
      if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
        throw new Error("The client image must be 10 MB or smaller.");
      }
      setUploadedImage(await optimizeImageForStorage(file));
      setUploadedFileName(file.name);
      setImageUrl("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The client image could not be uploaded.");
    } finally {
      input.value = "";
    }
  }

  async function persistClients(nextClients: ClientShowcaseItem[]) {
    const response = await fetch("/api/clients", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clients: nextClients, revision }),
    });

    let body: unknown;
    try {
      body = await response.json();
    } catch {
      throw new Error("The client gallery service returned an invalid response.");
    }

    if (response.status === 409 && isGalleryResponse(body)) {
      setClients(body.clients);
      setRevision(body.revision);
      throw new Error(body.error ?? "The client gallery changed in another session. Try again.");
    }
    if (!response.ok) {
      const message =
        typeof body === "object" &&
        body !== null &&
        "error" in body &&
        typeof body.error === "string"
          ? body.error
          : "Could not save client gallery.";
      throw new Error(message);
    }
    if (!isGalleryResponse(body)) {
      throw new Error("The client gallery service returned invalid data.");
    }
    if (body.revision <= revision) {
      throw new Error("The client gallery service returned an invalid revision.");
    }

    setClients(body.clients);
    setRevision(body.revision);
  }

  async function submitClient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();
    const image = uploadedImage || imageUrl.trim();
    const order = Number(displayOrder);

    if (!trimmedName || !image) {
      setError("Enter a client name and add an image.");
      return;
    }
    if (!Number.isInteger(order) || order < 0) {
      setError("Display order must be a whole number greater than or equal to zero.");
      return;
    }
    if (!editingId && clients.length >= 40) {
      setError("You can add up to 40 client gallery entries.");
      return;
    }

    const existing = clients.find((client) => client.id === editingId);
    const now = new Date().toISOString();
    const nextClient: ClientShowcaseItem = {
      id: existing?.id ?? createClientId(),
      name: trimmedName,
      image,
      ...(caption.trim() ? { caption: caption.trim() } : {}),
      displayOrder: order,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    const nextClients = [...clients.filter((client) => client.id !== nextClient.id), nextClient]
      .sort((a, b) => a.displayOrder - b.displayOrder);

    setSaving(true);
    setError("");
    setNotice("");
    try {
      await persistClients(nextClients);
      setNotice(existing ? "Client gallery entry updated." : "Client added to the gallery.");
      resetForm();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save client gallery entry.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteClient(client: ClientShowcaseItem) {
    if (!window.confirm(`Remove "${client.name}" from the client gallery?`)) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await persistClients(clients.filter((item) => item.id !== client.id));
      if (editingId === client.id) resetForm();
      setNotice("Client removed from the gallery.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not remove client.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold">Client gallery</h2>
          <p className="mt-1 text-sm text-slate-500">
            Add team photos and captions to the public Clients page.
          </p>
        </div>
        {!formOpen && (
          <Button type="button" onClick={startNewClient}>
            Add client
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
          onSubmit={submitClient}
          className="mt-5 grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2"
        >
          <h3 className="font-semibold sm:col-span-2">
            {editingId ? "Edit client gallery entry" : "Add a client gallery entry"}
          </h3>
          <label className="label-text">
            Client or team name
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
              type="text"
              value={imageUrl}
              onChange={(event) => {
                setImageUrl(event.target.value);
                setUploadedImage("");
                setUploadedFileName("");
              }}
              placeholder="https://example.com/team-photo.jpg"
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
                alt={name.trim() || "Client gallery preview"}
                className="h-40 w-full rounded-lg border border-slate-200 bg-white object-cover sm:w-72"
              />
            </div>
          )}
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : editingId ? "Save changes" : "Add to gallery"}
            </Button>
            <Button type="button" variant="outline" onClick={resetForm} disabled={saving}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="mt-5 text-sm text-slate-500">Loading client gallery…</p>
      ) : clients.length > 0 ? (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {clients.map((client) => (
            <article key={client.id} className="overflow-hidden rounded-xl border border-slate-200">
              <img src={client.image} alt={client.name} className="aspect-[3/2] w-full object-cover" />
              <div className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-semibold">{client.name}</h3>
                    {client.caption && (
                      <p className="mt-1 text-sm text-slate-500">{client.caption}</p>
                    )}
                    <p className="mt-2 text-xs text-slate-400">Order: {client.displayOrder}</p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => startEditing(client)}
                    >
                      Edit
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={saving}
                      onClick={() => void deleteClient(client)}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        !loading && (
          <p className="mt-5 rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
            No client photos yet. Add a client to start the gallery.
          </p>
        )
      )}
    </section>
  );
}
