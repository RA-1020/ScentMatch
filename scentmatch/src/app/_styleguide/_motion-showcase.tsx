"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";

const spring = { type: "spring" as const, stiffness: 200, damping: 30, mass: 1 };
const luxury = [0.22, 1, 0.36, 1] as const;

export function MotionShowcase() {
  const [showFade, setShowFade] = useState(false);
  const [clicked, setClicked] = useState(false);

  return (
    <div className="space-y-12">
      {/* Fade + slide entrance */}
      <div className="space-y-4">
        <h3 className="font-sans text-sm font-medium uppercase tracking-widest text-plum-400">
          Fade + Slide Entrance
        </h3>
        <div className="flex items-start gap-6">
          <button
            onClick={() => setShowFade((p) => !p)}
            className="rounded-xl border border-white/8 bg-plum-800 px-4 py-2 font-sans text-sm text-plum-50 transition-colors hover:bg-plum-700"
          >
            {showFade ? "Hide" : "Show"}
          </button>
          <AnimatePresence>
            {showFade && (
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.4, ease: luxury }}
                className="rounded-2xl border border-white/8 bg-plum-900 p-6"
              >
                <p className="font-sans text-sm text-plum-200">
                  Fade + slide entrance — 400ms, ease-luxury
                </p>
                <p className="mt-1 font-sans text-xs text-plum-400">
                  cubic-bezier(0.22, 1, 0.36, 1)
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Hover lift */}
      <div className="space-y-4">
        <h3 className="font-sans text-sm font-medium uppercase tracking-widest text-plum-400">
          Hover Lift + Glow (Spring)
        </h3>
        <motion.div
          className="relative w-64 rounded-2xl border border-white/8 bg-plum-900 p-6 cursor-pointer"
          whileHover={{ y: -4 }}
          transition={spring}
        >
          <motion.div
            className="pointer-events-none absolute inset-0 rounded-2xl"
            initial={{ opacity: 0 }}
            whileHover={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
            style={{
              boxShadow:
                "0 8px 32px oklch(0.81 0.18 90 / 0.12), 0 0 0 1px oklch(0.81 0.18 90 / 0.08)",
            }}
          />
          <p className="relative font-sans text-sm font-semibold text-plum-50">
            Hover me
          </p>
          <p className="relative mt-1 font-sans text-xs text-plum-400">
            stiffness 200 · damping 30 · mass 1
          </p>
        </motion.div>
      </div>

      {/* Spring click */}
      <div className="space-y-4">
        <h3 className="font-sans text-sm font-medium uppercase tracking-widest text-plum-400">
          Spring Scale on Click
        </h3>
        <motion.button
          className="rounded-xl bg-gold-400 px-6 py-3 font-sans text-sm font-semibold text-plum-950"
          whileTap={{ scale: 0.94 }}
          whileHover={{ scale: 1.02 }}
          transition={spring}
          onClick={() => {
            setClicked(true);
            setTimeout(() => setClicked(false), 600);
          }}
        >
          {clicked ? "Clicked!" : "Click me"}
        </motion.button>
        <p className="font-sans text-xs text-plum-400">
          whileTap scale 0.94 · whileHover scale 1.02 · spring physics
        </p>
      </div>

      {/* Stagger children */}
      <div className="space-y-4">
        <h3 className="font-sans text-sm font-medium uppercase tracking-widest text-plum-400">
          Stagger Children (0.08s delay)
        </h3>
        <motion.ul
          className="flex flex-wrap gap-2"
          initial="hidden"
          animate="visible"
          variants={{
            visible: { transition: { staggerChildren: 0.08 } },
            hidden: {},
          }}
        >
          {["Bergamot", "Sandalwood", "Oud", "Vetiver", "Musk", "Vanilla"].map(
            (note) => (
              <motion.li
                key={note}
                variants={{
                  hidden: { opacity: 0, y: 8 },
                  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: luxury } },
                }}
                className="rounded-full bg-plum-800 px-3.5 py-1.5 font-sans text-xs font-medium text-plum-200"
              >
                {note}
              </motion.li>
            )
          )}
        </motion.ul>
      </div>
    </div>
  );
}
