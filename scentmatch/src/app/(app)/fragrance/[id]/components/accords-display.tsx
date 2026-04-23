import type { FragranceDetail } from "@/types/fragrance-detail"

type Accord = FragranceDetail["accords"][number]

interface AccordsDisplayProps {
  accords: Accord[]
}

export function AccordsDisplay({ accords }: AccordsDisplayProps) {
  const visibleAccords = [...accords]
    .sort((a, b) => {
      const aStrength = a.strength ?? -Infinity
      const bStrength = b.strength ?? -Infinity
      return bStrength - aStrength
    })
    .slice(0, 8)

  if (visibleAccords.length === 0) return null

  return (
    <div className="flex max-w-3xl flex-col gap-10">
      <div>
        <p className="mb-3 font-sans text-xs font-semibold uppercase tracking-widest text-plum-400">
          Accords
        </p>
        <div className="mb-4 border-b border-plum-800" />
        <div className="flex flex-col gap-2">
          {visibleAccords.map((accord) => (
            <div key={accord.id} className="flex items-center gap-3">
              <div className="w-28 flex-shrink-0 text-right">
                <span className="font-sans text-sm text-plum-200">{accord.name}</span>
              </div>
              <div className="h-7 flex-1 overflow-hidden rounded-full bg-plum-900">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${((accord.strength ?? 1) / 5) * 100}%`,
                    backgroundColor: accord.color_hex ?? "var(--color-plum-500)",
                    opacity: 0.85,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
