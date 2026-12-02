import type { Metadata } from "next";
import { Suspense } from "react";
import { ShopPage } from "@/components/pages/shop-page";

export const metadata: Metadata = {
  title: "Shop Sportswear — JERZCRAFT",
  description:
    "Browse cricket, football, basketball, volleyball and kabaddi jerseys, tracksuits, track pants and more from JERZCRAFT.",
  openGraph: {
    title: "Shop Sportswear — JERZCRAFT",
    description: "Premium sportswear for every team. Filter by category, search and sort.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
  },
};

export default function Page() {
  return (
    <Suspense>
      <ShopPage />
    </Suspense>
  );
}
