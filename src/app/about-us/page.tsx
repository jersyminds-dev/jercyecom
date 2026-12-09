import type { Metadata } from "next";
import { AboutUsPage } from "@/components/pages/about-us-page";

export const metadata: Metadata = {
  title: "About Us — JERSEYMINDS",
  description:
    "Discover JERSEYMINDS: sportswear, team kits and equipment selected to help athletes and teams play with confidence.",
};

export default function Page() {
  return <AboutUsPage />;
}
