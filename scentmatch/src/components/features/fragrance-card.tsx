"use client";

import { motion } from "motion/react";

interface FragranceCardProps {
  name: string;
  brand: string;
  concentration?: string;
  rating?: number;
  cheapestPrice?: number;
  currency?: string;
  badge?: "Best Dupe" | "Budget Pick" | "Trending";
  poeticLine?: string;
}

export function FragranceCard({
  name,
  brand,
  concentration,
  rating,
  cheapestPrice,
  currency = "AED",
  badge,
  poeticLine,
}: FragranceCardProps) {
  return (
    <motion.div
      className="relative rounded-2xl border border-white/8 bg-plum-900 p-6 cursor-pointer select-none"
      whileHover={{}}
      transition={{ type: "spring", stiffness: 200, damping: 30, mass: 1 }}
      style={{ "--card-glow": "oklch(0.81 0.18 90 / 0.10)" } as React.CSSProperties}
    >
      {/* Gold glow on hover */}
      <motion.div
        className="pointer-events-none absolute inset-0 rounded-2xl"
        initial={{ opacity: 0 }}
        whileHover={{ opacity: 1 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        style={{
          boxShadow: "0 8px 32px oklch(0.81 0.18 90 / 0.12), 0 0 0 1px oklch(0.81 0.18 90 / 0.08)",
        }}
      />

      {badge && (
        <span className="absolute top-3 right-3 z-10 rounded-md border border-gold-400/40 bg-gold-400/15 px-2 py-0.5 font-sans text-xs font-medium text-gold-400">
          {badge}
        </span>
      )}

      <div className="relative flex flex-col gap-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="font-sans text-xs font-normal text-plum-300 truncate">{brand}</p>
            <h3 className="mt-0.5 font-sans text-base font-semibold text-plum-50 leading-snug truncate">
              {name}
            </h3>
          </div>
          {concentration && (
            <span className="shrink-0 rounded-md border border-white/8 bg-plum-800 px-2 py-0.5 font-sans text-xs font-medium text-plum-300">
              {concentration}
            </span>
          )}
        </div>

        {poeticLine && (
          <p className="font-serif italic text-sm text-plum-400 leading-snug">{poeticLine}</p>
        )}

        <div className="flex items-center justify-between">
          {rating != null && (
            <div className="flex items-center gap-1">
              <span className="font-sans text-sm font-semibold text-gold-400">{rating.toFixed(1)}</span>
              <span className="font-sans text-xs text-plum-400">/5</span>
            </div>
          )}
          {cheapestPrice != null && (
            <span className="font-sans text-sm font-medium text-plum-200">
              from {cheapestPrice} {currency}
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
}
