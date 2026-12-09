import type { Metadata } from "next";
import { CataloguesPage } from "@/components/pages/catalogues-page";
import { SiteLayout } from "@/components/site/site-layout";

export const metadata: Metadata = {
  title: "Catalogues PDF — JERSEYMINDS",
  description: "Browse the latest JERSEYMINDS sportswear and teamwear catalogues.",
};

export default function Page() {
  return (
    <SiteLayout>
      <CataloguesPage />
    </SiteLayout>
  );
}
