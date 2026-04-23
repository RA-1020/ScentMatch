'use client'

import { useState } from 'react'
import { toast } from 'sonner'

interface VoteWidgetProps {
  pairId: string | null
  fragAId: string
  fragBId: string
  initialScore: number | null
  voteCount: number
}

export function VoteWidget({ pairId, initialScore, voteCount }: VoteWidgetProps) {
  const [score, setScore] = useState<number>(
    initialScore != null ? Math.round(initialScore) : 50
  )
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit() {
    setSubmitting(true)
    // TODO: wire to /api/dupes/vote
    await new Promise((r) => setTimeout(r, 400))
    setSubmitting(false)
    toast.success('Vote recorded', {
      description: `You rated this pair ${score}% similar.`,
    })
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/8 bg-plum-900/60 p-8">
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-gold-400/40 to-transparent"
      />
      <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="font-sans text-xs font-semibold uppercase tracking-widest text-plum-400">
            Community vote
          </p>
          <h3 className="mt-2 font-display text-2xl text-plum-50">
            How close are these?
          </h3>
          <p className="mt-1 font-sans text-sm text-plum-400">
            {pairId
              ? `${voteCount.toLocaleString()} votes so far`
              : 'Be the first to rate this pair.'}
          </p>
        </div>

        <div className="flex w-full flex-col gap-3 md:w-96">
          <div className="flex items-center justify-between font-sans text-xs text-plum-400">
            <span>Not similar</span>
            <span className="font-serif text-lg font-bold text-gold-400">{score}%</span>
            <span>Identical</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={score}
            onChange={(e) => setScore(Number(e.target.value))}
            className="h-2 w-full cursor-pointer appearance-none rounded-full bg-plum-800 accent-gold-400"
          />
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="inline-flex items-center justify-center rounded-lg border border-gold-400/40 px-4 py-2 font-sans text-sm font-medium text-gold-400 transition-colors hover:bg-gold-400/10 disabled:opacity-50"
          >
            {submitting ? 'Submitting…' : 'Submit vote'}
          </button>
        </div>
      </div>
    </div>
  )
}
