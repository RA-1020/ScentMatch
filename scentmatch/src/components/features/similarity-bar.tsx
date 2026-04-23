"use client";

import { motion } from "motion/react";

interface SimilarityBarProps {
  percentage: number;
  label?: string;
}

export function SimilarityBar({ percentage, label }: SimilarityBarProps) {
  const clamped = Math.min(100, Math.max(0, percentage));

  return (
    <div className="flex items-center gap-3">
      <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-plum-800">
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-plum-400 to-gold-400"
          initial={{ width: 0 }}
          animate={{ width: `${clamped}%` }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
      <span className="w-10 shrink-0 text-right font-sans text-sm font-semibold text-plum-50">
        {label ?? `${clamped}%`}
      </span>
    </div>
  );
}
