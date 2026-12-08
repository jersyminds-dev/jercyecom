import type { Metadata } from "next";
import { CataloguesPage } from "@/components/pages/catalogues-page";
import { SiteLayout } from "@/components/site/site-layout";

export const metadata: Metadata = {
  title: "Catalogues PDF — Jersey Minds",
  description: "Browse the latest Jersey Minds sportswear and teamwear catalogues.",
};

export default function Page() {
  return (
    <SiteLayout>
      <CataloguesPage />
    </SiteLayout>
  );
}
