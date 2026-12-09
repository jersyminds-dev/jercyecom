import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-montserrat",
  display: "swap",
});

export const metadata: Metadata = {
  title: "JERSEYMINDS — Custom Teamwear & Premium Sportswear",
  description:
    "JERSEYMINDS: design your team, define your identity. Shop premium cricket, football, basketball and more teamwear — or build fully custom jerseys for your squad.",
  openGraph: {
    title: "JERSEYMINDS — Custom Teamwear & Premium Sportswear",
    description: "Custom Teamwear. Premium Sportswear. Made for Every Team.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
  },
  icons: {
    icon: [
      { url: "/images/site-icon.png?v=2", type: "image/png" },
      { url: "/favicon.ico?v=2", type: "image/x-icon" },
    ],
    shortcut: "/favicon.ico?v=2",
    apple: "/images/site-icon.png?v=2",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={montserrat.variable}>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
