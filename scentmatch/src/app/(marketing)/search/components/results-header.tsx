'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  SORT_KEYS,
  SORT_LABELS,
  buildSearchQuery,
  type SortKey,
} from '@/lib/utils/search-params'
import {
  MobileFilterDrawer,
  type MobileFilterDrawerProps,
} from './mobile-filter-drawer'

export type ResultsHeaderProps = {
  count: number | null
  sort: SortKey
  filterProps: Omit<MobileFilterDrawerProps, 'count'>
}

function formatCount(n: number | null): string {
  if (n == null) return 'Fragrances'
  const approx = n >= 10_000 ? `~${Math.round(n / 1000).toLocaleString()}K` : n.toLocaleString()
  return `${approx} fragrance${n === 1 ? '' : 's'}`
}

export function ResultsHeader({ count, sort, filterProps }: ResultsHeaderProps) {
  const router = useRouter()
  const sp = useSearchParams()

  function setSort(next: string) {
    const qs = buildSearchQuery(sp.toString(), { sort: next as SortKey })
    router.push(`/search${qs}`, { scroll: false })
  }

  return (
    <div className="flex items-center justify-between gap-4">
      <p className="font-sans text-sm text-plum-300">{formatCount(count)}</p>
      <div className="flex items-center gap-2">
        <MobileFilterDrawer {...filterProps} count={count} />
        <span className="hidden font-sans text-xs text-plum-400 sm:inline">
          Sort
        </span>
        <Select value={sort} onValueChange={setSort}>
          <SelectTrigger className="h-9 min-w-[140px] border-white/8 bg-plum-800 font-sans text-sm text-plum-50">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SORT_KEYS.map((k) => (
              <SelectItem key={k} value={k}>
                {SORT_LABELS[k]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
