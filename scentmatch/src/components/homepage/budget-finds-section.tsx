import { Suspense } from "react";
import { Wallet } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/features/empty-state";
import { getBudgetAlternatives } from "@/lib/data/home";

import { BudgetFindsHeading } from "./budget-finds-heading";
import { BudgetFindsGrid } from "./budget-finds-grid";

export function BudgetFindsSection() {
  return (
    <section id="budget" className="relative py-32">
      <div className="mx-auto max-w-[1280px] px-6">
        <BudgetFindsHeading />
        <Suspense fallback={<BudgetFindsSkeleton />}>
          <BudgetFindsContent />
        </Suspense>
      </div>
    </section>
  );
}

async function BudgetFindsContent() {
  const { data, error } = await getBudgetAlternatives(6);

  if (error || !data || data.length === 0) {
    return (
      <div className="mt-12 rounded-2xl border border-border bg-card">
        <EmptyState
          icon={Wallet}
          heading="No budget alternatives yet"
          body="Need price data on both sides of a dupe pair."
        />
      </div>
    );
  }

  return <BudgetFindsGrid rows={data} />;
}

function BudgetFindsSkeleton() {
  return (
    <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      <Skeleton className="h-[280px] rounded-2xl md:col-span-2" />
      <Skeleton className="h-[280px] rounded-2xl" />
      <Skeleton className="h-[280px] rounded-2xl" />
      <Skeleton className="h-[280px] rounded-2xl" />
      <Skeleton className="h-[280px] rounded-2xl" />
    </div>
  );
}
