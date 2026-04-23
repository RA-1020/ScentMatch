'use client'

import {
  FilterControls,
  type FilterControlsProps,
  useFilterNav,
} from './filter-controls'
import { countActiveFilters } from '@/lib/utils/search-params'

export type FilterSidebarProps = FilterControlsProps

export function FilterSidebar({ initial, accords, brands, perfumers, notes }: FilterSidebarProps) {
  const { clearAll } = useFilterNav()
  const activeCount = countActiveFilters(initial)

  return (
    <div className="flex flex-col gap-8">
      <header className="flex items-center justify-between">
        <h2 className="font-display text-lg text-plum-50">Filters</h2>
        {activeCount > 0 && (
          <button
            type="button"
            onClick={clearAll}
            className="font-sans text-xs text-gold-400 hover:text-gold-400/80"
          >
            Clear all · {activeCount}
          </button>
        )}
      </header>
      <FilterControls initial={initial} accords={accords} brands={brands} perfumers={perfumers} notes={notes} />
    </div>
  )
}
