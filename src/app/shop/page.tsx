import type { Metadata } from "next";
import { Suspense } from "react";
import { ShopPage } from "@/components/pages/shop-page";

export const metadata: Metadata = {
  title: "Shop Sportswear — Jersey Minds",
  description:
    "Browse cricket, football, basketball, volleyball and kabaddi jerseys, tracksuits, track pants and more from Jersey Minds.",
  openGraph: {
    title: "Shop Sportswear — Jersey Minds",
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
