import "server-only";

import { getClientGalleryCollection } from "./mongodb";
import type { ClientShowcaseItem } from "./types";

export const CLIENT_GALLERY_ID = "client-gallery";

export async function readClientGallery(): Promise<{
  clients: ClientShowcaseItem[];
  revision: number;
}> {
  const collection = await getClientGalleryCollection();
  const document = await collection.findOne({ _id: CLIENT_GALLERY_ID });
  return {
    clients: [...(document?.clients ?? [])].sort((a, b) => a.displayOrder - b.displayOrder),
    revision: document?.revision ?? 0,
  };
}
