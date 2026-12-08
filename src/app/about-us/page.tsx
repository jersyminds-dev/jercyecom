import type { Metadata } from "next";
import { AboutUsPage } from "@/components/pages/about-us-page";

export const metadata: Metadata = {
  title: "About Us — Jersey Minds",
  description:
    "Discover Jersey Minds: sportswear, team kits and equipment selected to help athletes and teams play with confidence.",
};

export default function Page() {
  return <AboutUsPage />;
}
