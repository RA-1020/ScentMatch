import Link from "next/link";
import { type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EmptyStateProps {
  icon?: LucideIcon;
  heading: string;
  body: string;
  ctaText?: string;
  ctaHref?: string;
}

export function EmptyState({ icon: Icon, heading, body, ctaText, ctaHref }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-20 text-center">
      {Icon && (
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/8 bg-plum-900">
          <Icon className="h-5 w-5 text-plum-400" />
        </div>
      )}
      <div className="flex flex-col gap-2">
        <h3 className="font-display text-2xl text-plum-50">{heading}</h3>
        <p className="max-w-sm font-sans text-sm text-plum-300">{body}</p>
      </div>
      {ctaText && ctaHref && (
        <Button asChild>
          <Link href={ctaHref}>{ctaText}</Link>
        </Button>
      )}
    </div>
  );
}
