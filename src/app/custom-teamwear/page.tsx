import type { Metadata } from "next";
import { CustomTeamwearPage } from "@/components/pages/custom-teamwear-page";

export const metadata: Metadata = {
  title: "Custom Teamwear — JERSEYMINDS",
};

export default function Page() {
  return <CustomTeamwearPage />;
}
