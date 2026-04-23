"use client"

import Link from "next/link"
import { ArrowRight, Users } from "lucide-react"
import { useRouter } from "next/navigation"
import { motion } from "motion/react"

import type { CommunityDupe } from "@/types/fragrance-detail"
import { toTitleCase } from "@/lib/utils/format"

interface CommunityDupesSectionProps {
  communityDupes: CommunityDupe[]
  fragranceId: string
}

export function CommunityDupesSection({ communityDupes, fragranceId }: CommunityDupesSectionProps) {
  return (
    <div className="relative mt-2 overflow-hidden rounded-2xl bg-gradient-to-br from-plum-900 to-plum-950">
      <div className="pointer-events-none absolute inset-0 bg-gold-400/5" />
      <div className="relative p-8 md:p-12">
        <h2 className="font-display text-4xl text-plum-50">Community Favorites</h2>
        <p className="mt-1 font-serif text-lg italic text-plum-300">
          Verified by real wearers.
        </p>

        {communityDupes.length === 0 ? (
          <>
            <p className="mt-8 mb-6 font-sans text-sm text-plum-400">
              Be the first to verify a dupe for this fragrance.
            </p>
            <SuggestDupeCta fragranceId={fragranceId} />
          </>
        ) : (
          <>
            <motion.div
              className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2"
              initial="hidden"
              animate="visible"
              variants={{
                hidden: {},
                visible: { transition: { staggerChildren: 0.08 } },
              }}
            >
              {communityDupes.map((dupe) => (
                <CommunityDupeCard key={dupe.id} dupe={dupe} />
              ))}
            </motion.div>
            <SuggestDupeCta fragranceId={fragranceId} />
          </>
        )}
      </div>
    </div>
  )
}

interface CommunityDupeCardProps {
  dupe: CommunityDupe
}

function CommunityDupeCard({ dupe }: CommunityDupeCardProps) {
  const router = useRouter()
  const score = dupe.community_score ?? 0
  const isGold = score >= 7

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
      onClick={() => router.push(`/fragrance/${dupe.match.id}`)}
      className="cursor-pointer rounded-xl border border-plum-700/50 bg-plum-800/40 p-5 transition-colors hover:border-plum-600/70"
    >
      <div className="flex items-start justify-between gap-4">
        <p className="font-sans font-semibold text-plum-50">
          {toTitleCase(dupe.match.name)}
        </p>
        <div className="flex flex-col items-end">
          <span
            className={`font-display text-2xl font-bold ${
              isGold ? "text-gold-400" : "text-plum-300"
            }`}
          >
            {dupe.community_score !== null
              ? dupe.community_score.toFixed(1)
              : "—"}
          </span>
          <span className="font-sans text-[11px] text-plum-500">/10</span>
        </div>
      </div>

      <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-plum-900/60 px-2.5 py-1 font-sans text-[11px] text-plum-400">
        <Users className="h-3 w-3" />
        {dupe.vote_count ?? 0} votes
      </span>
    </motion.div>
  )
}

function SuggestDupeCta({ fragranceId }: { fragranceId: string }) {
  return (
    <Link
      href={`/compare?a=${fragranceId}`}
      className="mt-6 flex items-center justify-between rounded-xl border border-dashed border-plum-700 p-6 transition-colors hover:border-plum-500"
    >
      <div>
        <p className="font-sans font-semibold text-plum-200">
          Know a better match?
        </p>
        <p className="mt-0.5 font-sans text-sm text-plum-400">
          Suggest a dupe for this fragrance
        </p>
      </div>
      <ArrowRight className="h-5 w-5 flex-shrink-0 text-plum-400" />
    </Link>
  )
}
