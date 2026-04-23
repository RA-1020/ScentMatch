import Image from 'next/image'
import Link from 'next/link'

import { cn, formatDisplayName, formatPrice } from '@/lib/utils'
import type { FragranceDetail, FragrancePriceListing } from '@/types/fragrance-detail'

import { Classifications } from './classifications'
import { NotePills } from './note-pills'

interface FragColProps {
  fragrance: FragranceDetail
  prices: FragrancePriceListing[]
  perfumers: { id: string; name: string }[]
  seasons: { id: string; name: string }[]
  occasions: { id: string; name: string }[]
  sharedNoteNames: string[]
  sharedAccordNames: string[]
  sharedSeasonNames: string[]
  sharedOccasionNames: string[]
}

const LAYER_LABEL: Record<'top' | 'middle' | 'base', string> = {
  top: 'Top',
  middle: 'Heart',
  base: 'Base',
}

const GENDER_LABEL: Record<FragranceDetail['gender'], string> = {
  male: 'Men',
  female: 'Women',
  unisex: 'Unisex',
}

export function FragCol({
  fragrance,
  prices,
  perfumers,
  seasons,
  occasions,
  sharedNoteNames,
  sharedAccordNames,
  sharedSeasonNames,
  sharedOccasionNames,
}: FragColProps) {
  const cheapest = prices.length > 0 ? [...prices].sort((a, b) => a.price - b.price)[0] : null

  const notesByLayer: Record<'top' | 'middle' | 'base', typeof fragrance.notes> = {
    top: fragrance.notes.filter((n) => n.layer === 'top'),
    middle: fragrance.notes.filter((n) => n.layer === 'middle'),
    base: fragrance.notes.filter((n) => n.layer === 'base'),
  }
  const unclassifiedNotes = fragrance.notes.filter((n) => n.layer === null)
  const hasLayered =
    notesByLayer.top.length + notesByLayer.middle.length + notesByLayer.base.length > 0
  if (!hasLayered && unclassifiedNotes.length > 0) {
    notesByLayer.middle = unclassifiedNotes
  }

  const topAccords = [...fragrance.accords]
    .sort((a, b) => (b.strength ?? 0) - (a.strength ?? 0))
    .slice(0, 6)

  const perfumerLine =
    perfumers.length > 0 ? `by ${perfumers.map((p) => p.name).join(', ')}` : null

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/8 bg-plum-900/60 p-8">
      {/* Gold top gradient line */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-gold-400/40 to-transparent"
      />

      {/* Header row */}
      <div className="flex items-start gap-4">
        {/* Bottle */}
        <div
          className={cn(
            'relative flex h-20 w-14 flex-shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-plum-400/25',
            !fragrance.image_url && 'bg-gradient-to-b from-plum-600/25 to-plum-800/50'
          )}
        >
          {fragrance.image_url ? (
            <Image
              src={fragrance.image_url}
              alt={fragrance.name}
              fill
              sizes="56px"
              className="object-cover"
            />
          ) : (
            <svg
              width="28"
              height="52"
              viewBox="0 0 28 52"
              fill="none"
              className="opacity-35"
              aria-hidden
            >
              <rect x="10" y="2" width="8" height="6" rx="1" fill="currentColor" className="text-plum-200" />
              <rect
                x="4"
                y="10"
                width="20"
                height="40"
                rx="3"
                stroke="currentColor"
                strokeWidth="1.5"
                className="text-plum-200"
              />
            </svg>
          )}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-gradient-to-br from-gold-400/10 via-transparent to-transparent"
          />
        </div>

        {/* Text */}
        <div className="min-w-0 flex-1">
          <Link
            href={`/fragrance/${fragrance.id}`}
            className="group inline-block"
          >
            <h2 className="font-display text-[26px] font-bold leading-tight text-plum-50 transition-colors group-hover:text-gold-300">
              {formatDisplayName(fragrance.name)}
            </h2>
          </Link>
          <p className="mt-1 font-sans text-[15px] font-medium text-plum-300">
            {formatDisplayName(fragrance.brand.name)}
          </p>
          {perfumerLine && (
            <p className="mt-2 font-serif text-xs italic text-plum-400">{perfumerLine}</p>
          )}
          <div className="mt-3.5 flex flex-wrap gap-2">
            {fragrance.concentration && (
              <span className="inline-flex rounded-full border border-plum-400/40 bg-plum-600/35 px-3 py-1 font-sans text-xs font-semibold uppercase tracking-wide text-plum-200">
                {fragrance.concentration}
              </span>
            )}
            {fragrance.year_released && (
              <span className="inline-flex rounded-full border border-white/10 bg-transparent px-3 py-1 font-sans text-xs font-semibold uppercase tracking-wide text-plum-300">
                {fragrance.year_released}
              </span>
            )}
            <span className="inline-flex rounded-full border border-white/10 bg-transparent px-3 py-1 font-sans text-xs font-semibold uppercase tracking-wide text-plum-400">
              {GENDER_LABEL[fragrance.gender]}
            </span>
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div className="mt-5 grid grid-cols-3 gap-2">
        <StatCard label="Longevity" value="—" />
        <StatCard label="Sillage" value="—" />
        <StatCard
          label="Rating"
          value={fragrance.avg_rating != null ? fragrance.avg_rating.toFixed(2) : '—'}
          sub={
            fragrance.rating_count != null
              ? `${fragrance.rating_count.toLocaleString()} votes`
              : undefined
          }
          serif
        />
      </div>

      {/* Separator */}
      <div className="my-5 border-t border-plum-800/70" />

      {/* Notes */}
      <section>
        <p className="mb-3 font-sans text-xs font-semibold uppercase tracking-widest text-plum-400">
          Notes
        </p>
        <div className="flex flex-col gap-3">
          {(['top', 'middle', 'base'] as const).map((layer) => {
            const list = notesByLayer[layer]
            if (list.length === 0) return null
            return (
              <div key={layer}>
                <p className="mb-1.5 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-plum-500">
                  {LAYER_LABEL[layer]}
                </p>
                <NotePills notes={list} sharedNoteNames={sharedNoteNames} />
              </div>
            )
          })}
        </div>
      </section>

      {/* Separator */}
      <div className="my-5 border-t border-plum-800/70" />

      {/* Classifications (Type / Season / Occasion) */}
      <Classifications
        accords={topAccords}
        seasons={seasons}
        occasions={occasions}
        sharedAccordNames={sharedAccordNames}
        sharedSeasonNames={sharedSeasonNames}
        sharedOccasionNames={sharedOccasionNames}
      />

      {/* Separator */}
      <div className="my-5 border-t border-plum-800/70" />

      {/* Price */}
      <section>
        <p className="font-sans text-xs text-plum-400">Lowest price</p>
        {cheapest ? (
          <p className="mt-1 font-serif text-[28px] font-bold text-plum-50">
            {formatPrice(cheapest.price, cheapest.currency)}
            <span className="ml-2 align-middle font-sans text-sm font-normal text-plum-400">
              at {cheapest.retailers?.name ?? 'retailer'}
            </span>
          </p>
        ) : (
          <p className="mt-1 font-serif text-[28px] font-bold text-plum-500">—</p>
        )}
      </section>
    </div>
  )
}

function StatCard({
  label,
  value,
  sub,
  serif,
}: {
  label: string
  value: string
  sub?: string
  serif?: boolean
}) {
  return (
    <div className="rounded-xl border border-plum-600/20 bg-plum-800/30 p-3 text-center">
      <p className="font-sans text-[9px] font-bold uppercase tracking-widest text-plum-500">
        {label}
      </p>
      <p
        className={cn(
          'mt-1 font-bold text-plum-50',
          serif ? 'font-serif text-lg' : 'font-sans text-sm'
        )}
      >
        {value}
      </p>
      {sub && (
        <p className="mt-0.5 font-sans text-[10px] text-plum-500">{sub}</p>
      )}
    </div>
  )
}
