import { z } from 'zod'

export const FragranceListSchema = z.object({
  q:             z.string().max(200).optional(),
  brand:         z.string().uuid().optional(),
  gender:        z.enum(['male', 'female', 'unisex']).optional(),
  concentration: z.enum(['EDT', 'EDP', 'Parfum', 'Cologne', 'Extrait']).optional(),
  sort:          z.enum(['name_asc', 'name_desc', 'year_desc', 'year_asc', 'rating_desc']).default('name_asc'),
  limit:         z.coerce.number().int().min(1).max(100).default(24),
  cursor:        z.string().optional(),
})

export const AutocompleteSchema = z.object({
  q:       z.string().min(1).max(200),
  exclude: z.string().uuid().optional(),
  limit:   z.coerce.number().int().min(1).max(50).optional(),
})

export type FragranceSearchResult = {
  id:               string
  name:             string
  brand_name:       string
  image_url:        string | null
  concentration:    string | null
  gender:           string | null
  similarity_score: number
}

export const CompareSchema = z.object({
  a: z.string().uuid(),
  b: z.string().uuid(),
})

export const DupePairCreateSchema = z.object({
  original_id: z.string().uuid(),
  dupe_id:     z.string().uuid(),
}).refine(
  (data) => data.original_id !== data.dupe_id,
  { message: 'A fragrance cannot be a dupe of itself' }
)

export const DupeVoteCreateSchema = z.object({
  dupe_pair_id: z.string().uuid(),
  accuracy:     z.coerce.number().int().min(1).max(10),
  comment:      z.string().max(1000).optional(),
})

export const CollectionCreateSchema = z.object({
  fragrance_id:    z.string().uuid(),
  type:            z.enum(['owned', 'wishlist', 'tried']),
  personal_rating: z.coerce.number().int().min(1).max(10).optional(),
})

export const CollectionUpdateSchema = z.object({
  type:            z.enum(['owned', 'wishlist', 'tried']).optional(),
  personal_rating: z.coerce.number().int().min(1).max(10).nullable().optional(),
}).refine(
  (data) => data.type !== undefined || data.personal_rating !== undefined,
  { message: 'At least one field (type or personal_rating) must be provided' }
)

export const CollectionFilterSchema = z.object({
  type: z.enum(['owned', 'wishlist', 'tried']).optional(),
  fragrance_id: z.string().uuid().optional(),
})
