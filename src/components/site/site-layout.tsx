import type { ReactNode } from "react";
import { Footer } from "./footer";
import { Header } from "./header";

export function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="site-layout flex min-h-screen flex-col bg-background">
      <Header />
      <main className="site-page-enter flex-1">{children}</main>
      <Footer />
    </div>
  );
}
