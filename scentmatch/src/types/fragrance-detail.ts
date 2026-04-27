export type FragranceDetail = {
  id: string
  name: string
  concentration: 'EDT' | 'EDP' | 'Parfum' | 'Cologne' | 'Extrait' | null
  gender: 'male' | 'female' | 'unisex'
  year_released: number | null
  description: string | null
  avg_rating: number | null
  rating_count: number | null
  image_url: string | null
  fragrantica_url: string | null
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
    layer: 'top' | 'middle' | 'base' | null
  }>
  accords: Array<{
    id: string
    name: string
    color_hex: string | null
    strength: number | null
  }>
  cheapest_price: number | null
  note_count: number
  accord_count: number
}

export type SeasonRow = { seasons: { name: string } | null }
export type OccasionRow = { occasions: { name: string } | null }

export type AlgoDupe = {
  candidate_id: string
  candidate_name: string
  brand_name: string
  final_score: number
  note_sim: number
  accord_sim: number
  shared_notes: number | null
}

export type CommunityDupe = {
  id: string
  community_score: number | null
  vote_count: number | null
  algo_score: number | null
  match: { id: string; name: string }
  pending?: boolean
}

export type FragrancePriceListing = {
  id: string
  fragrance_id: string
  retailer_id: string
  price: number
  currency: string
  size_ml: number | null
  url: string | null
  in_stock: boolean | null
  last_checked_at: string | null
  retailers: { name: string; url: string | null } | null
}
