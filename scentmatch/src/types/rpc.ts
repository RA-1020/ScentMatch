// ── find_dupes() RPC ──────────────────────────────────────────────────────────
export type DupeMatch = {
  fragrance_id: string
  fragrance_name: string
  brand_name: string
  brand_type: 'designer' | 'niche' | 'clone_house'
  gender: 'male' | 'female' | 'unisex'
  concentration: 'EDT' | 'EDP' | 'Parfum' | 'Cologne' | 'Extrait' | null
  avg_rating: number | null
  image_url: string | null
  shared_notes: number
  shared_accords: number
  note_sim: number
  accord_sim: number
  conc_bonus: number
  gender_bonus: number
  final_score: number
}

// ── get_fragrance_profile() RPC ───────────────────────────────────────────────
export type FragranceProfile = {
  id: string
  name: string
  concentration: 'EDT' | 'EDP' | 'Parfum' | 'Cologne' | 'Extrait' | null
  gender: 'male' | 'female' | 'unisex'
  year_released: number | null
  avg_rating: number | null
  rating_count: number | null
  image_url: string | null
  brand: {
    id: string
    name: string
    type: 'designer' | 'niche' | 'clone_house'
    country: string | null
  }
  notes: Array<{
    id: string
    name: string
    canonical_name: string
    layer: 'top' | 'middle' | 'base'
  }>
  accords: Array<{
    id: string
    name: string
    color_hex: string | null
    strength: number | null
  }>
  seasons: Array<{ id: string; name: string }>
  occasions: Array<{ id: string; name: string }>
  prices: Array<{
    id: string
    retailer: string
    price: number
    currency: string
    size_ml: number | null
    url: string | null
  }>
}

// ── GET /api/fragrances/[id]/dupes response ───────────────────────────────────
export type DupesResponse = {
  data: {
    algorithmic: DupeMatch[]
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    community: any[]
  }
  warnings?: string[]
}

// ── View row types (used by home.ts data functions) ───────────────────────────
export type TrendingDupeRow = {
  pair_id: string
  algo_score: number | null
  community_score: number | null
  vote_count: number
  status: 'pending' | 'approved' | 'rejected'
  created_at: string
  original_id: string
  original_name: string
  original_concentration: 'EDT' | 'EDP' | 'Parfum' | 'Cologne' | 'Extrait' | null
  original_gender: 'male' | 'female' | 'unisex' | null
  original_rating: number | null
  original_image: string | null
  original_brand_id: string
  original_brand_name: string
  original_brand_type: 'designer' | 'niche' | 'clone_house'
  dupe_id: string
  dupe_name: string
  dupe_concentration: 'EDT' | 'EDP' | 'Parfum' | 'Cologne' | 'Extrait' | null
  dupe_gender: 'male' | 'female' | 'unisex' | null
  dupe_rating: number | null
  dupe_image: string | null
  dupe_brand_id: string
  dupe_brand_name: string
  dupe_brand_type: 'designer' | 'niche' | 'clone_house'
}

export type BudgetAlternativeRow = {
  pair_id: string
  algo_score: number | null
  community_score: number | null
  vote_count: number
  status: 'pending' | 'approved' | 'rejected'
  original_id: string
  original_name: string
  original_brand_name: string
  original_price: number
  original_currency: string
  original_size_ml: number | null
  dupe_id: string
  dupe_name: string
  dupe_brand_name: string
  dupe_price: number
  dupe_currency: string
  dupe_size_ml: number | null
  savings_amount: number
  savings_percentage: number
}

export type TopAccord = {
  id: string
  name: string
  color_hex: string | null
  count: number
}

export type PopularFragranceRow = {
  fragrance_id: string
  fragrance_name: string
  brand_name: string
  brand_type: 'designer' | 'niche' | 'clone_house'
  gender: 'male' | 'female' | 'unisex' | null
  avg_rating: number | null
  image_url: string | null
  dupe_appearances: number
  collection_appearances: number
  popularity_score: number
}
