import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function SectionHeader({
  title,
  subtitle,
  linkTo,
  linkLabel,
}: {
  title: string;
  subtitle?: string;
  linkTo?: string;
  linkLabel?: string;
}) {
  return (
    <div className="site-section-heading mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 className="section-title text-3xl text-foreground sm:text-4xl">{title}</h2>
        <div className="mt-2 h-1 w-14 rounded-full bg-primary" />
        {subtitle && <p className="mt-3 max-w-xl text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {linkTo && linkLabel && (
        <Link
          href={linkTo}
          className="inline-flex items-center gap-1.5 text-sm font-bold uppercase tracking-wider text-primary hover:underline"
        >
          {linkLabel}
          <ArrowRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}
