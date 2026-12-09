import type { ReactNode } from "react";
import { Footer } from "./footer";
import { Header } from "./header";
import { cn } from "@/lib/utils";

export function SiteLayout({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("site-layout flex min-h-screen flex-col bg-background", className)}>
      <Header />
      <main className="site-page-enter flex-1 pt-16 sm:pt-20">{children}</main>
      <Footer />
    </div>
  );
}
