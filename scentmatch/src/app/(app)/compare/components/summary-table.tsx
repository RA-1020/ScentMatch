import { cn, formatPrice } from '@/lib/utils'
import type { FragranceDetail, FragrancePriceListing } from '@/types/fragrance-detail'

interface SummaryTableProps {
  a: FragranceDetail
  b: FragranceDetail
  cheapestA: FragrancePriceListing | null
  cheapestB: FragrancePriceListing | null
}

type Winner = 'a' | 'b' | null

type Row = {
  label: string
  a: string
  b: string
  winner: Winner
}

export function SummaryTable({ a, b, cheapestA, cheapestB }: SummaryTableProps) {
  const rows: Row[] = [
    {
      label: 'Concentration',
      a: a.concentration ?? '—',
      b: b.concentration ?? '—',
      winner: null,
    },
    {
      label: 'Gender',
      a: genderLabel(a.gender),
      b: genderLabel(b.gender),
      winner: null,
    },
    {
      label: 'Year',
      a: a.year_released?.toString() ?? '—',
      b: b.year_released?.toString() ?? '—',
      winner: null,
    },
    {
      label: 'Rating',
      a: a.avg_rating != null ? a.avg_rating.toFixed(2) : '—',
      b: b.avg_rating != null ? b.avg_rating.toFixed(2) : '—',
      winner: compareNumeric(a.avg_rating, b.avg_rating, 'higher'),
    },
    {
      label: 'Notes',
      a: a.notes.length.toString(),
      b: b.notes.length.toString(),
      winner: null,
    },
    {
      label: 'Accords',
      a: a.accords.length.toString(),
      b: b.accords.length.toString(),
      winner: null,
    },
    {
      label: 'Lowest price',
      a: cheapestA ? formatPrice(cheapestA.price, cheapestA.currency) : '—',
      b: cheapestB ? formatPrice(cheapestB.price, cheapestB.currency) : '—',
      winner: compareNumeric(cheapestA?.price ?? null, cheapestB?.price ?? null, 'lower'),
    },
  ]

  return (
    <div className="overflow-hidden rounded-2xl border border-white/8 bg-plum-900/60">
      <div className="grid grid-cols-3 border-b border-white/8 bg-gold-400/10 font-sans text-xs font-semibold uppercase tracking-widest text-gold-300">
        <div className="px-5 py-3">Attribute</div>
        <div className="px-5 py-3">{truncate(a.name)}</div>
        <div className="px-5 py-3">{truncate(b.name)}</div>
      </div>
      {rows.map((row, idx) => (
        <div
          key={row.label}
          className={cn(
            'grid grid-cols-3 border-b border-plum-800/60 font-sans text-sm last:border-b-0',
            idx % 2 === 1 && 'bg-plum-900/30'
          )}
        >
          <div className="px-5 py-3 text-plum-400">{row.label}</div>
          <Cell value={row.a} isWinner={row.winner === 'a'} />
          <Cell value={row.b} isWinner={row.winner === 'b'} />
        </div>
      ))}
    </div>
  )
}

function Cell({ value, isWinner }: { value: string; isWinner: boolean }) {
  return (
    <div
      className={cn(
        'px-5 py-3',
        isWinner ? 'font-semibold text-gold-400' : 'text-plum-100'
      )}
    >
      {isWinner && <span aria-hidden className="mr-1">✦</span>}
      {value}
    </div>
  )
}

function genderLabel(g: FragranceDetail['gender']): string {
  if (g === 'male') return 'Men'
  if (g === 'female') return 'Women'
  return 'Unisex'
}

function compareNumeric(
  a: number | null,
  b: number | null,
  prefer: 'higher' | 'lower'
): Winner {
  if (a == null || b == null) return null
  if (a === b) return null
  if (prefer === 'higher') return a > b ? 'a' : 'b'
  return a < b ? 'a' : 'b'
}

function truncate(s: string): string {
  return s.length > 32 ? s.slice(0, 31) + '…' : s
}
