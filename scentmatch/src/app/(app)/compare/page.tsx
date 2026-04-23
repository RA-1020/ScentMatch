import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'

import { createClient } from '@/lib/supabase/server'
import { calcSavingsPercent, formatDisplayName, formatPrice } from '@/lib/utils'
import type { FragranceDetail, FragrancePriceListing } from '@/types/fragrance-detail'

import { FragCol } from './components/frag-col'
import { CenterDivider } from './components/center-divider'
import { SummaryTable } from './components/summary-table'
import { VoteWidget } from './components/vote-widget'
import { SearchPicker } from './components/search-picker'
import { NoteHoverProvider } from './components/hover-context'

type PerfumerRow = {
  fragrance_id: string
  perfumer: { id: string; name: string } | { id: string; name: string }[] | null
}

type SeasonRow = {
  fragrance_id: string
  season: { id: string; name: string } | { id: string; name: string }[] | null
}

type OccasionRow = {
  fragrance_id: string
  occasion: { id: string; name: string } | { id: string; name: string }[] | null
}

function pickOne<T>(v: T | T[] | null | undefined): T | null {
  if (v == null) return null
  return Array.isArray(v) ? (v[0] ?? null) : v
}

function minPrice(prices: FragrancePriceListing[]): FragrancePriceListing | null {
  if (prices.length === 0) return null
  return [...prices].sort((a, b) => a.price - b.price)[0]
}

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await searchParams
  const a = typeof sp.a === 'string' ? sp.a : undefined
  const bRaw = typeof sp.b === 'string' ? sp.b : undefined
  const b = bRaw && bRaw !== a ? bRaw : undefined

  if (!a) redirect('/search')

  const supabase = await createClient()
  const ids = b ? [a, b] : [a]

  const [
    fragARes,
    fragBRes,
    pricesRes,
    perfumersRes,
    seasonsRes,
    occasionsRes,
    dupePairRes,
  ] = await Promise.all([
    supabase.from('v_fragrance_full').select('*').eq('id', a).single<FragranceDetail>(),
    b
      ? supabase.from('v_fragrance_full').select('*').eq('id', b).single<FragranceDetail>()
      : Promise.resolve({ data: null, error: null }),
    supabase
      .from('price_listings')
      .select('*, retailers(name, url)')
      .in('fragrance_id', ids)
      .order('price', { ascending: true }),
    supabase
      .from('fragrance_perfumers')
      .select('fragrance_id, perfumer:perfumers(id, name)')
      .in('fragrance_id', ids),
    supabase
      .from('fragrance_seasons')
      .select('fragrance_id, season:seasons(id, name)')
      .in('fragrance_id', ids),
    supabase
      .from('fragrance_occasions')
      .select('fragrance_id, occasion:occasions(id, name)')
      .in('fragrance_id', ids),
    b
      ? supabase
          .from('dupe_pairs')
          .select('*')
          .or(
            `and(original_id.eq.${a},dupe_id.eq.${b}),and(original_id.eq.${b},dupe_id.eq.${a})`
          )
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ])

  if (fragARes.error || !fragARes.data) notFound()
  if (b && (fragBRes.error || !fragBRes.data)) notFound()

  const fragA = fragARes.data
  const fragB = fragBRes.data ?? null

  const allPrices = (pricesRes.data ?? []) as FragrancePriceListing[]
  const pricesA = allPrices.filter((p) => p.fragrance_id === a)
  const pricesB = b ? allPrices.filter((p) => p.fragrance_id === b) : []

  const allPerfumers = (perfumersRes.data ?? []) as PerfumerRow[]
  const perfumersA = allPerfumers
    .filter((p) => p.fragrance_id === a)
    .map((p) => pickOne(p.perfumer))
    .filter((p): p is { id: string; name: string } => p != null)
  const perfumersB = b
    ? allPerfumers
        .filter((p) => p.fragrance_id === b)
        .map((p) => pickOne(p.perfumer))
        .filter((p): p is { id: string; name: string } => p != null)
    : []

  const allSeasons = (seasonsRes.data ?? []) as SeasonRow[]
  const seasonsA = allSeasons
    .filter((r) => r.fragrance_id === a)
    .map((r) => pickOne(r.season))
    .filter((s): s is { id: string; name: string } => s != null)
  const seasonsB = b
    ? allSeasons
        .filter((r) => r.fragrance_id === b)
        .map((r) => pickOne(r.season))
        .filter((s): s is { id: string; name: string } => s != null)
    : []

  const allOccasions = (occasionsRes.data ?? []) as OccasionRow[]
  const occasionsA = allOccasions
    .filter((r) => r.fragrance_id === a)
    .map((r) => pickOne(r.occasion))
    .filter((o): o is { id: string; name: string } => o != null)
  const occasionsB = b
    ? allOccasions
        .filter((r) => r.fragrance_id === b)
        .map((r) => pickOne(r.occasion))
        .filter((o): o is { id: string; name: string } => o != null)
    : []

  const dupePair = (dupePairRes.data ?? null) as null | {
    id: string
    algo_score: number | null
    community_score: number | null
    vote_count: number | null
  }

  // Intersection math
  const aNoteKeys = new Set(fragA.notes.map((n) => n.name.toLowerCase()))
  const aAccordKeys = new Set(fragA.accords.map((x) => x.name.toLowerCase()))
  const aSeasonKeys = new Set(seasonsA.map((s) => s.name.toLowerCase()))
  const aOccasionKeys = new Set(occasionsA.map((o) => o.name.toLowerCase()))

  let sharedNoteNamesArr: string[] = []
  let sharedAccordNamesArr: string[] = []
  let sharedSeasonNamesArr: string[] = []
  let sharedOccasionNamesArr: string[] = []
  let similarity: number | null = null

  if (fragB) {
    sharedNoteNamesArr = Array.from(
      new Set(
        fragB.notes
          .map((n) => n.name.toLowerCase())
          .filter((key) => aNoteKeys.has(key))
      )
    )
    sharedAccordNamesArr = Array.from(
      new Set(
        fragB.accords
          .map((x) => x.name.toLowerCase())
          .filter((key) => aAccordKeys.has(key))
      )
    )
    sharedSeasonNamesArr = Array.from(
      new Set(
        seasonsB
          .map((s) => s.name.toLowerCase())
          .filter((key) => aSeasonKeys.has(key))
      )
    )
    sharedOccasionNamesArr = Array.from(
      new Set(
        occasionsB
          .map((o) => o.name.toLowerCase())
          .filter((key) => aOccasionKeys.has(key))
      )
    )
    const totalA = fragA.notes.length
    const totalB = fragB.notes.length
    const computed =
      totalA + totalB > 0
        ? Math.round((sharedNoteNamesArr.length * 2 * 100) / (totalA + totalB))
        : 0
    similarity =
      dupePair?.algo_score != null
        ? Math.round(
            dupePair.algo_score * (dupePair.algo_score > 1 ? 1 : 100)
          )
        : computed
  }

  // Savings pill
  const cheapestA = minPrice(pricesA)
  const cheapestB = fragB ? minPrice(pricesB) : null
  let savingsPill: { savings: number; currency: string; percent: number } | null = null
  if (fragB && cheapestA && cheapestB && cheapestA.price !== cheapestB.price) {
    const expensive = cheapestA.price > cheapestB.price ? cheapestA : cheapestB
    const cheap = cheapestA.price > cheapestB.price ? cheapestB : cheapestA
    savingsPill = {
      savings: expensive.price - cheap.price,
      currency: cheap.currency,
      percent: calcSavingsPercent(expensive.price, cheap.price),
    }
  }

  return (
    <main className="mx-auto max-w-7xl px-6 py-10 md:py-14">
      {/* Breadcrumb */}
      <nav className="mb-6 font-sans text-[13px] text-plum-400">
        <Link href="/" className="transition-colors hover:text-plum-200">
          Home
        </Link>
        <span className="mx-2 text-plum-700">›</span>
        <span className="text-plum-300">Compare</span>
      </nav>

      {/* Header */}
      <header className="mb-10">
        <h1 className="font-display text-[52px] font-bold leading-none text-plum-50">
          Compare
        </h1>
        {fragB && (
          <p className="mt-3 font-serif text-[22px] italic text-plum-300">
            {formatDisplayName(fragA.name)} vs {formatDisplayName(fragB.name)}
          </p>
        )}
        {savingsPill && (
          <div className="mt-3.5 inline-flex items-center gap-1.5 rounded-full border border-gold-400/35 bg-gradient-to-r from-gold-400/15 to-gold-400/8 px-4 py-1.5 font-sans text-[13px] font-semibold text-gold-300">
            <span aria-hidden>✦</span>
            <span>
              Save {formatPrice(savingsPill.savings, savingsPill.currency)} · {savingsPill.percent}% cheaper
            </span>
          </div>
        )}
      </header>

      {/* Compare grid */}
      <NoteHoverProvider>
        <div className="mb-12 grid grid-cols-1 items-start gap-6 md:grid-cols-[1fr_88px_1fr] md:gap-0">
          <FragCol
            fragrance={fragA}
            prices={pricesA}
            perfumers={perfumersA}
            seasons={seasonsA}
            occasions={occasionsA}
            sharedNoteNames={sharedNoteNamesArr}
            sharedAccordNames={sharedAccordNamesArr}
            sharedSeasonNames={sharedSeasonNamesArr}
            sharedOccasionNames={sharedOccasionNamesArr}
          />
          <CenterDivider similarity={similarity} />
          {fragB ? (
            <FragCol
              fragrance={fragB}
              prices={pricesB}
              perfumers={perfumersB}
              seasons={seasonsB}
              occasions={occasionsB}
              sharedNoteNames={sharedNoteNamesArr}
              sharedAccordNames={sharedAccordNamesArr}
              sharedSeasonNames={sharedSeasonNamesArr}
              sharedOccasionNames={sharedOccasionNamesArr}
            />
          ) : (
            <SearchPicker excludeId={a} />
          )}
        </div>
      </NoteHoverProvider>

      {/* Summary + Vote (only when both loaded) */}
      {fragB && (
        <>
          <SummaryTable
            a={fragA}
            b={fragB}
            cheapestA={cheapestA}
            cheapestB={cheapestB}
          />
          <div className="mt-10">
            <VoteWidget
              pairId={dupePair?.id ?? null}
              fragAId={fragA.id}
              fragBId={fragB.id}
              initialScore={dupePair?.community_score ?? null}
              voteCount={dupePair?.vote_count ?? 0}
            />
          </div>
        </>
      )}
    </main>
  )
}
