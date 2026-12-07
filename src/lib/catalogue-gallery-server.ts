import "server-only";

import { getCatalogueGalleryCollection } from "./mongodb";
import type { CatalogueItem } from "./types";

export const CATALOGUE_GALLERY_ID = "catalogue-gallery";

export async function readCatalogueGallery(): Promise<{
  catalogues: CatalogueItem[];
  revision: number;
}> {
  const collection = await getCatalogueGalleryCollection();
  const document = await collection.findOne({ _id: CATALOGUE_GALLERY_ID });
  return {
    catalogues: [...(document?.catalogues ?? [])].sort((a, b) => a.displayOrder - b.displayOrder),
    revision: document?.revision ?? 0,
  };
}

export function catalogueMetadata(catalogues: CatalogueItem[]): CatalogueItem[] {
  return catalogues.map(({ pdfData, pdfFileId, ...catalogue }) => ({
    ...catalogue,
    ...(pdfData || pdfFileId
      ? { pdfUrl: `/api/catalogues/${encodeURIComponent(catalogue.id)}/file` }
      : {}),
  }));
}
