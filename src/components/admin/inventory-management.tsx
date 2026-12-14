"use client";

import {
  AlertTriangle,
  Barcode,
  Boxes,
  History,
  Minus,
  PackageCheck,
  Plus,
  Search,
} from "lucide-react";
import { Fragment, useEffect, useMemo, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { getVariantStatus } from "@/lib/inventory";
import { colorHex } from "@/lib/defaults";
import {
  adjustVariantStock,
  deleteProductVariant,
  formatINR,
  updateProductVariant,
} from "@/lib/store";
import {
  STOCK_TRANSACTION_TYPES,
  type Product,
  type ProductVariant,
  type StockMovement,
  type StockTransactionType,
} from "@/lib/types";
import { cn } from "@/lib/utils";

interface SkuRow {
  product: Product;
  variant: ProductVariant;
  status: ReturnType<typeof getVariantStatus>;
}

export function InventoryManagement({
  products,
  onNotice,
}: {
  products: Product[];
  onNotice: (msg: string) => void;
}) {
  const [skuSearch, setSkuSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "Available" | "Low Stock" | "Out of Stock" | "Inactive"
  >("all");

  // Quick SKU lookup & adjust form
  const [quickSku, setQuickSku] = useState("");
  const [selectedRow, setSelectedRow] = useState<SkuRow | null>(null);
  const [newStockInput, setNewStockInput] = useState("");
  const [txType, setTxType] = useState<StockTransactionType>("Purchase");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [editingRow, setEditingRow] = useState<SkuRow | null>(null);
  const [editValues, setEditValues] = useState({
    size: "",
    color: "",
    sku: "",
    barcode: "",
    originalPrice: "",
    salePrice: "",
    lowStockThreshold: "",
    isActive: true,
  });

  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const allSkuRows: SkuRow[] = useMemo(() => {
    const rows: SkuRow[] = [];
    for (const product of products) {
      for (const variant of product.variants ?? []) {
        rows.push({
          product,
          variant,
          status: getVariantStatus(variant),
        });
      }
    }
    return rows;
  }, [products]);

  const filteredRows = useMemo(() => {
    const q = skuSearch.trim().toLowerCase();
    return allSkuRows.filter(({ product, variant, status }) => {
      if (statusFilter !== "all" && status !== statusFilter) return false;
      if (!q) return true;
      return (
        variant.sku.toLowerCase().includes(q) ||
        (variant.barcode ?? "").toLowerCase().includes(q) ||
        product.name.toLowerCase().includes(q) ||
        variant.color.toLowerCase().includes(q) ||
        variant.size.toLowerCase().includes(q)
      );
    });
  }, [allSkuRows, skuSearch, statusFilter]);

  const stats = useMemo(() => {
    let totalUnits = 0;
    let lowCount = 0;
    let outCount = 0;
    for (const r of allSkuRows) {
      if (r.variant.isActive) totalUnits += r.variant.stockQuantity;
      if (r.status === "Low Stock") lowCount += 1;
      if (r.status === "Out of Stock") outCount += 1;
    }
    return { totalSkus: allSkuRows.length, totalUnits, lowCount, outCount };
  }, [allSkuRows]);

  async function loadMovements() {
    setLoadingHistory(true);
    try {
      const res = await fetch("/api/inventory/low-stock");
      if (res.ok) {
        const data = (await res.json()) as { movements?: StockMovement[] };
        setMovements(data.movements ?? []);
      }
    } catch {
      // Ignore if offline
    } finally {
      setLoadingHistory(false);
    }
  }

  useEffect(() => {
    void loadMovements();
  }, []);

  function handleQuickSkuLookup(e: FormEvent) {
    e.preventDefault();
    const q = quickSku.trim().toLowerCase();
    if (!q) return;
    const match = allSkuRows.find(
      (r) =>
        r.variant.sku.toLowerCase() === q || (r.variant.barcode ?? "").toLowerCase() === q,
    );
    if (!match) {
      onNotice(`No variant found with SKU or barcode "${quickSku.trim()}".`);
      setSelectedRow(null);
      return;
    }
    setSelectedRow(match);
    setNewStockInput(String(match.variant.stockQuantity));
  }

  async function handleQuickAdjustSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selectedRow) return;
    const parsed = Math.floor(Number(newStockInput));
    if (!Number.isInteger(parsed) || parsed < 0) {
      onNotice("Stock quantity must be a non-negative integer.");
      return;
    }
    setSaving(true);
    try {
      await adjustVariantStock(selectedRow.product.id, selectedRow.variant.id, {
        newStock: parsed,
        transactionType: txType,
        reason: reason.trim() || `SKU ${selectedRow.variant.sku} updated`,
      });
      onNotice(`Updated ${selectedRow.variant.sku} stock to ${parsed}.`);
      setSelectedRow(null);
      setQuickSku("");
      setReason("");
      await loadMovements();
    } catch (err) {
      onNotice(err instanceof Error ? err.message : "Could not adjust SKU stock.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeltaAdjust(row: SkuRow, delta: number) {
    setSaving(true);
    try {
      await adjustVariantStock(row.product.id, row.variant.id, {
        quantityChange: delta,
        transactionType: delta > 0 ? "Purchase" : "Manual Adjustment",
        reason: `Quick ${delta > 0 ? "+1" : "-1"} by SKU ${row.variant.sku}`,
      });
      onNotice(
        `${row.variant.sku} stock updated (${row.variant.stockQuantity + delta}).`,
      );
      await loadMovements();
    } catch (err) {
      onNotice(err instanceof Error ? err.message : "Could not adjust stock.");
    } finally {
      setSaving(false);
    }
  }

  function startEditing(row: SkuRow) {
    setEditingRow(row);
    setEditValues({
      size: row.variant.size,
      color: row.variant.color,
      sku: row.variant.sku,
      barcode: row.variant.barcode ?? "",
      originalPrice: String(row.variant.originalPrice),
      salePrice: String(row.variant.salePrice),
      lowStockThreshold: String(row.variant.lowStockThreshold),
      isActive: row.variant.isActive,
    });
  }

  async function handleEditSubmit(event: FormEvent) {
    event.preventDefault();
    if (!editingRow) return;
    const originalPrice = Number(editValues.originalPrice);
    const salePrice = Number(editValues.salePrice);
    const lowStockThreshold = Number(editValues.lowStockThreshold);
    if (
      !editValues.size.trim() ||
      !editValues.color.trim() ||
      !editValues.sku.trim() ||
      !Number.isFinite(originalPrice) ||
      !Number.isFinite(salePrice) ||
      !Number.isInteger(lowStockThreshold) ||
      lowStockThreshold < 0
    ) {
      onNotice("Enter a size, colour, SKU, valid prices, and a non-negative stock threshold.");
      return;
    }

    setSaving(true);
    try {
      await updateProductVariant(editingRow.product.id, editingRow.variant.id, {
        size: editValues.size.trim(),
        color: editValues.color.trim(),
        sku: editValues.sku.trim(),
        barcode: editValues.barcode.trim(),
        originalPrice,
        salePrice,
        lowStockThreshold,
        isActive: editValues.isActive,
      });
      onNotice(`Updated inventory item ${editValues.sku.trim()}.`);
      setEditingRow(null);
    } catch (err) {
      onNotice(err instanceof Error ? err.message : "Could not update inventory item.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteVariant(row: SkuRow) {
    if (!window.confirm(`Delete SKU "${row.variant.sku}"? Stock movement history will remain.`)) {
      return;
    }
    setSaving(true);
    try {
      await deleteProductVariant(row.product.id, row.variant.id);
      if (editingRow?.variant.id === row.variant.id) setEditingRow(null);
      if (selectedRow?.variant.id === row.variant.id) setSelectedRow(null);
      onNotice(`Deleted inventory item ${row.variant.sku}.`);
    } catch (err) {
      onNotice(err instanceof Error ? err.message : "Could not delete inventory item.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mt-6 space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div>
        <h2 className="font-display text-2xl font-bold">SKU Inventory Management</h2>
        <p className="text-sm text-muted-foreground">
          Manage stock quantities, low-stock alerts, and stock movements by SKU code or barcode.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Total SKUs</p>
          <p className="mt-1 font-sans text-2xl font-bold text-slate-900">
            {stats.totalSkus}
          </p>
        </div>
        <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4">
          <p className="text-xs font-semibold uppercase text-primary">Total Units in Stock</p>
          <p className="mt-1 font-sans text-2xl font-bold text-primary">
            {stats.totalUnits}
          </p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
          <p className="text-xs font-semibold uppercase text-amber-800">Low Stock SKUs</p>
          <p className="mt-1 font-sans text-2xl font-bold text-amber-700">
            {stats.lowCount}
          </p>
        </div>
        <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-4">
          <p className="text-xs font-semibold uppercase text-rose-700">Out of Stock SKUs</p>
          <p className="mt-1 font-sans text-2xl font-bold text-rose-600">
            {stats.outCount}
          </p>
        </div>
      </div>

      {/* Quick SKU Lookup & Adjust */}
      <div className="rounded-xl border border-blue-200 bg-blue-50/30 p-4">
        <form onSubmit={handleQuickSkuLookup} className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[240px]">
            <Barcode className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" />
            <input
              value={quickSku}
              onChange={(e) => setQuickSku(e.target.value)}
              placeholder="Scan or enter exact SKU / Barcode (e.g. CJ-RED-M)…"
              className="field bg-white pl-9 font-mono text-xs"
            />
          </div>
          <Button type="submit" size="sm">
            Find SKU
          </Button>
        </form>

        {selectedRow && (
          <form
            onSubmit={handleQuickAdjustSubmit}
            className="mt-4 grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2 sm:col-span-4">
              <div>
                <span className="font-mono text-xs font-bold text-primary">
                  {selectedRow.variant.sku}
                </span>
                <p className="font-semibold">
                  {selectedRow.product.name} · {selectedRow.variant.color} /{" "}
                  {selectedRow.variant.size}
                </p>
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold">
                Current Stock: {selectedRow.variant.stockQuantity}
              </span>
            </div>
            <label className="label-text">
              New Stock
              <input
                type="number"
                min="0"
                step="1"
                required
                value={newStockInput}
                onChange={(e) => setNewStockInput(e.target.value)}
                className="field mt-1"
              />
            </label>
            <label className="label-text">
              Transaction Type
              <select
                value={txType}
                onChange={(e) => setTxType(e.target.value as StockTransactionType)}
                className="field mt-1"
              >
                {STOCK_TRANSACTION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <label className="label-text sm:col-span-2">
              Reason
              <input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Restock batch #12"
                className="field mt-1"
              />
            </label>
            <div className="flex gap-2 sm:col-span-4">
              <Button type="submit" size="sm" disabled={saving}>
                {saving ? "Updating…" : "Update SKU Stock"}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setSelectedRow(null)}
              >
                Cancel
              </Button>
            </div>
          </form>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={skuSearch}
            onChange={(e) => setSkuSearch(e.target.value)}
            placeholder="Filter by SKU, barcode, product, colour, or size…"
            className="field pl-9"
          />
        </div>
        <select
          aria-label="Filter by stock status"
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(
              e.target.value as "all" | "Available" | "Low Stock" | "Out of Stock" | "Inactive",
            )
          }
          className="field w-auto"
        >
          <option value="all">All Statuses</option>
          <option value="Available">Available</option>
          <option value="Low Stock">Low Stock</option>
          <option value="Out of Stock">Out of Stock</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      {/* SKU Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full min-w-[780px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">SKU / Barcode</th>
              <th className="px-3 py-3">Product</th>
              <th className="px-3 py-3">Variant</th>
              <th className="px-3 py-3 text-right">Price</th>
              <th className="px-3 py-3 text-right">Stock</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {filteredRows.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-xs text-muted-foreground">
                  {allSkuRows.length === 0 ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Boxes className="h-4 w-4" /> No size-wise variants yet. Add variants in{" "}
                      <strong>Products</strong> to manage stock by SKU.
                    </span>
                  ) : (
                    "No SKUs match your search or status filter."
                  )}
                </td>
              </tr>
            ) : (
              filteredRows.map((row) => (
                <Fragment key={row.variant.id}>
                <tr className="hover:bg-blue-50/30">
                  <td className="px-4 py-3">
                    <p className="font-mono text-xs font-bold text-slate-900">
                      {row.variant.sku}
                    </p>
                    {row.variant.barcode && (
                      <p className="font-mono text-[10px] text-slate-400">
                        {row.variant.barcode}
                      </p>
                    )}
                  </td>
                  <td className="px-3 py-3 font-medium text-slate-800">{row.product.name}</td>
                  <td className="px-3 py-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold">
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-black/20"
                        style={{ backgroundColor: colorHex(row.variant.color) }}
                      />
                      {row.variant.color} · {row.variant.size}
                    </span>
                  </td>
                  <td className="price px-3 py-3 text-right">
                    {formatINR(row.variant.salePrice)}
                  </td>
                  <td className="px-3 py-3 text-right font-bold">{row.variant.stockQuantity}</td>
                  <td className="px-3 py-3">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold",
                        row.status === "Available"
                          ? "bg-emerald-100 text-emerald-700"
                          : row.status === "Low Stock"
                            ? "bg-amber-100 text-amber-800"
                            : row.status === "Out of Stock"
                              ? "bg-rose-100 text-rose-700"
                              : "bg-slate-200 text-slate-600",
                      )}
                    >
                      {row.status === "Low Stock" && <AlertTriangle className="h-3 w-3" />}
                      {row.status === "Available" && <PackageCheck className="h-3 w-3" />}
                      {row.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={saving || row.variant.stockQuantity <= 0}
                        onClick={() => void handleDeltaAdjust(row, -1)}
                        aria-label={`Decrease ${row.variant.sku}`}
                        className="grid h-7 w-7 place-items-center rounded border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleDeltaAdjust(row, 1)}
                        aria-label={`Increase ${row.variant.sku}`}
                        className="grid h-7 w-7 place-items-center rounded border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => startEditing(row)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleDeleteVariant(row)}
                        className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => {
                          setSelectedRow(row);
                          setQuickSku(row.variant.sku);
                          setNewStockInput(String(row.variant.stockQuantity));
                        }}
                        className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-bold text-primary hover:bg-primary hover:text-white"
                      >
                        Adjust
                      </button>
                    </div>
                  </td>
                </tr>
                {editingRow?.variant.id === row.variant.id && (
                  <tr>
                    <td colSpan={7} className="bg-slate-50 p-4">
                      <form onSubmit={handleEditSubmit} className="grid gap-3 sm:grid-cols-4">
                        <label className="label-text">
                          Size
                          <input
                            value={editValues.size}
                            onChange={(event) =>
                              setEditValues((current) => ({ ...current, size: event.target.value }))
                            }
                            required
                            className="field mt-1"
                          />
                        </label>
                        <label className="label-text">
                          Colour
                          <input
                            value={editValues.color}
                            onChange={(event) =>
                              setEditValues((current) => ({ ...current, color: event.target.value }))
                            }
                            required
                            className="field mt-1"
                          />
                        </label>
                        <label className="label-text">
                          SKU
                          <input
                            value={editValues.sku}
                            onChange={(event) =>
                              setEditValues((current) => ({ ...current, sku: event.target.value }))
                            }
                            required
                            className="field mt-1"
                          />
                        </label>
                        <label className="label-text">
                          Barcode
                          <input
                            value={editValues.barcode}
                            onChange={(event) =>
                              setEditValues((current) => ({
                                ...current,
                                barcode: event.target.value,
                              }))
                            }
                            className="field mt-1"
                          />
                        </label>
                        <label className="label-text">
                          Original price
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={editValues.originalPrice}
                            onChange={(event) =>
                              setEditValues((current) => ({
                                ...current,
                                originalPrice: event.target.value,
                              }))
                            }
                            required
                            className="field mt-1"
                          />
                        </label>
                        <label className="label-text">
                          Sale price
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={editValues.salePrice}
                            onChange={(event) =>
                              setEditValues((current) => ({
                                ...current,
                                salePrice: event.target.value,
                              }))
                            }
                            required
                            className="field mt-1"
                          />
                        </label>
                        <label className="label-text">
                          Low stock threshold
                          <input
                            type="number"
                            min="0"
                            step="1"
                            value={editValues.lowStockThreshold}
                            onChange={(event) =>
                              setEditValues((current) => ({
                                ...current,
                                lowStockThreshold: event.target.value,
                              }))
                            }
                            required
                            className="field mt-1"
                          />
                        </label>
                        <label className="flex items-center gap-2 pt-6 text-sm font-medium">
                          <input
                            type="checkbox"
                            checked={editValues.isActive}
                            onChange={(event) =>
                              setEditValues((current) => ({
                                ...current,
                                isActive: event.target.checked,
                              }))
                            }
                          />
                          Active
                        </label>
                        <div className="flex gap-2 sm:col-span-4">
                          <Button type="submit" size="sm" disabled={saving}>
                            {saving ? "Saving…" : "Save changes"}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={saving}
                            onClick={() => setEditingRow(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      </form>
                    </td>
                  </tr>
                )}
                </Fragment>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Recent Stock Movements */}
      <div>
        <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
          <History className="h-4 w-4 text-primary" />
          Recent Stock Movement History
        </h3>
        {loadingHistory ? (
          <p className="mt-2 text-xs text-muted-foreground">Loading movement history…</p>
        ) : movements.length === 0 ? (
          <p className="mt-2 text-xs text-muted-foreground">No stock movements recorded yet.</p>
        ) : (
          <div className="mt-2 max-h-60 overflow-y-auto rounded-lg border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="border-b bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="p-2.5">Date</th>
                  <th className="p-2.5">SKU</th>
                  <th className="p-2.5">Product</th>
                  <th className="p-2.5">Type</th>
                  <th className="p-2.5 text-right">Change</th>
                  <th className="p-2.5 text-right">New Stock</th>
                  <th className="p-2.5">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {movements.map((m) => (
                  <tr key={m.id}>
                    <td className="p-2.5 text-muted-foreground">
                      {new Date(m.createdAt).toLocaleString("en-IN")}
                    </td>
                    <td className="p-2.5 font-mono font-semibold">{m.sku}</td>
                    <td className="p-2.5">
                      {m.productName} ({m.color} / {m.size})
                    </td>
                    <td className="p-2.5">{m.transactionType}</td>
                    <td
                      className={cn(
                        "p-2.5 text-right font-bold",
                        m.changedQuantity >= 0 ? "text-emerald-600" : "text-destructive",
                      )}
                    >
                      {m.changedQuantity >= 0 ? `+${m.changedQuantity}` : m.changedQuantity}
                    </td>
                    <td className="p-2.5 text-right font-semibold">{m.newStock}</td>
                    <td className="p-2.5 text-muted-foreground">{m.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
