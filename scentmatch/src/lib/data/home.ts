import { createClient } from '@/lib/supabase/server'
import type {
  TrendingDupeRow,
  BudgetAlternativeRow,
  PopularFragranceRow,
  TopAccord,
} from '@/types/rpc'

export type { TrendingDupeRow, BudgetAlternativeRow, PopularFragranceRow, TopAccord }

// algo_score is stored on a 0-100 scale (DECIMAL(5,2)). 70 is the "good match" floor.
const ALGO_SCORE_FLOOR = 70

export async function getTrendingDupes(limit = 6) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('v_top_dupes')
    .select('*')
    .gte('algo_score', ALGO_SCORE_FLOOR)
    .limit(limit * 4)
    .returns<TrendingDupeRow[]>()

  if (error || !data) return { data: null as TrendingDupeRow[] | null, error }

  // Dedup on individual fragrance IDs — the same fragrance must not appear
  // across multiple cards (caught the duplicate Aventus issue).
  const seen = new Set<string>()
  const deduped: TrendingDupeRow[] = []
  for (const row of data) {
    if (seen.has(row.original_id) || seen.has(row.dupe_id)) continue
    seen.add(row.original_id)
    seen.add(row.dupe_id)
    deduped.push(row)
    if (deduped.length >= limit) break
  }

  return { data: deduped, error: null }
}

export async function getBudgetAlternatives(limit = 6) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('v_budget_alternatives')
    .select('*')
    .eq('status', 'approved')
    .gte('algo_score', ALGO_SCORE_FLOOR)
    .limit(limit * 4)
    .returns<BudgetAlternativeRow[]>()

  if (error || !data) return { data: null as BudgetAlternativeRow[] | null, error }

  const seen = new Set<string>()
  const deduped: BudgetAlternativeRow[] = []
  for (const row of data) {
    if (seen.has(row.original_id) || seen.has(row.dupe_id)) continue
    seen.add(row.original_id)
    seen.add(row.dupe_id)
    deduped.push(row)
    if (deduped.length >= limit) break
  }

  return { data: deduped, error: null }
}

export async function getPopularFragrances(limit = 12) {
  const supabase = await createClient()
  return supabase
    .from('v_popular_fragrances')
    .select('*')
    .limit(limit)
    .returns<PopularFragranceRow[]>()
}

export async function getTopAccords(limit = 24) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('accords')
    .select('id, name, color_hex, fragrance_accords(count)')

  if (error || !data) return { data: null as TopAccord[] | null, error }

  type Raw = {
    id: string
    name: string
    color_hex: string | null
    fragrance_accords: { count: number }[] | null
  }

  const normalized: TopAccord[] = (data as unknown as Raw[])
    .map((a) => ({
      id: a.id,
      name: a.name,
      color_hex: a.color_hex,
      count: a.fragrance_accords?.[0]?.count ?? 0,
    }))
    .filter((a) => a.count > 0)
    .sort((x, y) => y.count - x.count)
    .slice(0, limit)

  return { data: normalized, error: null }
}
