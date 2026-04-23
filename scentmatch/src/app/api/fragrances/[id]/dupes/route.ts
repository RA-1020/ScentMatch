import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { errorResponse, uuidParam } from '@/lib/api/utils'
import type { DupeMatch, DupesResponse } from '@/types/rpc'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    // 1. Validate UUID
    const uuidResult = uuidParam.safeParse(id)
    if (!uuidResult.success) return errorResponse('Invalid fragrance ID', 400)

    const supabase = await createClient()

    // 2. Verify fragrance exists
    const { data: fragrance, error: fragError } = await supabase
      .from('fragrances')
      .select('id, name')
      .eq('id', id)
      .single()

    if (fragError || !fragrance) return errorResponse('Fragrance not found', 404)

    // 3. Run algorithmic (find_dupes RPC) and community (dupe_pairs query) in parallel.
    // Use Promise.allSettled so a failure in one does not break the other.
    const communityQuery = supabase
      .from('dupe_pairs')
      .select(`
        id,
        original_id,
        dupe_id,
        algo_score,
        community_score,
        vote_count,
        status,
        created_at,
        submitted_by,
        original:fragrances!dupe_pairs_original_id_fkey(
          id, name, concentration, gender, avg_rating, image_url,
          brand:brands(id, name, type)
        ),
        dupe:fragrances!dupe_pairs_dupe_id_fkey(
          id, name, concentration, gender, avg_rating, image_url,
          brand:brands(id, name, type)
        ),
        submitter:profiles!dupe_pairs_submitted_by_fkey(
          id, username
        )
      `)
      .or(`original_id.eq.${id},dupe_id.eq.${id}`)

    const algorithmicQuery = supabase.rpc('find_dupes', {
      p_target_id: id,
      p_min_shared: 2,
      p_max_results: 20,
    })

    const [communityResult, algorithmicResult] = await Promise.allSettled([
      communityQuery,
      algorithmicQuery,
    ])

    // Helper: coerce NUMERIC-as-string from Supabase RPC into JS numbers
    const toNum = (v: unknown): number | null => {
      if (v === null || v === undefined) return null
      const n = typeof v === 'string' ? parseFloat(v) : (v as number)
      return Number.isFinite(n) ? n : null
    }

    const warnings: string[] = []

    // 4. Process algorithmic results
    let algorithmic: DupeMatch[] = []
    if (algorithmicResult.status === 'fulfilled') {
      const { data: rpcData, error: rpcError } = algorithmicResult.value
      if (rpcError) {
        console.error('find_dupes RPC error:', rpcError)
        warnings.push('Algorithmic matches unavailable')
      } else {
        algorithmic = (rpcData ?? []).map((row: Record<string, unknown>): DupeMatch => ({
          fragrance_id: row.fragrance_id as string,
          fragrance_name: row.fragrance_name as string,
          brand_name: row.brand_name as string,
          brand_type: row.brand_type as DupeMatch['brand_type'],
          gender: row.gender as DupeMatch['gender'],
          concentration: (row.concentration ?? null) as DupeMatch['concentration'],
          avg_rating: toNum(row.avg_rating),
          image_url: (row.image_url ?? null) as string | null,
          shared_notes: row.shared_notes as number,
          shared_accords: row.shared_accords as number,
          note_sim: toNum(row.note_sim) ?? 0,
          accord_sim: toNum(row.accord_sim) ?? 0,
          conc_bonus: toNum(row.conc_bonus) ?? 0,
          gender_bonus: toNum(row.gender_bonus) ?? 0,
          final_score: toNum(row.final_score) ?? 0,
        }))
      }
    } else {
      console.error('find_dupes promise rejected:', algorithmicResult.reason)
      warnings.push('Algorithmic matches unavailable')
    }

    // 5. Process community results — preserve existing shape from Day 19
    let community: Array<Record<string, unknown>> = []
    if (communityResult.status === 'fulfilled') {
      const { data: pairs, error: pairsError } = communityResult.value
      if (pairsError) {
        console.error('dupe_pairs query error:', pairsError)
        return errorResponse('Failed to fetch dupes', 500)
      }

      community = (pairs ?? []).map(pair => {
        const isOriginal = pair.original_id === id
        return {
          pair_id: pair.id,
          direction: isOriginal ? 'dupe_of' : 'original_of',
          // direction = 'dupe_of' means "match is a dupe of this fragrance"
          // direction = 'original_of' means "this fragrance is a dupe of match"
          match: isOriginal ? pair.dupe : pair.original,
          algo_score: pair.algo_score,
          community_score: pair.community_score,
          vote_count: pair.vote_count,
          status: pair.status,
          submitted_by: pair.submitter,
          created_at: pair.created_at,
        }
      })

      // Sort: approved first, then by algo_score desc (nulls last), then community_score desc
      community.sort((a, b) => {
        const statusOrder = { approved: 0, pending: 1, rejected: 2 }
        const statusDiff =
          (statusOrder[a.status as keyof typeof statusOrder] ?? 1) -
          (statusOrder[b.status as keyof typeof statusOrder] ?? 1)
        if (statusDiff !== 0) return statusDiff

        const aScore = (a.algo_score as number | null) ?? -1
        const bScore = (b.algo_score as number | null) ?? -1
        if (bScore !== aScore) return bScore - aScore

        const aCom = (a.community_score as number | null) ?? -1
        const bCom = (b.community_score as number | null) ?? -1
        return bCom - aCom
      })
    } else {
      console.error('dupe_pairs promise rejected:', communityResult.reason)
      return errorResponse('Failed to fetch dupes', 500)
    }

    // 6. Build response
    const response: DupesResponse = {
      data: { algorithmic, community },
    }
    if (warnings.length > 0) response.warnings = warnings

    return Response.json(response)

  } catch (err) {
    console.error('GET /api/fragrances/[id]/dupes error:', err)
    return errorResponse('Internal server error', 500)
  }
}