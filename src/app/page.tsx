import type { Metadata } from "next";
import { HomePage } from "@/components/pages/home-page";

export const metadata: Metadata = {
  title: "Jersey Minds — Design Your Team. Define Your Identity.",
  description:
    "Premium sportswear and custom teamwear: cricket, football, basketball, kabaddi jerseys, tracksuits and more. Custom kits from 20 pieces.",
  openGraph: {
    title: "Jersey Minds — Design Your Team. Define Your Identity.",
    description: "Custom Teamwear. Premium Sportswear. Made for Every Team.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
  },
};

export default function Page() {
  return <HomePage />;
}
