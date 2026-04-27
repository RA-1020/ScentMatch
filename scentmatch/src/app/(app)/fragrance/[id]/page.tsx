import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type {
  AlgoDupe,
  CommunityDupe,
  FragranceDetail,
  FragrancePriceListing,
  OccasionRow,
  SeasonRow,
} from '@/types/fragrance-detail'
import { Footer } from '@/components/layout/footer'
import { SectionDivider } from '@/components/homepage/section-divider'
import { AccordsDisplay } from './components/accords-display'
import { AlgoDupesSection } from './components/algo-dupes-section'
import { CommunityDupesSection } from './components/community-dupes-section'
import { DetailHeader } from './components/detail-header'
import { NotePyramid } from './components/note-pyramid'
import { PriceTable } from './components/price-table'
import { ZeroNoteFallback } from './components/zero-note-fallback'

type AlgoDupeRaw = {
  frag_id: string
  fragrance_name: string
  brand_name: string
  final_score: string | number
  note_sim: string | number
  accord_sim: string | number
  shared_notes: number | null
}

export default async function FragrancePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  const isAuthenticated = user !== null

  const [
    fragranceResult,
    pricesResult,
    seasonsResult,
    occasionsResult,
    dupesResult,
    communityResult,
  ] = await Promise.all([
    supabase
      .from('v_fragrance_full')
      .select('*')
      .eq('id', id)
      .single<FragranceDetail>(),
    supabase
      .from('price_listings')
      .select('*, retailers(name, url)')
      .eq('fragrance_id', id)
      .returns<FragrancePriceListing[]>(),
    supabase
      .from('fragrance_seasons')
      .select('seasons(name)')
      .eq('fragrance_id', id)
      .returns<SeasonRow[]>(),
    supabase
      .from('fragrance_occasions')
      .select('occasions(name)')
      .eq('fragrance_id', id)
      .returns<OccasionRow[]>(),
    supabase.rpc('find_dupes', {
      p_target_id: id,
      p_min_shared: 2,
      p_max_results: 10,
    }),
    supabase
      .from('dupe_pairs')
      .select(
        `
        id,
        community_score,
        vote_count,
        algo_score,
        dupe:fragrances!dupe_pairs_dupe_id_fkey(id, name),
        original:fragrances!dupe_pairs_original_id_fkey(id, name)
      `
      )
      .or(`original_id.eq.${id},dupe_id.eq.${id}`)
      .eq('status', 'approved')
      .order('community_score', { ascending: false })
      .limit(8),
  ])

  const { data: fragrance, error } = fragranceResult
  if (error || !fragrance) notFound()

  const prices = pricesResult.data ?? []
  const seasons = (seasonsResult.data ?? [])
    .map((r) => r.seasons?.name)
    .filter((n): n is string => Boolean(n))
  const occasions = (occasionsResult.data ?? [])
    .map((r) => r.occasions?.name)
    .filter((n): n is string => Boolean(n))

  type CommunityRaw = {
    id: string
    community_score: number | null
    vote_count: number | null
    algo_score: number | null
    dupe: { id: string; name: string } | { id: string; name: string }[] | null
    original: { id: string; name: string } | { id: string; name: string }[] | null
  }

  const pickOne = (
    rel: { id: string; name: string } | { id: string; name: string }[] | null,
  ): { id: string; name: string } | null => {
    if (!rel) return null
    return Array.isArray(rel) ? (rel[0] ?? null) : rel
  }

  const communityDupes: CommunityDupe[] = ((communityResult.data ?? []) as CommunityRaw[])
    .map((row) => {
      const original = pickOne(row.original)
      const dupe = pickOne(row.dupe)
      const match = original?.id === id ? dupe : original
      return {
        id: row.id,
        community_score: row.community_score,
        vote_count: row.vote_count,
        algo_score: row.algo_score,
        match: { id: match?.id ?? '', name: match?.name ?? '' },
      }
    })
    .filter((d) => d.match.id !== '')

  // Fetch this user's existing votes for the approved pairs
  const pairIds = communityDupes.map((d) => d.id)
  const { data: voteRows } = user && pairIds.length
    ? await supabase
        .from('dupe_votes')
        .select('dupe_pair_id, accuracy, comment')
        .eq('user_id', user.id)
        .in('dupe_pair_id', pairIds)
    : { data: [] }
  const userVotes = new Map(
    ((voteRows ?? []) as { dupe_pair_id: string; accuracy: number; comment: string | null }[])
      .map((v) => [v.dupe_pair_id, { accuracy: v.accuracy, comment: v.comment }])
  )

  // Pending pairs the current user submitted for this fragrance — only they see these
  let myPendingDupes: CommunityDupe[] = []
  if (user) {
    const { data: pendingRaw } = await supabase
      .from('dupe_pairs')
      .select(
        `
        id,
        community_score,
        vote_count,
        algo_score,
        dupe:fragrances!dupe_pairs_dupe_id_fkey(id, name),
        original:fragrances!dupe_pairs_original_id_fkey(id, name)
      `,
      )
      .or(`original_id.eq.${id},dupe_id.eq.${id}`)
      .eq('status', 'pending')
      .eq('submitted_by', user.id)

    myPendingDupes = ((pendingRaw ?? []) as CommunityRaw[])
      .map((row) => {
        const original = pickOne(row.original)
        const dupe = pickOne(row.dupe)
        const match = original?.id === id ? dupe : original
        return {
          id: row.id,
          community_score: row.community_score,
          vote_count: row.vote_count,
          algo_score: row.algo_score,
          match: { id: match?.id ?? '', name: match?.name ?? '' },
          pending: true as const,
        }
      })
      .filter((d) => d.match.id !== '')
  }

  const rawDupes = (dupesResult.data ?? []) as AlgoDupeRaw[]
  const algoDupes: AlgoDupe[] = rawDupes
    .filter((r) => r != null && r.frag_id != null)
    .map((r) => ({
      candidate_id: r.frag_id,
      candidate_name: r.fragrance_name,
      brand_name: r.brand_name,
      final_score:
        typeof r.final_score === 'string' ? parseFloat(r.final_score) : r.final_score,
      note_sim:
        typeof r.note_sim === 'string' ? parseFloat(r.note_sim) : r.note_sim,
      accord_sim:
        typeof r.accord_sim === 'string' ? parseFloat(r.accord_sim) : r.accord_sim,
      shared_notes: typeof r.shared_notes === 'number' ? r.shared_notes : null,
    }))

  return (
    <>
      <main className="mx-auto max-w-6xl px-6 py-12">
        <DetailHeader fragrance={fragrance} seasons={seasons} occasions={occasions} />

        <section aria-label="Note pyramid" className="mt-12 md:mt-20">
          {fragrance.notes.length > 0 ? (
            <NotePyramid notes={fragrance.notes} />
          ) : (
            <ZeroNoteFallback />
          )}
        </section>

        <SectionDivider />

        <section aria-label="Details" className="mt-12 px-2 md:mt-20">
          <AccordsDisplay accords={fragrance.accords} />
        </section>
        <section aria-label="Pricing" className="mt-12 md:mt-20">
          <PriceTable prices={prices} />
        </section>

        <SectionDivider />

        <section aria-label="Algorithmic dupes" className="mt-12 md:mt-20">
          <AlgoDupesSection
            algoDupes={algoDupes}
            fragranceName={fragrance.name}
          />
        </section>
        <section aria-label="Community dupes" className="mt-12 md:mt-20">
          <CommunityDupesSection
            communityDupes={communityDupes}
            pendingDupes={myPendingDupes}
            fragranceId={id}
            fragranceName={fragrance.name}
            brandName={fragrance.brand.name}
            isAuthenticated={isAuthenticated}
            userVotes={userVotes}
          />
        </section>
      </main>
      <Footer />
    </>
  )
}
