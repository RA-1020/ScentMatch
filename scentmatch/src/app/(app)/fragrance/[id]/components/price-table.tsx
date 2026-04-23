"use client"

import { Check, ShoppingBag } from "lucide-react"

import { EmptyState } from "@/components/features/empty-state"
import type { FragrancePriceListing } from "@/types/fragrance-detail"

interface PriceTableProps {
  prices: FragrancePriceListing[]
}

export function PriceTable({ prices }: PriceTableProps) {
  if (prices.length === 0) {
    return (
      <>
        <h2 className="mb-6 font-display text-3xl text-plum-50">Where to Buy</h2>
        <EmptyState
          icon={ShoppingBag}
          heading="Price data coming soon"
          body="We're building our retailer network. Check the brand's site directly."
        />
      </>
    )
  }

  const sorted = [...prices].sort((a, b) => a.price - b.price)
  const lowestId = sorted[0]?.id

  const mostRecent = prices
    .map((p) => p.last_checked_at)
    .filter((d): d is string => Boolean(d))
    .sort()
    .at(-1)

  const lastCheckedLabel = mostRecent
    ? new Date(mostRecent).toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      })
    : null

  return (
    <div>
      <h2 className="font-display text-3xl text-plum-50">Where to Buy</h2>
      {lastCheckedLabel && (
        <p className="mt-1 font-serif text-sm italic text-plum-400">
          Last checked {lastCheckedLabel}
        </p>
      )}

      <table className="mt-6 w-full text-sm">
        <thead>
          <tr className="border-b border-plum-800">
            <th className="pb-3 text-left font-sans text-xs font-medium uppercase tracking-widest text-plum-400">
              Retailer
            </th>
            <th className="pb-3 text-left font-sans text-xs font-medium uppercase tracking-widest text-plum-400">
              Size
            </th>
            <th className="pb-3 text-left font-sans text-xs font-medium uppercase tracking-widest text-plum-400">
              Price
            </th>
            <th className="pb-3 text-center font-sans text-xs font-medium uppercase tracking-widest text-plum-400">
              Best
            </th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => {
            const isLowest = row.id === lowestId
            const url = row.url ?? row.retailers?.url ?? null
            const handleClick = url
              ? () => window.open(url, "_blank", "noopener,noreferrer")
              : undefined
            return (
              <tr
                key={row.id}
                onClick={handleClick}
                className={`border-b border-plum-900 transition-colors ${
                  url ? "cursor-pointer hover:bg-plum-900/40" : ""
                }`}
              >
                <td className="py-4 font-sans text-plum-100">
                  {row.retailers?.name ?? "Unknown"}
                </td>
                <td className="py-4 font-sans text-plum-300">
                  {row.size_ml ? `${row.size_ml}ml` : "—"}
                </td>
                <td className="py-4 font-sans font-semibold text-plum-50">
                  {row.currency} {row.price.toLocaleString()}
                </td>
                <td className="py-4 text-center">
                  {isLowest ? (
                    <Check className="mx-auto h-4 w-4 text-gold-400" />
                  ) : null}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
