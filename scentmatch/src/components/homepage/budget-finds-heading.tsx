"use client";

import { motion } from "motion/react";

const LUX_EASE = [0.22, 1, 0.36, 1] as const;

export function BudgetFindsHeading() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.6, ease: LUX_EASE }}
    >
      <h2 className="font-display text-3xl text-plum-50 md:text-5xl">Save More, Smell the Same</h2>
      <p className="mt-3 font-serif text-xl italic text-plum-300">
        Budget alternatives verified by the community.
      </p>
    </motion.div>
  );
}
