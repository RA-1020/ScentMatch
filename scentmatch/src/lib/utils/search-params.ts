import { z } from 'zod'

export const PAGE_SIZE = 24

export const SORT_KEYS = ['relevance', 'name', 'rating', 'year'] as const
export type SortKey = (typeof SORT_KEYS)[number]

export const GENDER_URL_CODES = ['M', 'F', 'U'] as const
export type GenderCode = (typeof GENDER_URL_CODES)[number]

export type DbGender = 'male' | 'female' | 'unisex'

const GENDER_CODE_TO_DB: Record<GenderCode, DbGender> = {
  M: 'male',
  F: 'female',
  U: 'unisex',
}

const GENDER_DB_TO_CODE: Record<DbGender, GenderCode> = {
  male: 'M',
  female: 'F',
  unisex: 'U',
}

export const CONCENTRATIONS = ['EDT', 'EDP', 'Parfum', 'Cologne', 'Extrait'] as const
export type Concentration = (typeof CONCENTRATIONS)[number]

export const MIN_RATINGS = ['4.5', '4.0', '3.5', '3.0'] as const
export type MinRating = (typeof MIN_RATINGS)[number]

export type SortConfig = {
  column: 'name' | 'avg_rating' | 'year_released'
  ascending: boolean
}

export const SORT_CONFIG: Record<SortKey, SortConfig> = {
  relevance: { column: 'avg_rating', ascending: false },
  name: { column: 'name', ascending: true },
  rating: { column: 'avg_rating', ascending: false },
  year: { column: 'year_released', ascending: false },
}

export const SORT_LABELS: Record<SortKey, string> = {
  relevance: 'Relevance',
  name: 'Name (A–Z)',
  rating: 'Highest rated',
  year: 'Newest',
}

const raw = z.string().max(200).optional()
const uuid = z.string().uuid().optional()

const SearchParamsSchema = z.object({
  q: raw,
  brand: uuid,
  gender: z.enum(GENDER_URL_CODES).optional(),
  concentration: z.enum(CONCENTRATIONS).optional(),
  accord: uuid,
  perfumer: uuid,
  note: uuid,
  rating_min: z.enum(MIN_RATINGS).optional(),
  sort: z.enum(SORT_KEYS).default('relevance'),
  page: z.coerce.number().int().min(1).default(1),
})

export type ParsedSearchParams = z.infer<typeof SearchParamsSchema>

export type RawSearchParams = Record<string, string | string[] | undefined>

// Coerce Next.js searchParams (which may have arrays for repeated keys)
// into the flat record that Zod can parse. Arrays take the first value.
function flattenSearchParams(sp: RawSearchParams): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(sp)) {
    if (v === undefined) continue
    out[k] = Array.isArray(v) ? (v[0] ?? '') : v
  }
  return out
}

export function parseSearchParams(sp: RawSearchParams): ParsedSearchParams {
  const parsed = SearchParamsSchema.safeParse(flattenSearchParams(sp))
  if (parsed.success) return parsed.data
  // Invalid values fall back to defaults rather than throwing — a malformed
  // filter should render an empty/default result, not a 500.
  return SearchParamsSchema.parse({})
}

export function genderCodeToDb(code: GenderCode): DbGender {
  return GENDER_CODE_TO_DB[code]
}

export function genderDbToCode(db: DbGender): GenderCode {
  return GENDER_DB_TO_CODE[db]
}

export const GENDER_LABEL: Record<GenderCode, string> = {
  M: 'Men',
  F: 'Women',
  U: 'Unisex',
}

export type SearchParamPatch = Partial<{
  q: string | null
  brand: string | null
  gender: GenderCode | null
  concentration: Concentration | null
  accord: string | null
  perfumer: string | null
  note: string | null
  rating_min: MinRating | null
  sort: SortKey | null
  page: number | null
}>

// Build a new query string from the current one plus a patch. Keys set to
// null or empty are removed. Page is dropped on any non-page patch so filter
// changes reset to page 1 implicitly.
export function buildSearchQuery(
  current: URLSearchParams | ReadonlyURLSearchParams | string,
  patch: SearchParamPatch,
): string {
  const next = new URLSearchParams(
    typeof current === 'string' ? current : current.toString(),
  )
  const onlyPageChanged =
    Object.keys(patch).length === 1 && 'page' in patch

  for (const [k, v] of Object.entries(patch)) {
    if (v === null || v === undefined || v === '') next.delete(k)
    else next.set(k, String(v))
  }

  if (!onlyPageChanged) next.delete('page')

  const str = next.toString()
  return str ? `?${str}` : ''
}

// Local alias — next/navigation exports this as a type-only structure.
type ReadonlyURLSearchParams = {
  toString(): string
}

export function countActiveFilters(p: ParsedSearchParams): number {
  let n = 0
  if (p.q) n++
  if (p.brand) n++
  if (p.gender) n++
  if (p.concentration) n++
  if (p.accord) n++
  if (p.perfumer) n++
  if (p.note) n++
  if (p.rating_min) n++
  return n
}
