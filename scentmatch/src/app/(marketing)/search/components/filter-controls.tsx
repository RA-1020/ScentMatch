'use client'

import { useEffect, useMemo, useRef, useState, useTransition } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Check, ChevronsUpDown, Search as SearchIcon, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import {
  CONCENTRATIONS,
  GENDER_LABEL,
  GENDER_URL_CODES,
  MIN_RATINGS,
  buildSearchQuery,
  type ParsedSearchParams,
  type SearchParamPatch,
} from '@/lib/utils/search-params'

type Option = { id: string; name: string }

export type FilterControlsProps = {
  initial: ParsedSearchParams
  accords: (Option & { color_hex: string })[]
  brands: Option[]
  perfumers: Option[]
  notes: Option[]
}

export const CLEAR_ALL_PATCH: SearchParamPatch = {
  q: null,
  brand: null,
  gender: null,
  concentration: null,
  accord: null,
  perfumer: null,
  note: null,
  rating_min: null,
}

/** Shared hook: push a patched search URL without scrolling. */
export function useFilterNav() {
  const router = useRouter()
  const sp = useSearchParams()
  const [isPending, startTransition] = useTransition()
  
  return useMemo(() => {
    const push = (update: SearchParamPatch) => {
      startTransition(() => {
        const qs = buildSearchQuery(sp.toString(), update)
        router.push(`/search${qs}`, { scroll: false })
      })
    }
    return {
      isPending,
      patch: push,
      clearAll: () => push(CLEAR_ALL_PATCH),
    }
  }, [router, sp])
}

export function FilterControls({ initial, accords, brands, perfumers, notes }: FilterControlsProps) {
  const { patch, isPending } = useFilterNav()
  const [params, setParams] = useState(initial)
  const [qDraft, setQDraft] = useState(initial.q ?? '')
  // Track the last value we submitted to the URL so we can distinguish
  // round-trip echoes (don't overwrite the input) from external URL changes
  // like "Clear all" (do overwrite).
  const lastSubmittedRef = useRef<string>(initial.q ?? '')

  useEffect(() => {
    setParams(initial)
    const incoming = initial.q ?? ''
    if (incoming !== lastSubmittedRef.current) {
      setQDraft(incoming)
      lastSubmittedRef.current = incoming
    }
  }, [initial])

  // Debounce text input → URL
  useEffect(() => {
    const trimmed = qDraft.trim()
    if (trimmed === lastSubmittedRef.current) return
    const id = setTimeout(() => {
      lastSubmittedRef.current = trimmed
      setParams(prev => ({ ...prev, q: trimmed || undefined }))
      patch({ q: trimmed || null })
    }, 400)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qDraft])

  const handlePatch = (update: SearchParamPatch) => {
    setParams(prev => {
      const next = { ...prev }
      if ('q' in update) next.q = update.q ?? undefined
      if ('brand' in update) next.brand = update.brand ?? undefined
      if ('gender' in update) next.gender = update.gender ?? undefined
      if ('concentration' in update) next.concentration = update.concentration ?? undefined
      if ('accord' in update) next.accord = update.accord ?? undefined
      return next
    })
    patch(update)
  }

  const selectedAccord = accords.find((a) => a.id === params.accord) ?? null
  const selectedBrand = brands.find((b) => b.id === params.brand) ?? null
  const selectedPerfumer = perfumers.find((p) => p.id === params.perfumer) ?? null
  const selectedNote = notes.find((n) => n.id === params.note) ?? null

  return (
    <div className={cn("flex flex-col gap-8 transition-opacity duration-300", isPending ? "opacity-70" : "opacity-100")}>
      <FilterBlock label="Search">
        <div className="relative flex items-center overflow-hidden rounded-full border border-plum-500/30 bg-plum-900/50 backdrop-blur-md focus-within:border-gold-400 focus-within:ring-1 focus-within:ring-gold-400/30 transition-all duration-200">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-plum-400 z-10" />
          <Input
            type="text"
            placeholder="Jump to a fragrance…"
            value={qDraft}
            onChange={(e) => setQDraft(e.target.value)}
            className="relative z-10 w-full h-10 border-none bg-transparent pl-9 pr-8 font-sans text-sm text-plum-50 placeholder:text-plum-400/70 ring-0 focus-visible:ring-0 focus-visible:ring-offset-0 shadow-none"
          />
          {qDraft && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQDraft('')}
              className="absolute right-2 top-1/2 z-20 -translate-y-1/2 rounded-full p-1 text-plum-400 hover:bg-plum-800/50 hover:text-plum-50"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </FilterBlock>

      <FilterBlock label="Gender">
        <div className="flex flex-wrap gap-1.5">
          <ToggleChip
            active={!params.gender}
            onClick={() => handlePatch({ gender: null })}
            label="All"
          />
          {GENDER_URL_CODES.map((code) => (
            <ToggleChip
              key={code}
              active={params.gender === code}
              onClick={() =>
                handlePatch({ gender: params.gender === code ? null : code })
              }
              label={GENDER_LABEL[code]}
            />
          ))}
        </div>
      </FilterBlock>

      <FilterBlock label="Concentration">
        <div className="flex flex-wrap gap-1.5">
          {CONCENTRATIONS.map((c) => (
            <ToggleChip
              key={c}
              active={params.concentration === c}
              onClick={() =>
                handlePatch({
                  concentration: params.concentration === c ? null : c,
                })
              }
              label={c}
            />
          ))}
        </div>
      </FilterBlock>

      <FilterBlock label="Brand">
        <FilterCombobox
          items={brands}
          selectedId={params.brand ?? null}
          selectedName={selectedBrand?.name ?? null}
          onSelect={(id) => handlePatch({ brand: id })}
          placeholder="Any brand"
          searchPlaceholder="Search brands…"
          emptyMessage="No brand found."
        />
      </FilterBlock>

      <FilterBlock label="Perfumer">
        <FilterCombobox
          items={perfumers}
          selectedId={params.perfumer ?? null}
          selectedName={selectedPerfumer?.name ?? null}
          onSelect={(id) => handlePatch({ perfumer: id })}
          placeholder="Any perfumer"
          searchPlaceholder="Search perfumers…"
          emptyMessage="No perfumer found."
        />
      </FilterBlock>

      <FilterBlock label="Notes">
        <FilterCombobox
          items={notes}
          selectedId={params.note ?? null}
          selectedName={selectedNote?.name ?? null}
          onSelect={(id) => handlePatch({ note: id })}
          placeholder="Any note"
          searchPlaceholder="Search notes…"
          emptyMessage="No note found."
        />
      </FilterBlock>

      <FilterBlock label="Accord">
        <AccordCombobox
          items={accords}
          selectedId={params.accord ?? null}
          selectedName={selectedAccord?.name ?? null}
          selectedColor={selectedAccord?.color_hex ?? null}
          onSelect={(id) => handlePatch({ accord: id })}
        />
      </FilterBlock>

      <FilterBlock label="Rating">
        <div className="flex flex-wrap gap-1.5">
          <ToggleChip
            active={!params.rating_min}
            onClick={() => handlePatch({ rating_min: null })}
            label="All Ratings"
          />
          {MIN_RATINGS.map((r) => (
            <ToggleChip
              key={r}
              active={params.rating_min === r}
              onClick={() => handlePatch({ rating_min: params.rating_min === r ? null : r })}
              label={`${r}+`}
            />
          ))}
        </div>
      </FilterBlock>
    </div>
  )
}

