"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { toTitleCase } from "@/lib/utils/format";
import { SimilarityBar } from "./similarity-bar";

export interface DupePairCardProps {
  originalId: string;
  originalName: string;
  originalBrand: string;
  originalImage: string | null;
  dupeId: string;
  dupeName: string;
  dupeBrand: string;
  dupeImage: string | null;
  communityScore: number;
  voteCount: number;
  pairId: string;
}

const LUX_EASE = [0.22, 1, 0.36, 1] as const;

export function DupePairCard({
  originalId,
  originalName,
  originalBrand,
  dupeId,
  dupeName,
  dupeBrand,
  communityScore,
  voteCount,
}: DupePairCardProps) {
  const pct = Math.round(Math.max(0, Math.min(10, communityScore)) * 10);
  const href = `/compare?a=${encodeURIComponent(originalId)}&b=${encodeURIComponent(dupeId)}`;
  const originalDisplay = toTitleCase(originalName);
  const dupeDisplay = toTitleCase(dupeName);

  return (
    <Link
      href={href}
      className="group relative block w-[380px] shrink-0 overflow-hidden rounded-2xl border border-border bg-card transition-shadow duration-300 hover:shadow-[0_8px_32px_color-mix(in_oklch,var(--color-gold-400)_12%,transparent)]"
    >
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          boxShadow:
            "0 0 0 1px color-mix(in oklch, var(--color-gold-400) 12%, transparent) inset",
        }}
      />

      <div className="flex min-h-[240px] flex-col justify-between p-5">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p
              title={originalBrand}
              className="truncate font-sans text-xs font-normal text-plum-400"
            >
              {originalBrand}
            </p>
            <p
              title={originalDisplay}
              className="mt-0.5 truncate font-sans text-base font-semibold text-plum-50"
            >
              {originalDisplay}
            </p>
          </div>

          <motion.span
            aria-hidden
            className="shrink-0 self-center font-display text-2xl text-gold-400 transition-transform duration-300 group-hover:translate-x-2"
            animate={{ opacity: [0.6, 1, 0.6] }}
            transition={{ duration: 3, repeat: Infinity, ease: LUX_EASE }}
          >
            →
          </motion.span>

          <div className="min-w-0 flex-1 text-right">
            <p
              title={dupeBrand}
              className="truncate font-sans text-xs font-normal text-plum-400"
            >
              {dupeBrand}
            </p>
            <p
              title={dupeDisplay}
              className="mt-0.5 truncate font-sans text-base font-semibold text-plum-50"
            >
              {dupeDisplay}
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-1.5">
          <SimilarityBar percentage={pct} />
          <p className="font-sans text-xs text-plum-400">
            {pct}% · {voteCount} {voteCount === 1 ? "vote" : "votes"}
          </p>
        </div>
      </div>
    </Link>
  );
}
