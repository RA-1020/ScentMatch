'use client'

import { useRouter } from 'next/navigation'
import { SearchAutocomplete } from '@/components/features/search-autocomplete'
import type { FragranceSearchResult } from '@/lib/api/schemas'

interface SlotBPickerProps {
  currentA: string
}

export function SlotBPicker({ currentA }: SlotBPickerProps) {
  const router = useRouter()

  function handleSelect(result: FragranceSearchResult) {
    router.push(`/compare?a=${currentA}&b=${result.id}`)
  }

  return (
    <div className="relative rounded-2xl border border-white/8 bg-plum-900/60 p-8">
      {/* gold accent line at top — rounded so it doesn't poke past the card corners */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-0.5 rounded-t-2xl bg-gradient-to-r from-transparent via-gold-400/40 to-transparent"
      />

      <p className="font-sans text-xs font-semibold uppercase tracking-widest text-plum-400">
        Pick a fragrance to compare
      </p>
      <h2 className="mt-2 font-display text-2xl text-plum-50">Search</h2>
      <p className="mt-1 font-sans text-sm text-plum-400">
        Choose any of 70,000+ fragrances to place side-by-side.
      </p>

      <div className="relative mt-6">
        <SearchAutocomplete
          variant="hero"
          excludeId={currentA}
          onSelect={handleSelect}
          placeholder="Search fragrances…"
          autoFocus
          className="max-w-full"
        />
      </div>
    </div>
  )
}
