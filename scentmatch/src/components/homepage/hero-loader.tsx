"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

const HeroSection = dynamic(() => import("./hero-section"), {
  ssr: false,
  loading: () => (
    <section className="relative flex min-h-svh w-full items-center justify-center bg-plum-950">
      <div className="flex w-full max-w-[1280px] flex-col items-center gap-6 px-6 text-center">
        <Skeleton className="h-4 w-64" />
        <Skeleton className="h-20 w-full max-w-[900px]" />
        <Skeleton className="h-6 w-full max-w-[520px]" />
        <Skeleton className="h-14 w-full max-w-[560px] rounded-full" />
        <div className="flex gap-2">
          <Skeleton className="h-9 w-24 rounded-full" />
          <Skeleton className="h-9 w-28 rounded-full" />
          <Skeleton className="h-9 w-24 rounded-full" />
        </div>
      </div>
    </section>
  ),
});

export function HeroLoader() {
  return <HeroSection />;
}
