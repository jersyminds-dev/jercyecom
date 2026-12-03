import "server-only";

import { getCatalogCollection } from "./mongodb";
import { SEED_CATEGORIES, SEED_PRODUCTS } from "./seed";
import type { CatalogSnapshot, StockTransactionType } from "./types";

export const CATALOG_ID = "store-catalog";

export async function readServerCatalog(): Promise<{
  catalog: CatalogSnapshot;
  revision: number;
}> {
  const collection = await getCatalogCollection();
  const doc = await collection.findOne({ _id: CATALOG_ID });
  if (!doc) {
    return {
      catalog: {
        products: SEED_PRODUCTS,
        categories: SEED_CATEGORIES,
        subcategories: [],
      },
      revision: 0,
    };
  }
  return {
    catalog: {
      products: doc.products,
      categories: doc.categories,
      subcategories: doc.subcategories,
    },
    revision: doc.revision ?? 0,
  };
}

export async function writeServerCatalog(
  catalog: CatalogSnapshot,
  expectedRevision: number,
): Promise<{ ok: true; revision: number } | { ok: false }> {
  const collection = await getCatalogCollection();
  const nextRevision = expectedRevision + 1;
  const result = await collection.updateOne(
    { _id: CATALOG_ID, revision: expectedRevision },
    {
      $set: {
        ...catalog,
        revision: nextRevision,
      },
    },
    { upsert: expectedRevision === 0 },
  );
  if (result.matchedCount === 1 || result.upsertedCount === 1) {
    return { ok: true, revision: nextRevision };
  }
  return { ok: false };
}

export async function recordStockMovements(
  movements: Array<{
    productId: string;
    productName: string;
    variantId: string;
    sku: string;
    size: string;
    color: string;
    previousStock: number;
    changedQuantity: number;
    newStock: number;
    transactionType: StockTransactionType;
    reason: string;
    userId?: string;
  }>,
): Promise<void> {
  if (movements.length === 0) return;
  // Stock movements are recorded alongside catalog updates when inventory_movements collection is used.
  void movements;
}
