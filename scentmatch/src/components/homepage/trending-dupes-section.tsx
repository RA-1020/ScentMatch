import { Suspense } from "react";
import { Droplets } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/features/empty-state";
import { getTrendingDupes } from "@/lib/data/home";

import { TrendingDupesHeading } from "./trending-dupes-heading";
import { TrendingDupesScroller } from "./trending-dupes-scroller";

export function TrendingDupesSection() {
  return (
    <section id="trending" className="relative py-32">
      <div className="mx-auto max-w-[1280px] px-6">
        <TrendingDupesHeading />
      </div>
      <Suspense fallback={<TrendingDupesSkeleton />}>
        <TrendingDupesContent />
      </Suspense>
    </section>
  );
}

async function TrendingDupesContent() {
  const { data, error } = await getTrendingDupes(10);

  if (error || !data || data.length === 0) {
    return (
      <div className="mx-auto mt-12 max-w-[1280px] px-6">
        <div className="rounded-2xl border border-border bg-card">
          <EmptyState
            icon={Droplets}
            heading="No trending dupes yet"
            body="Be the first to vote on a dupe pair."
          />
        </div>
      </div>
    );
  }

  return <TrendingDupesScroller rows={data} />;
}

function TrendingDupesSkeleton() {
  return (
    <div className="relative mt-12">
      <div className="overflow-hidden">
        <div className="flex gap-6 px-6 pb-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton
              key={i}
              className="h-[240px] w-[380px] shrink-0 rounded-2xl"
            />
          ))}
        </div>
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-20 bg-gradient-to-r from-plum-950 to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-20 bg-gradient-to-l from-plum-950 to-transparent" />
    </div>
  );
}
