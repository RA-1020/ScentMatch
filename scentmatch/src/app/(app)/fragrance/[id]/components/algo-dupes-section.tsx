"use client"

import { useRouter } from "next/navigation"
import { motion } from "motion/react"

import type { AlgoDupe } from "@/types/fragrance-detail"
import { toTitleCase } from "@/lib/utils/format"
import { SimilarityBar } from "@/components/features/similarity-bar"

interface AlgoDupesSectionProps {
  algoDupes: AlgoDupe[]
  fragranceName: string
}

export function AlgoDupesSection({ algoDupes, fragranceName: _fragranceName }: AlgoDupesSectionProps) {
  return (
    <div>
      <h2 className="font-display text-4xl text-plum-50">Alternatives</h2>
      <p className="mt-1 font-serif text-lg italic text-plum-300">
        Algorithmically matched by shared notes and accords.
      </p>

      {algoDupes.length === 0 ? (
        <p className="mt-6 font-sans text-sm text-plum-400">
          No algorithmic matches found.
        </p>
      ) : (
        <motion.div
          className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2"
          initial="hidden"
          animate="visible"
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: 0.08 } },
          }}
        >
          {algoDupes.map((dupe) => (
            <AlgoDupeCard key={dupe.candidate_id} dupe={dupe} />
          ))}
        </motion.div>
      )}
    </div>
  )
}

interface AlgoDupeCardProps {
  dupe: AlgoDupe
}

function AlgoDupeCard({ dupe }: AlgoDupeCardProps) {
  const router = useRouter()

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 12 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { type: "spring", stiffness: 200, damping: 30 },
        },
      }}
      onClick={() => router.push(`/fragrance/${dupe.candidate_id}`)}
      className="cursor-pointer rounded-xl border border-plum-800 bg-plum-900/50 p-5 transition-colors hover:border-plum-700"
    >
      <p className="font-sans text-base font-semibold text-plum-50">
        {toTitleCase(dupe.candidate_name)}
      </p>
      <p className="mt-0.5 font-sans text-sm text-plum-400">{dupe.brand_name}</p>

      <div className="mt-3">
        <SimilarityBar percentage={Math.round(dupe.final_score)} />
      </div>

      {dupe.shared_notes != null && dupe.shared_notes > 0 && (
        <p className="mt-2 font-sans text-[11px] text-plum-500">
          {dupe.shared_notes} shared note{dupe.shared_notes !== 1 ? 's' : ''}
        </p>
      )}
    </motion.div>
  )
}
