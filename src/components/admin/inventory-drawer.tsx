"use client";

import { History, PackageCheck, X } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { calculateTotalStock, getVariantStatus } from "@/lib/inventory";
import { adjustVariantStock, formatINR } from "@/lib/store";
import {
  STOCK_TRANSACTION_TYPES,
  type Product,
  type ProductVariant,
  type StockMovement,
  type StockTransactionType,
} from "@/lib/types";
import { cn } from "@/lib/utils";

export function InventoryModal({
  product,
  onClose,
}: {
  product: Product;
  onClose: () => void;
}) {
  const variants = product.variants ?? [];
  const totalStock = calculateTotalStock(variants);
  const [adjusting, setAdjusting] = useState<ProductVariant | null>(null);
  const [newStock, setNewStock] = useState("");
  const [txType, setTxType] = useState<StockTransactionType>("Manual Adjustment");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  async function loadHistory() {
    setLoadingHistory(true);
    try {
      const res = await fetch(`/api/inventory/low-stock?productId=${encodeURIComponent(product.id)}`);
      if (res.ok) {
        const data = (await res.json()) as { movements?: StockMovement[] };
        setMovements(data.movements ?? []);
      }
    } catch {
      // Ignore network hiccup in history panel
    } finally {
      setLoadingHistory(false);
    }
  }

  useEffect(() => {
    void loadHistory();
  }, [product.id]);

  async function handleAdjustSubmit(e: FormEvent) {
    e.preventDefault();
    if (!adjusting) return;
    setError("");
    const parsed = Math.floor(Number(newStock));
    if (!Number.isInteger(parsed) || parsed < 0) {
      setError("Stock quantity must be a non-negative integer.");
      return;
    }
    setSaving(true);
    try {
      await adjustVariantStock(product.id, adjusting.id, {
        newStock: parsed,
        transactionType: txType,
        reason: reason.trim() || "Admin stock adjustment",
      });
      setAdjusting(null);
      setReason("");
      await loadHistory();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not adjust stock.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/55 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Inventory for ${product.name}`}
    >
      <div className="my-6 w-full max-w-4xl rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <div>
            <h3 className="flex items-center gap-2 font-display text-2xl font-extrabold">
              <PackageCheck className="h-5 w-5 text-primary" />
              {product.name} — Size-Wise Inventory
            </h3>
            <p className="text-xs text-muted-foreground">
              Total Active Stock: <strong className="text-primary">{totalStock}</strong> ·{" "}
              {variants.length} {variants.length === 1 ? "variant" : "variants"}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close inventory view"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <p className="mt-3 rounded-lg bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive">
            {error}
          </p>
        )}

        {adjusting && (
          <form
            onSubmit={handleAdjustSubmit}
            className="mt-4 grid gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4 sm:grid-cols-4"
          >
            <div className="sm:col-span-4">
              <p className="text-xs font-bold uppercase text-primary">
                Adjust Stock: {adjusting.color} / {adjusting.size} ({adjusting.sku})
              </p>
            </div>
            <label className="label-text">
              New Stock
              <input
                type="number"
                min="0"
                step="1"
                required
                value={newStock}
                onChange={(e) => setNewStock(e.target.value)}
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
                placeholder="e.g. Restock delivery / Damaged unit"
                className="field mt-1"
              />
            </label>
            <div className="flex gap-2 sm:col-span-4">
              <Button type="submit" size="sm" disabled={saving}>
                {saving ? "Saving…" : "Update Stock"}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setAdjusting(null)}
              >
                Cancel
              </Button>
            </div>
          </form>
        )}

        {variants.length === 0 ? (
          <p className="mt-6 rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">
            This product has no size-wise variants yet. Edit the product to add variants.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="p-3">Size</th>
                  <th className="p-3">Color</th>
                  <th className="p-3">SKU</th>
                  <th className="p-3 text-right">Price</th>
                  <th className="p-3 text-right">Stock</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {variants.map((v) => {
                  const status = getVariantStatus(v);
                  return (
                    <tr key={v.id}>
                      <td className="p-3 font-bold">{v.size}</td>
                      <td className="p-3">{v.color}</td>
                      <td className="p-3 font-mono text-xs">{v.sku}</td>
                      <td className="p-3 text-right font-semibold">{formatINR(v.salePrice)}</td>
                      <td className="p-3 text-right font-bold">{v.stockQuantity}</td>
                      <td className="p-3">
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                            status === "Available"
                              ? "bg-emerald-100 text-emerald-700"
                              : status === "Low Stock"
                                ? "bg-amber-100 text-amber-800"
                                : status === "Out of Stock"
                                  ? "bg-destructive/15 text-destructive"
                                  : "bg-slate-200 text-slate-600",
                          )}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setAdjusting(v);
                            setNewStock(String(v.stockQuantity));
                            setError("");
                          }}
                        >
                          Adjust Stock
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Stock Movement History */}
        <div className="mt-6">
          <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
            <History className="h-4 w-4 text-primary" />
            Stock Movement History
          </h4>
          {loadingHistory ? (
            <p className="mt-2 text-xs text-muted-foreground">Loading movement history…</p>
          ) : movements.length === 0 ? (
            <p className="mt-2 text-xs text-muted-foreground">No stock movements recorded yet.</p>
          ) : (
            <div className="mt-2 max-h-56 overflow-y-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="border-b bg-slate-50 uppercase text-slate-500">
                  <tr>
                    <th className="p-2">Date</th>
                    <th className="p-2">Variant</th>
                    <th className="p-2">Type</th>
                    <th className="p-2 text-right">Change</th>
                    <th className="p-2 text-right">New Stock</th>
                    <th className="p-2">Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {movements.map((m) => (
                    <tr key={m.id}>
                      <td className="p-2 text-muted-foreground">
                        {new Date(m.createdAt).toLocaleString("en-IN")}
                      </td>
                      <td className="p-2 font-medium">
                        {m.color} / {m.size} ({m.sku})
                      </td>
                      <td className="p-2">{m.transactionType}</td>
                      <td
                        className={cn(
                          "p-2 text-right font-bold",
                          m.changedQuantity >= 0 ? "text-emerald-600" : "text-destructive",
                        )}
                      >
                        {m.changedQuantity >= 0 ? `+${m.changedQuantity}` : m.changedQuantity}
                      </td>
                      <td className="p-2 text-right font-semibold">{m.newStock}</td>
                      <td className="p-2 text-muted-foreground">{m.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
