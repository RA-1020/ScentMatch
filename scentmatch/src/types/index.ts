import type { Database } from './database.types'

// ---------------------------------------------------------------------------
// Helper types
// ---------------------------------------------------------------------------

export type Tables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Row']

export type TablesInsert<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Insert']

export type TablesUpdate<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Update']

// Re-export Database for consumers that need the raw type
export type { Database }

// ---------------------------------------------------------------------------
// Row types (one per table)
// ---------------------------------------------------------------------------

export type Accord = Tables<'accords'>
export type Brand = Tables<'brands'>
export type DupePair = Tables<'dupe_pairs'>
export type DupeVote = Tables<'dupe_votes'>
export type FragranceAccord = Tables<'fragrance_accords'>
export type FragranceNote = Tables<'fragrance_notes'>
export type FragranceOccasion = Tables<'fragrance_occasions'>
export type FragrancePerfumer = Tables<'fragrance_perfumers'>
export type FragranceSeason = Tables<'fragrance_seasons'>
export type Fragrance = Tables<'fragrances'>
export type Note = Tables<'notes'>
export type Occasion = Tables<'occasions'>
export type Perfumer = Tables<'perfumers'>
export type PriceListing = Tables<'price_listings'>
export type Profile = Tables<'profiles'>
export type Retailer = Tables<'retailers'>
export type Season = Tables<'seasons'>
export type UserCollection = Tables<'user_collections'>

// ---------------------------------------------------------------------------
// Insert / Update types for user-mutable tables
// ---------------------------------------------------------------------------

export type ProfileInsert = TablesInsert<'profiles'>
export type ProfileUpdate = TablesUpdate<'profiles'>

export type UserCollectionInsert = TablesInsert<'user_collections'>
export type UserCollectionUpdate = TablesUpdate<'user_collections'>

export type DupePairInsert = TablesInsert<'dupe_pairs'>
export type DupePairUpdate = TablesUpdate<'dupe_pairs'>

export type DupeVoteInsert = TablesInsert<'dupe_votes'>
export type DupeVoteUpdate = TablesUpdate<'dupe_votes'>

// ---------------------------------------------------------------------------
// Derived / composite types
// ---------------------------------------------------------------------------

export type FragranceWithBrand = Fragrance & {
  brand: Brand
}

export type FragranceWithNotes = Fragrance & {
  fragrance_notes: (FragranceNote & { note: Note })[]
}

export type DupeResult = {
  fragrance: Fragrance
  brand: Brand
  similarity_score: number
  matching_notes: string[]
  total_notes_compared: number
}
