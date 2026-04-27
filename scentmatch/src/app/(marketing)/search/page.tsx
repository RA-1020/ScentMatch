import { Search as SearchIcon } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { buildSearchPattern, escapeIlike } from '@/lib/api/utils'
import {
  PAGE_SIZE,
  SORT_CONFIG,
  genderCodeToDb,
  parseSearchParams,
  type ParsedSearchParams,
} from '@/lib/utils/search-params'
import { Footer } from '@/components/layout/footer'
import { formatDisplayName } from '@/lib/utils'
import { FilterSidebar } from './components/filter-sidebar'
import { ResultsHeader } from './components/results-header'
import { SearchFragranceCard } from './components/search-fragrance-card'
import { SearchPagination } from './components/search-pagination'

type FragranceRow = {
  id: string
  name: string
  concentration: string | null
  gender: string | null
  year_released: number | null
  avg_rating: number | string | null
  brand: { id: string; name: string } | { id: string; name: string }[] | null
}

type AccordLinkRow = {
  fragrance_id: string
  strength: number | null
  accord:
  | { id: string; name: string; color_hex: string }
  | { id: string; name: string; color_hex: string }[]
  | null
}

function pickOne<T>(v: T | T[] | null | undefined): T | null {
  if (v == null) return null
  return Array.isArray(v) ? (v[0] ?? null) : v
}

