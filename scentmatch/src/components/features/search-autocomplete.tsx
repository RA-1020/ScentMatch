'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Command as CommandPrimitive } from 'cmdk'
import { Search, Loader2 } from 'lucide-react'

import { Command, CommandEmpty, CommandItem, CommandList } from '@/components/ui/command'
import { cn } from '@/lib/utils'
import { formatDisplayName } from '@/lib/utils'
import type { FragranceSearchResult } from '@/lib/api/schemas'

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

export interface SearchAutocompleteProps {
  placeholder?: string
  className?: string
  autoFocus?: boolean
  variant?: 'default' | 'hero'
  excludeId?: string
  // When provided, called instead of navigating to /fragrance/[id].
  onSelect?: (result: FragranceSearchResult) => void
  // Show "Search all for …" CTA row. Defaults to true when onSelect is absent.
  showSearchAll?: boolean
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function SearchAutocomplete({
  placeholder = 'Search fragrances…',
  className,
  autoFocus = false,
  variant = 'default',
  excludeId,
  onSelect,
  showSearchAll,
}: SearchAutocompleteProps) {
  const router = useRouter()

  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [results, setResults] = useState<FragranceSearchResult[]>([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  const containerRef = useRef<HTMLDivElement>(null)
  const abortRef = useRef<AbortController | null>(null)

  const showCTA = showSearchAll ?? (onSelect == null)

  // ---------------------------------------------------------------------------
  // Debounce: 250 ms
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const id = setTimeout(() => setDebouncedQuery(query), 250)
    return () => clearTimeout(id)
  }, [query])

  // ---------------------------------------------------------------------------
  // Fetch on debounced change
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const q = debouncedQuery.trim()

    if (!q) {
      setResults([])
      setOpen(false)
      setLoading(false)
      return
    }

    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setLoading(true)
    setOpen(true)

    const url = new URL('/api/search/autocomplete', window.location.origin)
    url.searchParams.set('q', q)
    if (excludeId) url.searchParams.set('exclude', excludeId)

    fetch(url.toString(), { signal: controller.signal })
      .then((res) => res.json())
      .then((json: { data: FragranceSearchResult[] }) => {
        setResults(json.data ?? [])
        setLoading(false)
      })
      .catch((err: unknown) => {
        if (err instanceof Error && err.name === 'AbortError') return
        console.error('SearchAutocomplete fetch error:', err)
        setLoading(false)
      })
  }, [debouncedQuery, excludeId])

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------

  function close() {
    setOpen(false)
  }

  function selectResult(result: FragranceSearchResult) {
    if (onSelect) {
      onSelect(result)
    } else {
      router.push(`/fragrance/${result.id}`)
    }
    close()
  }

  function submitQuery() {
    const q = query.trim()
    if (q) {
      router.push(`/search?q=${encodeURIComponent(q)}`)
      close()
    }
  }

  // ---------------------------------------------------------------------------
  // Keyboard handlers
  // ---------------------------------------------------------------------------
  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Escape') {
      e.preventDefault()
      close()
      ;(e.currentTarget as HTMLInputElement).blur()
      return
    }
    if (e.key === 'Enter' && results.length === 0) {
      e.preventDefault()
      submitQuery()
    }
  }

  // ---------------------------------------------------------------------------
  // Focus-out detection
  // ---------------------------------------------------------------------------
  function handleBlurCapture(e: React.FocusEvent<HTMLDivElement>) {
    if (!containerRef.current?.contains(e.relatedTarget as Node)) {
      setTimeout(() => close(), 0)
    }
  }

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------
  const showDropdown = open && (results.length > 0 || loading || (debouncedQuery.trim() && !loading))

  return (
    <div
      ref={containerRef}
      className={cn('relative w-full max-w-md', className)}
      onBlurCapture={handleBlurCapture}
    >
      <Command shouldFilter={false} className="bg-transparent p-0 shadow-none">
        {/* ── Input ── */}
        <div
          className={cn(
            'relative flex items-center transition-colors duration-200',
            variant === 'hero'
              ? 'overflow-hidden rounded-full border border-plum-400/50 bg-plum-900/80 backdrop-blur-md focus-within:border-gold-400 focus-within:ring-2 focus-within:ring-gold-400/30'
              : ''
          )}
        >
          {variant === 'default' && (
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-plum-400" />
          )}

          <CommandPrimitive.Input
            value={query}
            onValueChange={(val) => {
              setQuery(val)
              if (val.trim()) setOpen(true)
            }}
            onKeyDown={handleKeyDown}
            onFocus={() => {
              if (query.trim() && results.length > 0) setOpen(true)
            }}
            autoFocus={autoFocus}
            placeholder={placeholder}
            className={cn(
              'w-full font-sans outline-none placeholder:text-plum-400',
              variant === 'hero'
                ? cn(
                    'relative z-10 bg-transparent px-6 py-4 text-base text-plum-50 placeholder:text-plum-400/70',
                    onSelect ? 'pr-12' : 'pr-28'
                  )
                : 'h-11 rounded-lg border border-plum-700/50 bg-plum-800 pl-10 pr-10 text-sm text-plum-50 focus:border-gold-400/40 transition-colors'
            )}
          />

          {loading && (
            <Loader2
              className={cn(
                'pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-plum-400 z-20',
                variant === 'hero' ? (onSelect ? 'right-4' : 'right-[110px]') : 'right-3'
              )}
            />
          )}

          {variant === 'hero' && !onSelect && (
            <button
              type="button"
              onClick={submitQuery}
              aria-label="Search"
              className="absolute right-1.5 top-1/2 z-20 -translate-y-1/2 rounded-full border border-gold-400 bg-transparent px-5 py-2 font-sans text-sm font-medium text-gold-400 transition-colors duration-200 hover:bg-gold-400/10"
            >
              Search
            </button>
          )}
        </div>

        {/* ── Dropdown ── */}
        {showDropdown && (
          <div className="absolute left-0 right-0 top-full z-50 mt-2 rounded-lg border border-plum-700/50 bg-plum-900 shadow-xl overflow-hidden text-left">
            <CommandList className="max-h-80 overflow-y-auto p-1">
              {/* Skeleton rows while loading */}
              {loading && Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="px-3 py-2 animate-pulse">
                  <div className="h-4 w-3/4 rounded bg-plum-800/40 mb-1.5" />
                  <div className="h-3 w-1/3 rounded bg-plum-800/40" />
                </div>
              ))}

              {/* Empty state */}
              {!loading && debouncedQuery.trim() && results.length === 0 && (
                <CommandEmpty className="px-3 py-4 text-sm text-plum-400 font-sans">
                  No fragrances found.
                </CommandEmpty>
              )}

              {/* "Search all" CTA — shown only for hero/non-picker use */}
              {!loading && showCTA && debouncedQuery.trim() && results.length > 0 && (
                <CommandItem
                  value={`search-all-${debouncedQuery.toLowerCase()}`}
                  onSelect={submitQuery}
                  className={cn(
                    'flex cursor-pointer flex-col items-start gap-0.5 rounded-md px-3 py-2 border-b border-plum-800/50 mb-1',
                    'data-[selected=true]:bg-gold-400/10 data-[selected=true]:text-plum-50 text-plum-300'
                  )}
                >
                  <span className="text-sm font-sans leading-snug">
                    Search all for <strong className="text-plum-50 font-medium">"{debouncedQuery}"</strong>
                  </span>
                </CommandItem>
              )}

              {/* Fragrance results */}
              {!loading && results.map((row) => (
                <CommandItem
                  key={row.id}
                  value={row.id}
                  onSelect={() => selectResult(row)}
                  className={cn(
                    'flex cursor-pointer items-center gap-3 rounded-md px-3 py-2',
                    'data-[selected=true]:bg-gold-400/10 data-[selected=true]:text-plum-50',
                  )}
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="text-sm font-sans text-plum-50 leading-snug truncate">
                      {formatDisplayName(row.name)}
                    </span>
                    <span className="text-xs font-sans text-plum-400 leading-snug truncate">
                      {row.brand_name}
                    </span>
                  </div>
                  {row.concentration && (
                    <span className="shrink-0 rounded border border-plum-700/60 bg-plum-800 px-1.5 py-0.5 font-sans text-[10px] text-plum-400">
                      {row.concentration}
                    </span>
                  )}
                </CommandItem>
              ))}
            </CommandList>
          </div>
        )}
      </Command>
    </div>
  )
}
