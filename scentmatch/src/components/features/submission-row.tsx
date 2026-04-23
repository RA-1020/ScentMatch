import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { formatDisplayName } from '@/lib/utils'
import type { SubmissionItem } from '@/app/(app)/profile/page'

const STATUS_STYLES: Record<SubmissionItem['status'], string> = {
  approved: 'border-emerald-500/30 bg-emerald-500/20 text-emerald-400',
  pending: 'border-amber-500/30 bg-amber-500/20 text-amber-400',
  rejected: 'border-red-500/30 bg-red-500/20 text-red-400',
}

export function SubmissionRow({ item }: { item: SubmissionItem }) {
  const { original, dupe, status, community_score, vote_count } = item
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-plum-800/20 bg-plum-900/40 p-5 transition-colors hover:border-plum-700/50 hover:bg-plum-900/60">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className="min-w-0">
          <p className="truncate font-sans text-base font-semibold text-plum-50">
            {formatDisplayName(original.name)}
          </p>
          {original.brand_name && (
            <p className="truncate font-sans text-[13px] text-plum-400">
              {formatDisplayName(original.brand_name)}
            </p>
          )}
        </div>
        <ArrowRight className="h-4 w-4 flex-shrink-0 text-gold-400" />
        <div className="min-w-0">
          <p className="truncate font-sans text-base font-semibold text-plum-50">
            {formatDisplayName(dupe.name)}
          </p>
          {dupe.brand_name && (
            <p className="truncate font-sans text-[13px] text-plum-400">
              {formatDisplayName(dupe.brand_name)}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-shrink-0 items-center gap-4">
        {community_score != null && (
          <div className="text-right">
            <p className="font-display text-[20px] font-bold leading-none text-gold-400">
              {community_score.toFixed(1)}
            </p>
            <p className="mt-0.5 font-sans text-[12px] text-plum-400">
              {vote_count} {vote_count === 1 ? 'vote' : 'votes'}
            </p>
          </div>
        )}
        <span
          className={`inline-flex rounded-full border px-2.5 py-0.5 font-sans text-xs font-semibold uppercase tracking-wider ${STATUS_STYLES[status]}`}
        >
          {status}
        </span>
        <Link
          href={`/compare?a=${original.id}&b=${dupe.id}`}
          className="font-sans text-sm text-plum-400 transition-colors hover:text-plum-50"
        >
          View Compare →
        </Link>
      </div>
    </div>
  )
}