function FilterBlock({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <section>
      <p className="mb-2.5 font-sans text-xs font-medium uppercase tracking-wider text-plum-400">
        {label}
      </p>
      {children}
    </section>
  )
}

function ToggleChip({
  active,
  onClick,
  label,
}: {
  active: boolean
  onClick: () => void
  label: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'rounded-md border px-3 py-1.5 font-sans text-xs font-medium transition-colors',
        active
          ? 'border-gold-400/40 bg-gold-400/10 text-gold-400'
          : 'border-white/8 bg-plum-900 text-plum-300 hover:border-white/15 hover:text-plum-50',
      )}
    >
      {label}
    </button>
  )
}

function AccordCombobox({
  items,
  selectedId,
  selectedName,
  selectedColor,
  onSelect,
}: {
  items: (Option & { color_hex: string })[]
  selectedId: string | null
  selectedName: string | null
  selectedColor: string | null
  onSelect: (id: string | null) => void
}) {
  const [open, setOpen] = useState(false)
  const placeholder = 'Any accord'
  const sortedItems = useMemo(
    () => [...items].sort((a, b) => a.name.localeCompare(b.name)),
    [items],
  )

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between border-white/8 bg-plum-900 font-sans text-sm text-plum-50 hover:bg-plum-900/80"
        >
          <span className="flex min-w-0 items-center gap-2">
            {selectedColor && (
              <span
                className="inline-block h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-inset ring-white/10"
                style={{ backgroundColor: selectedColor }}
              />
            )}
            <span className={cn('truncate', !selectedName && 'text-plum-400')}>
              {selectedName ?? placeholder}
            </span>
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 text-plum-400" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[--radix-popover-trigger-width] p-0"
      >
        <Command>
          <CommandInput placeholder="Search accords…" />
          <CommandList className="overscroll-contain">
            <CommandEmpty>No accord found.</CommandEmpty>
            <CommandGroup>
              <CommandItem
                value="__any__"
                onSelect={() => {
                  onSelect(null)
                  setOpen(false)
                }}
                data-checked={selectedId === null}
              >
                <span className="text-plum-300">Any accord</span>
              </CommandItem>
              {sortedItems.map((a) => (
                <CommandItem
                  key={a.id}
                  value={a.name}
                  onSelect={() => {
                    onSelect(a.id === selectedId ? null : a.id)
                    setOpen(false)
                  }}
                  data-checked={selectedId === a.id}
                >
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full ring-1 ring-inset ring-white/10"
                    style={{ backgroundColor: a.color_hex }}
                  />
                  {a.name}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

function FilterCombobox({
  items,
  selectedId,
  selectedName,
  onSelect,
  placeholder,
  searchPlaceholder,
  emptyMessage,
}: {
  items: Option[]
  selectedId: string | null
  selectedName: string | null
  onSelect: (id: string | null) => void
  placeholder: string
  searchPlaceholder: string
  emptyMessage: string
}) {
  const [open, setOpen] = useState(false)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between border-white/8 bg-plum-900 font-sans text-sm text-plum-50 hover:bg-plum-900/80"
        >
          <span
            className={cn('truncate', !selectedName && 'text-plum-400')}
          >
            {selectedName ?? placeholder}
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 text-plum-400" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[--radix-popover-trigger-width] p-0"
      >
        <Command>
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList className="overscroll-contain">
            <CommandEmpty>{emptyMessage}</CommandEmpty>
            <CommandGroup>
              <CommandItem
                value="__any__"
                onSelect={() => {
                  onSelect(null)
                  setOpen(false)
                }}
                data-checked={selectedId === null}
              >
                <span className="text-plum-300">{placeholder}</span>
              </CommandItem>
              {items.map((b) => (
                <CommandItem
                  key={b.id}
                  value={b.name}
                  onSelect={() => {
                    onSelect(b.id === selectedId ? null : b.id)
                    setOpen(false)
                  }}
                  data-checked={selectedId === b.id}
                >
                  {b.name}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
