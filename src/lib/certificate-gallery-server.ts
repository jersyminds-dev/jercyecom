import "server-only";

import { getCertificateGalleryCollection } from "./mongodb";
import type { CertificateShowcaseItem } from "./types";

export const CERTIFICATE_GALLERY_ID = "certificate-gallery";

export async function readCertificateGallery(): Promise<{
  certificates: CertificateShowcaseItem[];
  revision: number;
}> {
  const collection = await getCertificateGalleryCollection();
  const document = await collection.findOne({ _id: CERTIFICATE_GALLERY_ID });
  return {
    certificates: [...(document?.certificates ?? [])].sort((a, b) => a.displayOrder - b.displayOrder),
    revision: document?.revision ?? 0,
  };
}
