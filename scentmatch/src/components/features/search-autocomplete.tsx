'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Command as CommandPrimitive } from 'cmdk'
import { Search, Loader2 } from 'lucide-react'

import { Command, CommandEmpty, CommandItem, CommandList } from '@/components/ui/command'
import { cn } from '@/lib/utils'
import { formatDisplayName } from '@/lib/utils'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type AutocompleteRow = {
  id: string
  name: string
  brand: { name: string } | { name: string }[] | null
}

// Supabase embedded selects can return an object or a single-element array.
function pickOne<T>(v: T | T[] | null | undefined): T | null {
  if (v == null) return null
  return Array.isArray(v) ? (v[0] ?? null) : v
}

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

export interface SearchAutocompleteProps {
  placeholder?: string
  className?: string
  autoFocus?: boolean
  variant?: 'default' | 'hero'
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function SearchAutocomplete({
  placeholder = 'Search fragrances…',
  className,
  autoFocus = false,
  variant = 'default',
}: SearchAutocompleteProps) {
  const router = useRouter()

  // --- State ---
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [results, setResults] = useState<AutocompleteRow[]>([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  // --- Refs ---
  const containerRef = useRef<HTMLDivElement>(null)
  const abortRef = useRef<AbortController | null>(null)

  // ---------------------------------------------------------------------------
  // Debounce: 250 ms
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const id = setTimeout(() => {
      setDebouncedQuery(query)
    }, 250)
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

    // Abort any in-flight request
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setLoading(true)
    setOpen(true)

    fetch(`/api/search/autocomplete?q=${encodeURIComponent(q)}`, {
      signal: controller.signal,
    })
      .then((res) => res.json())
      .then((json: { data: AutocompleteRow[] }) => {
        setResults(json.data ?? [])
        setLoading(false)
      })
      .catch((err: unknown) => {
        if (err instanceof Error && err.name === 'AbortError') return
        console.error('SearchAutocomplete fetch error:', err)
        setLoading(false)
      })
  }, [debouncedQuery])

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------

  function close() {
    setOpen(false)
  }

  function selectResult(id: string) {
    router.push(`/fragrance/${id}`)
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
  // Keyboard handlers on the raw input
  // ---------------------------------------------------------------------------
  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Escape') {
      e.preventDefault()
      close()
      ;(e.currentTarget as HTMLInputElement).blur()
      return
    }

    // Only intercept Enter if there are no results explicitly.
    // If there ARE results, the 'Search all...' CommandItem at the top
    // will be automatically highlighted by cmdk.
    if (e.key === 'Enter') {
      if (results.length === 0) {
        e.preventDefault()
        submitQuery()
      }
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
            "relative flex items-center transition-colors duration-200",
            variant === 'hero' 
              ? "overflow-hidden rounded-full border border-plum-400/50 bg-plum-900/80 backdrop-blur-md focus-within:border-gold-400 focus-within:ring-2 focus-within:ring-gold-400/30"
              : ""
          )}
        >
          {/* Search icon (only default variant) */}
          {variant === 'default' && (
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-plum-400" />
          )}

          {/* CommandPrimitive.Input for cmdk keyboard integration */}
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
                ? 'relative z-10 bg-transparent px-6 py-4 pr-28 text-base text-plum-50 placeholder:text-plum-400/70'
                : 'h-11 rounded-lg border border-plum-700/50 bg-plum-800 pl-10 pr-10 text-sm text-plum-50 focus:border-gold-400/40 transition-colors'
            )}
          />

          {/* Loading spinner */}
          {loading && (
            <Loader2 
              className={cn(
                "pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-plum-400 z-20",
                variant === 'hero' ? "right-[110px]" : "right-3"
              )} 
            />
          )}

          {/* Search Button (only hero variant) */}
          {variant === 'hero' && (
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
          <div className="absolute left-0 right-0 top-full z-50 mt-2 rounded-lg border border-plum-700/50 bg-plum-900 shadow-xl overflow-hidden">
            <CommandList className="max-h-80 overflow-y-auto p-1">
              {/* Empty state */}
              {!loading && debouncedQuery.trim() && results.length === 0 && (
                <CommandEmpty className="px-3 py-4 text-sm text-plum-400 font-sans">
                  No matches. Press Enter to search all fragrances.
                </CommandEmpty>
              )}

              {/* The "Search All" Fallback Item - acts as default focus */}
              {!loading && debouncedQuery.trim() && results.length > 0 && (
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

              {/* Fragrance Results */}
              {results.map((row) => {
                const brand = pickOne(row.brand)
                return (
                  <CommandItem
                    key={row.id}
                    value={row.id}
                    onSelect={() => selectResult(row.id)}
                    className={cn(
                      'flex cursor-pointer flex-col items-start gap-0.5 rounded-md px-3 py-2',
                      'data-[selected=true]:bg-gold-400/10 data-[selected=true]:text-plum-50',
                    )}
                  >
                    <span className="text-sm font-sans text-plum-50 leading-snug">
                      {formatDisplayName(row.name)}
                    </span>
                    <span className="text-xs font-sans text-plum-400 leading-snug">
                      {brand?.name ?? '—'}
                    </span>
                  </CommandItem>
                )
              })}
            </CommandList>
          </div>
        )}
      </Command>
    </div>
  )
}
