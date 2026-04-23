'use client'

import { useState } from 'react'

import { cn } from '@/lib/utils'

type Item = {
  id: string
  name: string
  color_hex?: string | null
  strength?: number | null
}

interface ClassificationsProps {
  accords: Item[]
  seasons: Item[]
  occasions: Item[]
  sharedAccordNames: string[]
  sharedSeasonNames: string[]
  sharedOccasionNames: string[]
}

const SEASON_COLORS: Record<string, string> = {
  spring: '#a8e887',
  summer: '#e8d44b',
  fall: '#e8a04b',
  autumn: '#e8a04b',
  winter: '#a0c4e8',
}

const OCCASION_FALLBACK = '#b89a6a'

type TabKey = 'type' | 'season' | 'occasion'

export function Classifications({
  accords,
  seasons,
  occasions,
  sharedAccordNames,
  sharedSeasonNames,
  sharedOccasionNames,
}: ClassificationsProps) {
  const [tab, setTab] = useState<TabKey>('type')

  const tabs: { key: TabKey; label: string }[] = [
    { key: 'type', label: 'Type' },
    { key: 'season', label: 'Season' },
    { key: 'occasion', label: 'Occasion' },
  ]

  const items = tab === 'type' ? accords : tab === 'season' ? seasons : occasions
  const sharedSet =
    tab === 'type'
      ? new Set(sharedAccordNames)
      : tab === 'season'
        ? new Set(sharedSeasonNames)
        : new Set(sharedOccasionNames)

  return (
    <section>
      <p className="mb-3 font-sans text-xs font-semibold uppercase tracking-widest text-plum-400">
        Classifications
      </p>
      <div className="mb-4 flex gap-1.5">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={cn(
              'rounded-full border px-3 py-1 font-sans text-[11px] font-medium uppercase tracking-widest transition-colors',
              tab === t.key
                ? 'border-gold-400/50 bg-gold-400/10 text-gold-300'
                : 'border-plum-700/50 bg-plum-800/30 text-plum-400 hover:text-plum-200'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2">
        {items.length === 0 && (
          <p className="font-sans text-xs text-plum-500">No {tab} data recorded.</p>
        )}
        {items.map((item) => {
          const isShared = sharedSet.has(item.name.toLowerCase())
          const pct =
            tab === 'type' ? ((item.strength ?? 1) / 5) * 100 : 100
          const fill =
            tab === 'type'
              ? item.color_hex ?? 'var(--color-plum-500)'
              : tab === 'season'
                ? SEASON_COLORS[item.name.toLowerCase()] ?? 'var(--color-plum-500)'
                : OCCASION_FALLBACK

          return (
            <div key={item.id} className="flex items-center gap-3">
              <div className="w-20 flex-shrink-0 text-right">
                <span
                  className={cn(
                    'font-sans text-xs',
                    isShared ? 'text-gold-300' : 'text-plum-200'
                  )}
                >
                  {item.name}
                </span>
              </div>
              <div
                className={cn(
                  'h-5 flex-1 overflow-hidden rounded-full bg-plum-900',
                  isShared && 'ring-1 ring-gold-400/55'
                )}
              >
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: fill,
                    opacity: 0.85,
                  }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
