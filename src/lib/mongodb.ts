import "server-only";

import { MongoClient, type Collection } from "mongodb";
import type { CatalogSnapshot } from "./types";

interface CatalogDocument extends CatalogSnapshot {
  _id: string;
  revision: number;
}

declare global {
  var __jerzovaMongoClientPromise: Promise<MongoClient> | undefined;
}

function getMongoClientPromise(): Promise<MongoClient> {
  const uri = process.env["MONGODB_URI"];
  if (!uri) throw new Error("MONGODB_URI is not configured.");

  if (!globalThis.__jerzovaMongoClientPromise) {
    globalThis.__jerzovaMongoClientPromise = new MongoClient(uri).connect();
  }
  return globalThis.__jerzovaMongoClientPromise;
}

export async function getCatalogCollection(): Promise<Collection<CatalogDocument>> {
  const client = await getMongoClientPromise();
  return client.db(process.env["MONGODB_DB"] || "jercyecom").collection<CatalogDocument>("catalog");
}
