import type { Metadata } from "next";
import { CustomTeamwearPage } from "@/components/pages/custom-teamwear-page";

export const metadata: Metadata = {
  title: "Custom Teamwear — JERZCRAFT",
};

export default function Page() {
  return <CustomTeamwearPage />;
}
