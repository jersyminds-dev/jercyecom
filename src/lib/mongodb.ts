import "server-only";

import { GridFSBucket, MongoClient, type Collection } from "mongodb";
import type {
  CatalogSnapshot,
  CatalogueItem,
  CertificateShowcaseItem,
  ClientShowcaseItem,
  ContactMessage,
  CustomOrder,
  Order,
  StockMovement,
  Testimonial,
  WebsiteSettings,
} from "./types";

export interface CatalogDocument extends CatalogSnapshot {
  _id: string;
  revision: number;
}

export interface ClientGalleryDocument {
  _id: string;
  revision: number;
  clients: ClientShowcaseItem[];
}

export interface CertificateGalleryDocument {
  _id: string;
  revision: number;
  certificates: CertificateShowcaseItem[];
}

export interface CatalogueGalleryDocument {
  _id: string;
  revision: number;
  catalogues: CatalogueItem[];
}

export interface CustomerArchiveDocument {
  _id: string;
  email: string;
  archivedAt: string;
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
      db.collection("contact_messages").createIndex({ createdAt: -1 }),
      db.collection("testimonials").createIndex({ status: 1, createdAt: -1 }),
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

export async function getClientGalleryCollection(): Promise<Collection<ClientGalleryDocument>> {
  const db = await getDb();
  return db.collection<ClientGalleryDocument>("client_gallery");
}

export async function getCertificateGalleryCollection(): Promise<
  Collection<CertificateGalleryDocument>
> {
  const db = await getDb();
  return db.collection<CertificateGalleryDocument>("certificate_gallery");
}

export async function getCatalogueGalleryCollection(): Promise<
  Collection<CatalogueGalleryDocument>
> {
  const db = await getDb();
  return db.collection<CatalogueGalleryDocument>("catalogue_gallery");
}

export async function getCataloguePdfsBucket(): Promise<GridFSBucket> {
  return new GridFSBucket(await getDb(), { bucketName: "catalogue_pdfs" });
}

export async function getInventoryMovementsCollection(): Promise<Collection<StockMovement>> {
  const db = await getDb();
  return db.collection<StockMovement>("inventory_movements");
}

export async function getOrdersCollection(): Promise<Collection<Order>> {
  const db = await getDb();
  return db.collection<Order>("orders");
}

export async function getContactMessagesCollection(): Promise<Collection<ContactMessage>> {
  const db = await getDb();
  return db.collection<ContactMessage>("contact_messages");
}

export async function getCustomerArchivesCollection(): Promise<
  Collection<CustomerArchiveDocument>
> {
  const db = await getDb();
  return db.collection<CustomerArchiveDocument>("customer_archives");
}

export async function getTestimonialsCollection(): Promise<Collection<Testimonial>> {
  const db = await getDb();
  return db.collection<Testimonial>("testimonials");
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
