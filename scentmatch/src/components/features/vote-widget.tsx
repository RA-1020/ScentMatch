'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'
import { submitVote } from '@/app/actions/votes'

interface VoteWidgetProps {
  dupePairId: string | null
  fragranceId?: string
  currentUserVote?: { accuracy: number; comment: string | null } | null
  currentCommunityScore?: number | null
  currentVoteCount?: number
  isAuthenticated: boolean
  variant?: 'inline' | 'card'
}

export function VoteWidget({
  dupePairId,
  fragranceId,
  currentUserVote,
  currentCommunityScore,
  currentVoteCount = 0,
  isAuthenticated,
  variant = 'inline',
}: VoteWidgetProps) {
  const pathname = usePathname()
  const [isPending, startTransition] = useTransition()

  const [mode, setMode] = useState<'collapsed' | 'editing'>(
    currentUserVote ? 'collapsed' : 'editing'
  )
  const [accuracy, setAccuracy] = useState(currentUserVote?.accuracy ?? 7)
  const [comment, setComment] = useState(currentUserVote?.comment ?? '')
  const [commentOpen, setCommentOpen] = useState(false)

  // Optimistic display state
  const [displayScore, setDisplayScore] = useState(currentCommunityScore ?? null)
  const [displayCount, setDisplayCount] = useState(currentVoteCount)
  // Track the last submitted accuracy for the collapsed "Your rating" display
  const [submittedAccuracy, setSubmittedAccuracy] = useState(currentUserVote?.accuracy ?? null)

  if (!isAuthenticated) {
    return (
      <p className="font-sans text-[11px] text-plum-500">
        <Link
          href={`/login?next=${pathname}`}
          className="underline underline-offset-2 transition-colors hover:text-plum-300"
        >
          Sign in to vote
        </Link>
      </p>
    )
  }

  if (!dupePairId) {
    return (
      <p className="font-sans text-[11px] text-plum-600 italic">
        Vote once this pair is approved
      </p>
    )
  }

  function handleSubmit() {
    startTransition(async () => {
      try {
        await submitVote(dupePairId!, accuracy, comment || undefined, fragranceId)

        // Optimistic score update
        const isNewVote = submittedAccuracy === null
        const newCount = isNewVote ? displayCount + 1 : displayCount
        const oldScore = displayScore ?? accuracy
        const newScore = isNewVote
          ? (oldScore * displayCount + accuracy) / newCount
          : (oldScore * displayCount - (submittedAccuracy ?? accuracy) + accuracy) / newCount
        setDisplayScore(Math.round(newScore * 10) / 10)
        setDisplayCount(newCount)
        setSubmittedAccuracy(accuracy)

        toast.success('Vote recorded', {
          description: `You rated this pair ${accuracy}/10.`,
        })
        setMode('collapsed')
        setCommentOpen(false)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Could not submit vote. Try again.')
      }
    })
  }

  const fillPct = ((accuracy - 1) / 9) * 100

  if (variant === 'card') {
    return (
      <div className="relative overflow-hidden rounded-2xl border border-white/8 bg-plum-900/60 p-8">
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-gold-400/40 to-transparent"
        />
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="font-sans text-xs font-semibold uppercase tracking-widest text-plum-400">
              Community vote
            </p>
            <h3 className="mt-2 font-display text-2xl text-plum-50">
              How close are these?
            </h3>
            <p className="mt-1 font-sans text-sm text-plum-400">
              {displayCount > 0
                ? `${displayCount.toLocaleString()} vote${displayCount !== 1 ? 's' : ''} · community score ${displayScore?.toFixed(1) ?? '—'}/10`
                : 'Be the first to rate this pair.'}
            </p>
          </div>

          <div className="w-full md:w-96">
            {mode === 'collapsed' && submittedAccuracy !== null ? (
              <div className="flex flex-col gap-3">
                <p className="font-sans text-sm text-plum-300">
                  Your rating:{' '}
                  <span className="font-semibold text-gold-400">★ {submittedAccuracy}/10</span>
                </p>
                <button
                  type="button"
                  onClick={() => setMode('editing')}
                  className="w-fit font-sans text-xs text-plum-400 underline underline-offset-2 transition-colors hover:text-plum-200"
                >
                  Change vote
                </button>
              </div>
            ) : (
              <SliderBody
                accuracy={accuracy}
                fillPct={fillPct}
                comment={comment}
                commentOpen={commentOpen}
                isPending={isPending}
                onAccuracyChange={setAccuracy}
                onCommentChange={setComment}
                onCommentToggle={() => setCommentOpen((v) => !v)}
                onSubmit={handleSubmit}
              />
            )}
          </div>
        </div>
      </div>
    )
  }

  // inline variant
  return (
    <div className="mt-3 border-t border-white/6 pt-3">
      {mode === 'collapsed' && submittedAccuracy !== null ? (
        <div className="flex items-center justify-between">
          <p className="font-sans text-[11px] text-plum-400">
            Your rating: <span className="font-semibold text-gold-400">★ {submittedAccuracy}/10</span>
          </p>
          <button
            type="button"
            onClick={() => setMode('editing')}
            className="font-sans text-[11px] text-plum-500 underline underline-offset-2 transition-colors hover:text-plum-300"
          >
            Change
          </button>
        </div>
      ) : (
        <SliderBody
          accuracy={accuracy}
          fillPct={fillPct}
          comment={comment}
          commentOpen={commentOpen}
          isPending={isPending}
          onAccuracyChange={setAccuracy}
          onCommentChange={setComment}
          onCommentToggle={() => setCommentOpen((v) => !v)}
          onSubmit={handleSubmit}
          compact
        />
      )}
    </div>
  )
}

