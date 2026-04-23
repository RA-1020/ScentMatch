"use client"

import { useEffect } from "react"
import { AlertTriangle } from "lucide-react"

export default function SearchError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
      <AlertTriangle className="h-12 w-12 text-plum-400/50" />
      <p className="font-display text-2xl text-plum-50">Something went wrong</p>
      <p className="text-base text-plum-400">
        We couldn&apos;t load the search results. Please try again.
      </p>
      <button
        onClick={reset}
        className="mt-2 inline-flex items-center rounded-lg border border-gold-400/40 px-4 py-2 text-sm text-gold-400 transition-colors hover:bg-gold-400/10"
      >
        Try again
      </button>
    </div>
  )
}
