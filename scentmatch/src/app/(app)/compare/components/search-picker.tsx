'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Search } from 'lucide-react'

import { cn, formatDisplayName } from '@/lib/utils'

type Row = {
  id: string
  name: string
  brand: { name: string } | { name: string }[] | null
}

function pickOne<T>(v: T | T[] | null | undefined): T | null {
  if (v == null) return null
  return Array.isArray(v) ? (v[0] ?? null) : v
}

interface SearchPickerProps {
  excludeId: string
}

export function SearchPicker({ excludeId }: SearchPickerProps) {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [results, setResults] = useState<Row[]>([])
  const [loading, setLoading] = useState(false)
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    const id = setTimeout(() => setDebounced(query), 250)
    return () => clearTimeout(id)
  }, [query])

  useEffect(() => {
    const q = debounced.trim()
    if (!q) {
      setResults([])
      setLoading(false)
      return
    }
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setLoading(true)
    fetch(`/api/search/autocomplete?q=${encodeURIComponent(q)}`, {
      signal: controller.signal,
    })
      .then((r) => r.json())
      .then((j: { data: Row[] }) => {
        setResults((j.data ?? []).filter((row) => row.id !== excludeId))
        setLoading(false)
      })
      .catch((err: unknown) => {
        if (err instanceof Error && err.name === 'AbortError') return
        console.error('SearchPicker fetch error:', err)
        setLoading(false)
      })
  }, [debounced, excludeId])

  function selectRow(id: string) {
    router.push(`/compare?a=${excludeId}&b=${id}`)
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/8 bg-plum-900/60 p-8">
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-gold-400/40 to-transparent"
      />

      <p className="font-sans text-xs font-semibold uppercase tracking-widest text-plum-400">
        Pick a fragrance to compare
      </p>
      <h2 className="mt-2 font-display text-2xl text-plum-50">Search</h2>
      <p className="mt-1 font-sans text-sm text-plum-400">
        Choose any of 70,000+ fragrances to place side-by-side.
      </p>

      <div className="relative mt-6">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-plum-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search fragrances…"
          autoFocus
          className="h-11 w-full rounded-lg border border-plum-700/50 bg-plum-800 pl-10 pr-10 font-sans text-sm text-plum-50 outline-none placeholder:text-plum-400 focus:border-gold-400/40"
        />
        {loading && (
          <Loader2 className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-plum-400" />
        )}
      </div>

      <ul className="mt-4 max-h-80 overflow-y-auto">
        {!loading && debounced.trim() && results.length === 0 && (
          <li className="px-3 py-4 font-sans text-sm text-plum-400">
            No matches.
          </li>
        )}
        {results.map((row) => {
          const brand = pickOne(row.brand)
          return (
            <li key={row.id}>
              <button
                type="button"
                onClick={() => selectRow(row.id)}
                className={cn(
                  'flex w-full flex-col items-start gap-0.5 rounded-md px-3 py-2 text-left transition-colors',
                  'hover:bg-gold-400/10'
                )}
              >
                <span className="font-sans text-sm leading-snug text-plum-50">
                  {formatDisplayName(row.name)}
                </span>
                <span className="font-sans text-xs leading-snug text-plum-400">
                  {brand?.name ?? '—'}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
