"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

type BackButtonVariant = "light" | "dark";

const VARIANT_CLASSES: Record<BackButtonVariant, string> = {
  light:
    "border-border/80 bg-white text-charcoal shadow-xs hover:border-primary/40 hover:text-primary",
  dark: "border-white/20 bg-white/10 text-white backdrop-blur-sm hover:border-white/40 hover:bg-white/20",
};

interface BackButtonProps {
  fallbackHref?: string;
  variant?: BackButtonVariant;
  className?: string;
}

/**
 * Navigates back in same-origin browsing history and falls back to a safe route
 * when the page is opened directly in a new tab.
 */
export function BackButton({
  fallbackHref = "/",
  variant = "light",
  className,
}: BackButtonProps) {
  const router = useRouter();

  const handleBack = () => {
    if (
      typeof window !== "undefined" &&
      window.history.length > 1 &&
      (!document.referrer || document.referrer.startsWith(window.location.origin))
    ) {
      router.back();
      return;
    }
    router.push(fallbackHref);
  };

  return (
    <button
      type="button"
      onClick={handleBack}
      className={cn(
        "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors",
        VARIANT_CLASSES[variant],
        className,
      )}
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      <span>Back</span>
    </button>
  );
}
