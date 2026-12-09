import type { Metadata } from "next";
import { CertificatesPage } from "@/components/pages/certificates-page";
import { SiteLayout } from "@/components/site/site-layout";

export const metadata: Metadata = {
  title: "Certificates — JERSEYMINDS",
  description: "View JERSEYMINDS registrations, certifications, and awards.",
};

export default function Page() {
  return (
    <SiteLayout>
      <CertificatesPage />
    </SiteLayout>
  );
}
