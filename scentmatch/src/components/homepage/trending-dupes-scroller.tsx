"use client";

import { motion } from "motion/react";
import type { TrendingDupeRow } from "@/types/rpc";
import { DupePairCard } from "@/components/features/dupe-pair-card";

const LUX_EASE = [0.22, 1, 0.36, 1] as const;

export function TrendingDupesScroller({ rows }: { rows: TrendingDupeRow[] }) {
  return (
    <div className="relative mt-12">
      <div className="cursor-grab snap-x snap-mandatory overflow-x-auto pb-4 active:cursor-grabbing [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: 0.08 } },
          }}
          className="flex gap-6 px-6"
        >
          {rows.map((row) => (
            <motion.div
              key={row.pair_id}
              variants={{
                hidden: { opacity: 0, y: 20 },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.6, ease: LUX_EASE },
                },
              }}
              className="snap-start"
            >
              <DupePairCard
                pairId={row.pair_id}
                originalId={row.original_id}
                originalName={row.original_name}
                originalBrand={row.original_brand_name}
                originalImage={row.original_image}
                dupeId={row.dupe_id}
                dupeName={row.dupe_name}
                dupeBrand={row.dupe_brand_name}
                dupeImage={row.dupe_image}
                communityScore={row.community_score ?? 0}
                voteCount={row.vote_count}
              />
            </motion.div>
          ))}
        </motion.div>
      </div>

      <div className="pointer-events-none absolute inset-y-0 left-0 w-20 bg-gradient-to-r from-plum-950 to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-20 bg-gradient-to-l from-plum-950 to-transparent" />
    </div>
  );
}
