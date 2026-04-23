'use client'

import { useState } from 'react'
import { SlidersHorizontal } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { countActiveFilters } from '@/lib/utils/search-params'
import {
  FilterControls,
  type FilterControlsProps,
  useFilterNav,
} from './filter-controls'

export type MobileFilterDrawerProps = FilterControlsProps & {
  count: number | null
}

function formatResultsLabel(count: number | null): string {
  if (count == null) return 'Show results'
  const label = count >= 10_000 ? `~${Math.round(count / 1000).toLocaleString()}K` : count.toLocaleString()
  return `Show ${label} result${count === 1 ? '' : 's'}`
}

export function MobileFilterDrawer({
  initial,
  accords,
  brands,
  perfumers,
  notes,
  count,
}: MobileFilterDrawerProps) {
  const [open, setOpen] = useState(false)
  const activeCount = countActiveFilters(initial)
  const { clearAll } = useFilterNav()

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          className="h-9 border-white/8 bg-plum-900 font-sans text-sm text-plum-50 lg:hidden"
        >
          <SlidersHorizontal className="h-4 w-4" />
          Filters
          {activeCount > 0 && (
            <span className="ml-1 rounded-full border border-gold-400/40 bg-gold-400/10 px-2 py-0.5 font-sans text-[10px] font-medium text-gold-400">
              {activeCount}
            </span>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent
        side="left"
        className="w-full bg-plum-950 sm:max-w-md"
      >
        <SheetHeader className="border-b border-white/8 px-6 py-4">
          <SheetTitle className="font-display text-lg text-plum-50">
            Filters
          </SheetTitle>
          <SheetDescription className="sr-only">
            Narrow down fragrances by search, gender, concentration, accord, and brand.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          <FilterControls initial={initial} accords={accords} brands={brands} perfumers={perfumers} notes={notes} />
        </div>

        <div className="sticky bottom-0 flex items-center gap-3 border-t border-white/8 bg-plum-950/95 px-6 py-4 backdrop-blur-sm">
          <Button
            type="button"
            variant="ghost"
            onClick={clearAll}
            disabled={activeCount === 0}
            className="font-sans text-sm text-plum-300 hover:text-plum-50 disabled:opacity-40"
          >
            Clear all
          </Button>
          <Button
            type="button"
            onClick={() => setOpen(false)}
            className="ml-auto h-10 flex-1 bg-gold-400 font-sans text-sm font-medium text-plum-950 hover:bg-gold-400/90"
          >
            {formatResultsLabel(count)}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
