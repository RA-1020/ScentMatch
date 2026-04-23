'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useTransition } from 'react'

const OPTIONS = [
  { value: 'date', label: 'Date Added' },
  { value: 'name', label: 'Name A–Z' },
  { value: 'brand', label: 'Brand' },
  { value: 'rating', label: 'Rating' },
] as const

export type SortKey = (typeof OPTIONS)[number]['value']

interface Props {
  value: SortKey
}

export function ProfileSortControl({ value }: Props) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [, startTransition] = useTransition()

  function onChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const next = e.target.value
    const params = new URLSearchParams(searchParams.toString())
    if (next === 'date') params.delete('sort')
    else params.set('sort', next)
    startTransition(() => {
      router.push(`/profile?${params.toString()}`, { scroll: false })
    })
  }

  return (
    <div className="flex items-center gap-2">
      <label
        htmlFor="profile-sort"
        className="font-sans text-xs text-plum-400"
      >
        Sort by:
      </label>
      <select
        id="profile-sort"
        value={value}
        onChange={onChange}
        className="rounded-md border border-plum-800/60 bg-plum-900/60 px-2.5 py-1 font-sans text-xs text-plum-100 focus:border-gold-400/50 focus:outline-none focus:ring-1 focus:ring-gold-400/30"
      >
        {OPTIONS.map((o) => (
          <option key={o.value} value={o.value} className="bg-plum-950">
            {o.label}
          </option>
        ))}
      </select>
    </div>
  )
}
