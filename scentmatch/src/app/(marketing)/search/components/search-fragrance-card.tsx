import Link from 'next/link'

type AccordDot = {
  id: string
  name: string
  color_hex: string
}

export type SearchFragranceCardProps = {
  id: string
  name: string
  brand: string
  concentration: string | null
  year: number | null
  rating: number | null
  accords: AccordDot[]
}

export function SearchFragranceCard({
  id,
  name,
  brand,
  concentration,
  year,
  rating,
  accords,
}: SearchFragranceCardProps) {
  const dots = accords.slice(0, 3)
  return (
    <Link
      href={`/fragrance/${id}`}
      className="group relative flex flex-col gap-3 rounded-xl border border-white/8 bg-plum-900 p-5 transition-[box-shadow,border-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-gold-400/20 hover:ring-1 hover:ring-gold-400/20 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-gold-400"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate font-sans text-xs text-plum-300">{brand}</p>
          <h3 className="mt-0.5 truncate font-sans text-base font-semibold leading-snug text-plum-50">
            {name}
          </h3>
        </div>
        {concentration && (
          <span className="shrink-0 rounded-md border border-white/8 bg-plum-800 px-2 py-0.5 font-sans text-xs font-medium text-plum-300">
            {concentration}
          </span>
        )}
      </div>

      {dots.length > 0 && (
        <div className="flex items-center gap-1.5" aria-label="Top accords">
          {dots.map((a) => (
            <span
              key={a.id}
              title={a.name}
              className="inline-block h-2.5 w-2.5 rounded-full ring-1 ring-inset ring-white/10"
              style={{ backgroundColor: a.color_hex }}
            />
          ))}
        </div>
      )}

      <div className="mt-auto flex items-center justify-between">
        <span className="font-sans text-xs text-plum-400">
          {year != null ? year : '—'}
        </span>
        {rating != null && (
          <div className="flex items-baseline gap-1">
            <span className="font-sans text-sm font-semibold text-gold-400">
              {rating.toFixed(1)}
            </span>
            <span className="font-sans text-xs text-plum-400">/5</span>
          </div>
        )}
      </div>
    </Link>
  )
}
