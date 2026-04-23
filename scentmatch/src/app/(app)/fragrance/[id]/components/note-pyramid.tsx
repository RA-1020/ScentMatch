"use client"

import { useRef, useState } from "react"
import { AnimatePresence, motion, useInView, type Variants } from "motion/react"

import type { FragranceDetail } from "@/types/fragrance-detail"

type Note = FragranceDetail["notes"][number]

interface NotePyramidProps {
  notes: Note[]
}

type Tier = "top" | "middle" | "base"

const TIER_STYLES: Record<
  Tier,
  { pill: string; maxWidth: string; label: string; delayChildren: number }
> = {
  top: {
    pill:
      "h-9 px-4 text-[13px] font-sans rounded-full border bg-[color-mix(in_oklch,var(--color-plum-200)_12%,transparent)] text-[color:var(--color-plum-200)] border-[color-mix(in_oklch,var(--color-plum-200)_20%,transparent)]",
    maxWidth: "100%",
    label: "TOP NOTES",
    delayChildren: 0,
  },
  middle: {
    pill:
      "h-11 px-5 text-[15px] font-sans font-medium rounded-full border bg-[color-mix(in_oklch,var(--color-plum-400)_18%,transparent)] text-[color:var(--color-plum-100)] border-[color-mix(in_oklch,var(--color-plum-400)_25%,transparent)]",
    maxWidth: "75%",
    label: "HEART NOTES",
    delayChildren: 0.2,
  },
  base: {
    pill:
      "h-[52px] px-6 text-[17px] font-sans font-semibold rounded-full border bg-[color-mix(in_oklch,var(--color-plum-600)_25%,transparent)] text-[color:var(--color-plum-50)] border-[color-mix(in_oklch,var(--color-plum-600)_35%,transparent)]",
    maxWidth: "55%",
    label: "BASE NOTES",
    delayChildren: 0.4,
  },
}

const pillVariants: Variants = {
  hidden: { opacity: 0, scale: 0.82, y: 8 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { type: "spring", stiffness: 200, damping: 30 },
  },
}

export function NotePyramid({ notes }: NotePyramidProps) {
  const ref = useRef<HTMLDivElement>(null)
  const isInView = useInView(ref, { once: true, margin: "-100px" })

  if (notes.length === 0) return null

  const grouped: Record<Tier, Note[]> = {
    top: notes.filter((n) => n.layer === "top"),
    middle: notes.filter((n) => n.layer === "middle"),
    base: notes.filter((n) => n.layer === "base"),
  }
  const unclassified = notes.filter((n) => n.layer === null)
  const hasAnyLayered =
    grouped.top.length > 0 || grouped.middle.length > 0 || grouped.base.length > 0
  if (!hasAnyLayered && unclassified.length > 0) {
    grouped.middle = unclassified
  }

  return (
    <div ref={ref} className="relative w-full py-10 md:py-16">
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-plum-800/12 via-plum-900/12 to-plum-950/12"
        aria-hidden
      />

      <div className="relative z-10">
        <h2 className="mb-12 text-center font-sans text-xs font-semibold uppercase tracking-[0.2em] text-plum-400">
          Notes
        </h2>

        <div className="flex flex-col items-center gap-4 md:gap-6 lg:gap-8">
          {(["top", "middle", "base"] as Tier[]).map((tier) => {
            const tierNotes = grouped[tier]
            if (tierNotes.length === 0) return null
            const { pill, maxWidth, label, delayChildren } = TIER_STYLES[tier]
            return (
              <div
                key={tier}
                className="flex w-full flex-col items-center gap-2"
                style={{ maxWidth }}
              >
                <span className="select-none font-sans text-[10px] font-medium uppercase tracking-[0.2em] text-plum-500">
                  {label}
                </span>

                <motion.div
                  className="flex flex-wrap justify-center gap-2 md:gap-3"
                  variants={{
                    hidden: {},
                    visible: {
                      transition: { staggerChildren: 0.06, delayChildren },
                    },
                  }}
                  initial="hidden"
                  animate={isInView ? "visible" : "hidden"}
                >
                  {tierNotes.map((note) => (
                    <NotePill key={note.id} note={note} pillClass={pill} />
                  ))}
                </motion.div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

interface NotePillProps {
  note: Note
  pillClass: string
}

function NotePill({ note, pillClass }: NotePillProps) {
  const [hovered, setHovered] = useState(false)
  const showTooltip = hovered && note.canonical_name && note.canonical_name !== note.name

  return (
    <motion.div
      variants={pillVariants}
      whileHover={{ scale: 1.06 }}
      transition={{ type: "spring", stiffness: 320, damping: 22 }}
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      className="relative"
    >
      <div
        className={`inline-flex items-center justify-center whitespace-nowrap ${pillClass}`}
      >
        {note.name}
      </div>
      <AnimatePresence>
        {showTooltip && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.15 }}
            className="pointer-events-none absolute -top-8 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full bg-plum-800 px-3 py-1 font-sans text-[11px] text-plum-200"
          >
            {note.canonical_name}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
