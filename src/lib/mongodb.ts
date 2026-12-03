import "server-only";

import { MongoClient, type Collection } from "mongodb";
import type { CatalogSnapshot, CustomOrder, Order, StockMovement, WebsiteSettings } from "./types";

export interface CatalogDocument extends CatalogSnapshot {
  _id: string;
  revision: number;
}

declare global {
  var __jerzovaMongoClientPromise: Promise<MongoClient> | undefined;
  var __jerzovaIndexesReady: boolean | undefined;
}

function getMongoClientPromise(): Promise<MongoClient> {
  const uri = process.env["MONGODB_URI"];
  if (!uri) throw new Error("MONGODB_URI is not configured.");

  if (!globalThis.__jerzovaMongoClientPromise) {
    globalThis.__jerzovaMongoClientPromise = new MongoClient(uri, {
      serverSelectionTimeoutMS: 5000,
      family: 4,
    })
      .connect()
      .catch((err) => {
        globalThis.__jerzovaMongoClientPromise = undefined;
        throw err;
      });
  }
  return globalThis.__jerzovaMongoClientPromise;
}

async function getDb() {
  const client = await getMongoClientPromise();
  const db = client.db(process.env["MONGODB_DB"] || "jercyecom");
  if (!globalThis.__jerzovaIndexesReady) {
    globalThis.__jerzovaIndexesReady = true;
    await Promise.all([
      db.collection("inventory_movements").createIndex({ productId: 1, createdAt: -1 }),
      db.collection("inventory_movements").createIndex({ variantId: 1 }),
      db.collection("inventory_movements").createIndex({ sku: 1 }),
      db.collection("orders").createIndex({ id: 1 }, { unique: true }),
    ]).catch(() => {
      globalThis.__jerzovaIndexesReady = false;
    });
  }
  return db;
}

export async function getCatalogCollection(): Promise<Collection<CatalogDocument>> {
  const db = await getDb();
  return db.collection<CatalogDocument>("catalog");
}

export async function getInventoryMovementsCollection(): Promise<Collection<StockMovement>> {
  const db = await getDb();
  return db.collection<StockMovement>("inventory_movements");
}

export async function getOrdersCollection(): Promise<Collection<Order>> {
  const db = await getDb();
  return db.collection<Order>("orders");
}

export async function getCustomOrdersCollection(): Promise<Collection<CustomOrder>> {
  const db = await getDb();
  return db.collection<CustomOrder>("custom_orders");
}

export async function getSettingsCollection(): Promise<
  Collection<WebsiteSettings & { _id: string }>
> {
  const db = await getDb();
  return db.collection<WebsiteSettings & { _id: string }>("settings");
}
