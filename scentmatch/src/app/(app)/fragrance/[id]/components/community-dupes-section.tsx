"use client"

import { ArrowRight, Clock, Users } from "lucide-react"
import { useRouter } from "next/navigation"
import { motion } from "motion/react"
import { toast } from "sonner"

import type { CommunityDupe } from "@/types/fragrance-detail"
import { toTitleCase } from "@/lib/utils/format"
import { SuggestDupeModal } from "@/components/features/suggest-dupe-modal"
import { VoteWidget } from "@/components/features/vote-widget"

interface CommunityDupesSectionProps {
  communityDupes: CommunityDupe[]
  pendingDupes?: CommunityDupe[]
  fragranceId: string
  fragranceName: string
  brandName: string
  isAuthenticated: boolean
  userVotes: Map<string, { accuracy: number; comment: string | null }>
}

export function CommunityDupesSection({
  communityDupes,
  pendingDupes = [],
  fragranceId,
  fragranceName,
  brandName,
  isAuthenticated,
  userVotes,
}: CommunityDupesSectionProps) {
  const hasApproved = communityDupes.length > 0
  const hasPending = pendingDupes.length > 0
  return (
    <div className="relative mt-2 overflow-hidden rounded-2xl bg-gradient-to-br from-plum-900 to-plum-950">
      <div className="pointer-events-none absolute inset-0 bg-gold-400/5" />
      <div className="relative p-8 md:p-12">
        <h2 className="font-display text-4xl text-plum-50">Community Favorites</h2>
        <p className="mt-1 font-serif text-lg italic text-plum-300">
          Verified by real wearers.
        </p>

        {!hasApproved && !hasPending && (
          <p className="mt-8 mb-6 font-sans text-sm text-plum-400">
            Be the first to verify a dupe for this fragrance.
          </p>
        )}

        {hasApproved && (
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
              <CommunityDupeCard
                key={dupe.id}
                dupe={dupe}
                fragranceId={fragranceId}
                isAuthenticated={isAuthenticated}
                userVote={userVotes.get(dupe.id) ?? null}
              />
            ))}
          </motion.div>
        )}

        {hasPending && (
          <div className="mt-8">
            <p className="mb-3 font-sans text-xs font-semibold uppercase tracking-widest text-plum-400">
              Your submissions
            </p>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {pendingDupes.map((dupe) => (
                <CommunityDupeCard
                  key={dupe.id}
                  dupe={dupe}
                  fragranceId={fragranceId}
                  isAuthenticated={isAuthenticated}
                  userVote={null}
                  hiddenVoteWidget
                />
              ))}
            </div>
          </div>
        )}

        <SuggestDupeCta
          fragranceId={fragranceId}
          fragranceName={fragranceName}
          brandName={brandName}
          isAuthenticated={isAuthenticated}
        />
      </div>
    </div>
  )
}

interface CommunityDupeCardProps {
  dupe: CommunityDupe
  fragranceId: string
  isAuthenticated: boolean
  userVote: { accuracy: number; comment: string | null } | null
  hiddenVoteWidget?: boolean
}

function CommunityDupeCard({ dupe, fragranceId, isAuthenticated, userVote, hiddenVoteWidget = false }: CommunityDupeCardProps) {
  const router = useRouter()
  const score = dupe.community_score ?? 0
  const isGold = score >= 7
  const isPending = dupe.pending === true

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
      className={`rounded-xl border p-5 transition-colors ${
        isPending
          ? "border-amber-400/30 bg-amber-400/5"
          : "border-plum-700/50 bg-plum-800/40"
      }`}
    >
      <div
        className="cursor-pointer"
        onClick={() => router.push(`/fragrance/${dupe.match.id}`)}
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

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-plum-900/60 px-2.5 py-1 font-sans text-[11px] text-plum-400">
            <Users className="h-3 w-3" />
            {dupe.vote_count ?? 0} votes
          </span>
          {isPending && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/10 px-2.5 py-1 font-sans text-[11px] font-semibold text-amber-300">
              <Clock className="h-3 w-3" />
              Pending review
            </span>
          )}
        </div>
      </div>

      {!hiddenVoteWidget && (
        <VoteWidget
          variant="inline"
          dupePairId={dupe.id}
          fragranceId={fragranceId}
          currentUserVote={userVote}
          currentCommunityScore={dupe.community_score}
          currentVoteCount={dupe.vote_count ?? 0}
          isAuthenticated={isAuthenticated}
        />
      )}
    </motion.div>
  )
}

const ctaClass =
  "mt-6 flex w-full items-center justify-between rounded-xl border border-dashed border-plum-700 p-6 text-left transition-colors hover:border-plum-500"

function SuggestDupeCta({
  fragranceId,
  fragranceName,
  brandName,
  isAuthenticated,
}: {
  fragranceId: string
  fragranceName: string
  brandName: string
  isAuthenticated: boolean
}) {
  const ctaContent = (
    <>
      <div>
        <p className="font-sans font-semibold text-plum-200">Know a better match?</p>
        <p className="mt-0.5 font-sans text-sm text-plum-400">
          Suggest a dupe for this fragrance
        </p>
      </div>
      <ArrowRight className="h-5 w-5 flex-shrink-0 text-plum-400" />
    </>
  )

  if (!isAuthenticated) {
    return (
      <button
        type="button"
        className={ctaClass}
        onClick={() => {
          toast('Sign in to suggest dupes', {
            action: {
              label: 'Sign in',
              onClick: () => {
                window.location.href = `/login?next=/fragrance/${fragranceId}`
              },
            },
          })
        }}
      >
        {ctaContent}
      </button>
    )
  }

  return (
    <SuggestDupeModal
      fragranceId={fragranceId}
      fragranceName={fragranceName}
      brandName={brandName}
      trigger={
        <button type="button" className={ctaClass}>
          {ctaContent}
        </button>
      }
    />
  )
}
