import type { Metadata } from "next";
import { ClientsPage } from "@/components/pages/clients-page";
import { SiteLayout } from "@/components/site/site-layout";

export const metadata: Metadata = {
  title: "Our Clients — JERSEYMINDS",
  description: "See the teams and organizations who trust JERSEYMINDS for their sportswear.",
};

export default function Page() {
  return (
    <SiteLayout>
      <ClientsPage />
    </SiteLayout>
  );
}