function coerceNumber(v: number | string | null | undefined): number | null {
  if (v == null) return null
  return typeof v === 'string' ? parseFloat(v) : v
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await searchParams
  const params = parseSearchParams(sp)
  const supabase = await createClient()

  const sortCfg = SORT_CONFIG[params.sort]
  const from = (params.page - 1) * PAGE_SIZE
  const to = from + PAGE_SIZE - 1

  // Build main fragrance query. When accord filter is active, add an INNER
  // join on fragrance_accords and filter by accord_id. The accord dots shown
  // on cards come from a SEPARATE hydration query on the 24 returned IDs —
  // this keeps the dots complete even when the filter would otherwise narrow
  // the embedded array to the matched accord only.
  const selectCols = [
    'id',
    'name',
    'concentration',
    'gender',
    'year_released',
    'avg_rating',
    'brand:brands(id, name)',
    params.accord ? 'fa:fragrance_accords!inner(accord_id)' : null,
    params.perfumer ? 'fp:fragrance_perfumers!inner(perfumer_id)' : null,
    params.note ? 'fn:fragrance_notes!inner(note_id)' : null,
  ]
    .filter(Boolean)
    .join(', ')

  let fragQuery = supabase
    .from('fragrances')
    .select(selectCols, { count: 'estimated' })

  if (params.q) {
    const searchPattern = buildSearchPattern(params.q)
    const tokens = params.q.split(/[\s\-]+/).map(t => t.trim()).filter(Boolean)

    // Step 1: find brands whose name matches the FULL search pattern.
    // This handles "Parfums De Marly", "Tom Ford", "Jo Malone", etc.
    const { data: fullMatchBrands } = await supabase
      .from('brands')
      .select('id, name')
      .ilike('name', searchPattern)
      .limit(50)

    const fullBrandIds = (fullMatchBrands ?? []).map(b => b.id)
    const orParts: string[] = [`name.ilike.${searchPattern}`]

    if (fullBrandIds.length > 0) {
      orParts.push(`brand_id.in.(${fullBrandIds.join(',')})`)
    }

    // Step 2: for multi-word queries where the full pattern matched NO brand,
    // try per-token brand matching. This catches "Dior Sauvage" where "Dior"
    // is the brand and "Sauvage" is in the fragrance name.
    // Skip tokens shorter than 3 chars ("de", "by", "la") to avoid
    // flooding the brand query with noise.
    if (fullBrandIds.length === 0 && tokens.length > 1) {
      const significantTokens = tokens.filter(t => t.length >= 3)
      if (significantTokens.length > 0) {
        const tokenFilters = significantTokens
          .map(t => `name.ilike.%${escapeIlike(t)}%`)
          .join(',')

        const { data: tokenMatchBrands } = await supabase
          .from('brands')
          .select('id, name')
          .or(tokenFilters)
          .limit(20)

        for (const b of tokenMatchBrands ?? []) {
          const brandLower = b.name.toLowerCase()
          const remaining = tokens.filter(t => !brandLower.includes(t.toLowerCase()))
          if (remaining.length === 0) {
            orParts.push(`brand_id.in.(${b.id})`)
          } else {
            const remainingPattern = `%${remaining.map(escapeIlike).join('%')}%`
            orParts.push(`and(brand_id.eq.${b.id},name.ilike.${remainingPattern})`)
          }
        }
      }
    }

    fragQuery = fragQuery.or(orParts.join(','))
  }
  if (params.brand) fragQuery = fragQuery.eq('brand_id', params.brand)
  if (params.gender) fragQuery = fragQuery.eq('gender', genderCodeToDb(params.gender))
  if (params.concentration) fragQuery = fragQuery.eq('concentration', params.concentration)
  if (params.accord) fragQuery = fragQuery.eq('fa.accord_id', params.accord)
  if (params.perfumer) fragQuery = fragQuery.eq('fp.perfumer_id', params.perfumer)
  if (params.note) fragQuery = fragQuery.eq('fn.note_id', params.note)
  if (params.rating_min) fragQuery = fragQuery.gte('avg_rating', parseFloat(params.rating_min))

  fragQuery = fragQuery
    .order(sortCfg.column, { ascending: sortCfg.ascending, nullsFirst: false })
    .order('id', { ascending: true })
    .range(from, to)

  const [fragResult, accordsResult, brandsResult, perfumersResult, notesResult] = await Promise.all([
    fragQuery.returns<FragranceRow[]>(),
    supabase
      .from('accords')
      .select('id, name, color_hex')
      .order('name', { ascending: true }),
    supabase
      .from('brands')
      .select('id, name')
      .order('name', { ascending: true })
      .limit(5000),
    supabase
      .from('perfumers')
      .select('id, name')
      .order('name', { ascending: true })
      .limit(5000),
    supabase
      .from('notes')
      .select('id, name')
      .order('name', { ascending: true })
      .limit(5000),
  ])

  const fragRows = fragResult.data ?? []
  const count = fragResult.count ?? null
  const pageIds = fragRows.map((r) => r.id)

  // Hydrate accords for the page (up to 24 fragrances → small .in() list)
  const accordsByFrag = new Map<string, { id: string; name: string; color_hex: string }[]>()
  if (pageIds.length > 0) {
    const { data: links } = await supabase
      .from('fragrance_accords')
      .select('fragrance_id, strength, accord:accords(id, name, color_hex)')
      .in('fragrance_id', pageIds)
      .order('strength', { ascending: false })
      .returns<AccordLinkRow[]>()

    for (const l of links ?? []) {
      const accord = pickOne(l.accord)
      if (!accord) continue
      const arr = accordsByFrag.get(l.fragrance_id) ?? []
      arr.push(accord)
      accordsByFrag.set(l.fragrance_id, arr)
    }
  }

  const accordsList = (accordsResult.data ?? []) as {
    id: string
    name: string
    color_hex: string
  }[]
  const brandsList = (brandsResult.data ?? []) as { id: string; name: string }[]
  const perfumersList = (perfumersResult.data ?? []) as { id: string; name: string }[]
  const notesList = (notesResult.data ?? []) as { id: string; name: string }[]

  const totalPages = count != null ? Math.max(1, Math.ceil(count / PAGE_SIZE)) : 1
  const hasResults = fragRows.length > 0
  const pastLast = params.page > totalPages

  return (
    <>
      <main className="mx-auto max-w-7xl px-6 py-12">
        <header className="mb-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="font-display text-5xl leading-tight text-plum-50">
              Discover
            </h1>
            <p className="mt-2 font-sans text-sm text-plum-300">
              Search 70,000+ fragrances by name, brand, accord, or style.
            </p>
          </div>
        </header>

        <div className="flex gap-10">
          <aside className="sticky top-6 hidden h-fit w-64 shrink-0 rounded-xl border border-plum-800/30 bg-plum-900/50 p-6 lg:block">
            <FilterSidebar
              initial={params}
              accords={accordsList}
              brands={brandsList}
              perfumers={perfumersList}
              notes={notesList}
            />
          </aside>

          <section className="min-w-0 flex-1">
            <div className="mb-6">
              <ResultsHeader
                count={count}
                sort={params.sort}
                filterProps={{
                  initial: params,
                  accords: accordsList,
                  brands: brandsList,
                  perfumers: perfumersList,
                  notes: notesList,
                }}
              />
            </div>

            {hasResults && !pastLast ? (
              <>
                <div className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-4">
                  {fragRows.map((r) => {
                    const brand = pickOne(r.brand)
                    return (
                      <SearchFragranceCard
                        key={r.id}
                        id={r.id}
                        name={formatDisplayName(r.name)}
                        brand={brand?.name ?? '—'}
                        concentration={r.concentration}
                        year={r.year_released}
                        rating={coerceNumber(r.avg_rating)}
                        accords={accordsByFrag.get(r.id) ?? []}
                      />
                    )
                  })}
                </div>
                <div className="mt-12">
                  <SearchPagination
                    currentPage={params.page}
                    totalPages={totalPages}
                    params={params}
                  />
                </div>
              </>
            ) : (
              <ZeroState params={params} />
            )}
          </section>
        </div>
      </main>
      <Footer />
    </>
  )
}

function ZeroState({ params }: { params: ParsedSearchParams }) {
  const hasFilters =
    !!params.q ||
    !!params.brand ||
    !!params.gender ||
    !!params.concentration ||
    !!params.accord

  return (
    <div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
      <SearchIcon className="h-16 w-16 text-plum-400/50" />
      <p className="font-display text-3xl font-semibold text-plum-50">
        No fragrances found
      </p>
      <p className="text-base text-plum-400">
        Try adjusting your filters or search for something else
      </p>
      {hasFilters && (
        <a
          href="/search"
          className="mt-2 inline-flex items-center rounded-lg border border-gold-400/40 px-4 py-2 text-sm text-gold-400 transition-colors hover:bg-gold-400/10"
        >
          Clear all filters
        </a>
      )}
    </div>
  )
}
