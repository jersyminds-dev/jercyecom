import type { Metadata } from "next";
import { CataloguesPage } from "@/components/pages/catalogues-page";
import { SiteLayout } from "@/components/site/site-layout";

export const metadata: Metadata = {
  title: "Catalogues PDF — JERZCRAFT",
  description: "Browse the latest JERZCRAFT sportswear and teamwear catalogues.",
};

export default function Page() {
  return (
    <SiteLayout>
      <CataloguesPage />
    </SiteLayout>
  );
}
