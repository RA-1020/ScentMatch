import { Suspense } from "react";
import { Sparkles } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/features/empty-state";
import { getTopAccords } from "@/lib/data/home";

import { AccordsHeading } from "./accords-heading";
import { AccordsGrid } from "./accords-grid";

export function AccordsSection() {
  return (
    <section id="accords" className="relative py-32">
      <div className="mx-auto max-w-[1280px] px-6">
        <AccordsHeading />
        <Suspense fallback={<AccordsSkeleton />}>
          <AccordsContent />
        </Suspense>
      </div>
    </section>
  );
}

async function AccordsContent() {
  const { data, error } = await getTopAccords(24);

  if (error || !data || data.length === 0) {
    return (
      <div className="mt-12 rounded-2xl border border-border bg-card">
        <EmptyState
          icon={Sparkles}
          heading="No accords available yet"
          body="Accord data hasn't been imported for this project."
        />
      </div>
    );
  }

  return <AccordsGrid rows={data} />;
}

function AccordsSkeleton() {
  return (
    <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: 12 }).map((_, i) => (
        <Skeleton key={i} className="h-[120px] rounded-2xl" />
      ))}
    </div>
  );
}