interface SliderBodyProps {
  accuracy: number
  fillPct: number
  comment: string
  commentOpen: boolean
  isPending: boolean
  onAccuracyChange: (v: number) => void
  onCommentChange: (v: string) => void
  onCommentToggle: () => void
  onSubmit: () => void
  compact?: boolean
}

function SliderBody({
  accuracy,
  fillPct,
  comment,
  commentOpen,
  isPending,
  onAccuracyChange,
  onCommentChange,
  onCommentToggle,
  onSubmit,
  compact = false,
}: SliderBodyProps) {
  return (
    <div className={`flex flex-col ${compact ? 'gap-2' : 'gap-3'}`}>
      {/* Labels */}
      <div className="flex items-center justify-between font-sans text-xs text-plum-400">
        <span>Not close</span>
        <span
          className="font-display text-xl font-bold text-gold-400"
          style={{ fontSize: compact ? 16 : 20 }}
        >
          {accuracy}/10
        </span>
        <span>Identical</span>
      </div>

      {/* Custom slider */}
      <div className="relative flex h-11 items-center">
        {/* Track background */}
        <div className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 overflow-hidden rounded-full bg-plum-800">
          {/* Gold fill */}
          <div
            className="h-full rounded-full bg-gold-400 transition-none"
            style={{ width: `${fillPct}%` }}
          />
        </div>
        {/* Thumb indicator (visual only) */}
        <div
          className="pointer-events-none absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-gold-400 bg-plum-950 shadow-md"
          style={{ left: `${fillPct}%` }}
        />
        {/* Native input overlaid — full height for 44px tap target */}
        <input
          type="range"
          min={1}
          max={10}
          step={1}
          value={accuracy}
          disabled={isPending}
          onChange={(e) => onAccuracyChange(Number(e.target.value))}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
          aria-label="Vote accuracy"
        />
      </div>

      {/* Comment toggle */}
      <button
        type="button"
        onClick={onCommentToggle}
        className="w-fit font-sans text-[11px] text-plum-500 underline underline-offset-2 transition-colors hover:text-plum-300"
      >
        {commentOpen ? 'Hide comment' : 'Add a comment'}
      </button>

      {commentOpen && (
        <textarea
          rows={3}
          maxLength={500}
          value={comment}
          onChange={(e) => onCommentChange(e.target.value)}
          placeholder="What makes this a good match?"
          className="w-full resize-none rounded-lg bg-plum-800 px-3 py-2 font-sans text-sm text-plum-50 placeholder:text-plum-500 focus:outline-none focus:ring-1 focus:ring-gold-400/50"
        />
      )}

      <button
        type="button"
        onClick={onSubmit}
        disabled={isPending}
        className={`inline-flex items-center justify-center gap-2 rounded-lg border border-gold-400/40 font-sans font-medium text-gold-400 transition-colors hover:bg-gold-400/10 disabled:opacity-50 ${
          compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm'
        }`}
      >
        {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
        {isPending ? 'Submitting…' : 'Submit vote'}
      </button>
    </div>
  )
}
