"use client";

import { motion } from "motion/react";

const LUX_EASE = [0.22, 1, 0.36, 1] as const;

export function TrendingDupesHeading() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.6, ease: LUX_EASE }}
    >
      <h2 className="font-display text-3xl text-plum-50 md:text-5xl">Trending Dupes</h2>
      <p className="mt-3 font-serif text-xl italic text-plum-300">
        What the community says matches what you love.
      </p>
    </motion.div>
  );
}
