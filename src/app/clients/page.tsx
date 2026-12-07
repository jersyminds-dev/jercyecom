import type { Metadata } from "next";
import { ClientsPage } from "@/components/pages/clients-page";
import { SiteLayout } from "@/components/site/site-layout";

export const metadata: Metadata = {
  title: "Our Clients — JERZCRAFT",
  description: "See the teams and organizations who trust JERZCRAFT for their sportswear.",
};

export default function Page() {
  return (
    <SiteLayout>
      <ClientsPage />
    </SiteLayout>
  );
}
