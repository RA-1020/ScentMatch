"use client";

import { motion } from "motion/react";

const LUX_EASE = [0.22, 1, 0.36, 1] as const;

export function SectionDivider() {
  return (
    <div aria-hidden className="py-8">
      <motion.div
        initial={{ width: 0 }}
        whileInView={{ width: "min(800px, 80vw)" }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 1.0, ease: LUX_EASE }}
        className="mx-auto h-px bg-gradient-to-r from-plum-400 to-gold-400"
      />
    </div>
  );
}
