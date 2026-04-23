import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { FragranceListSchema } from '@/lib/api/schemas'
import { errorResponse, escapeIlike } from '@/lib/api/utils'

type SortKey = 'name_asc' | 'name_desc' | 'year_desc' | 'year_asc' | 'rating_desc'

type SortConfig = {
  column: 'name' | 'year_released' | 'avg_rating'
  ascending: boolean
  nullsFirst: boolean
}

const SORT_CONFIG: Record<SortKey, SortConfig> = {
  name_asc:    { column: 'name',          ascending: true,  nullsFirst: false },
  name_desc:   { column: 'name',          ascending: false, nullsFirst: false },
  year_desc:   { column: 'year_released', ascending: false, nullsFirst: false },
  year_asc:    { column: 'year_released', ascending: true,  nullsFirst: false },
  rating_desc: { column: 'avg_rating',    ascending: false, nullsFirst: false },
}

// Columns that can be NULL — ascending cursors need a third disjunct to reach the NULL tail.
const NULLABLE_COLUMNS = new Set(['year_released', 'avg_rating'])

type Cursor = {
  v: string | number | null
  id: string
}

function decodeCursor(raw: string): Cursor | null {
  try {
    const decoded = JSON.parse(atob(raw)) as unknown
    if (typeof decoded !== 'object' || decoded === null) return null
    const obj = decoded as Record<string, unknown>
    if (typeof obj.id !== 'string') return null
    const v = obj.v
    if (v !== null && typeof v !== 'string' && typeof v !== 'number') return null
    return { v, id: obj.id }
  } catch {
    return null
  }
}

// PostgREST .or() filter uses ',' and '()' as delimiters.
// Values embedded in the filter string must have those chars URL-escaped.
function escapeOrValue(value: string): string {
  return value
    .replace(/,/g, '%2C')
    .replace(/\(/g, '%28')
    .replace(/\)/g, '%29')
}

export async function GET(request: NextRequest) {
  try {
  // 1. Parse & validate query params
  const raw = Object.fromEntries(request.nextUrl.searchParams.entries())
  const parsed = FragranceListSchema.safeParse(raw)

  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`)
      .join('; ')
    return errorResponse(`Invalid query parameters: ${issues}`, 400)
  }

  const { q, brand, gender, concentration, sort, limit, cursor } = parsed.data

  // 2. Supabase client
  const supabase = await createClient()

  // 3. Count strategy: exact only when a WHERE clause is active
  const hasFilters = Boolean(q || brand || gender || concentration)
  const countMode = hasFilters ? 'exact' : 'estimated'

  // 4. Build base query
  let query = supabase
    .from('fragrances')
    .select(
      'id, name, concentration, gender, year_released, avg_rating, rating_count, image_url, brand:brands(id, name, type)',
      { count: countMode }
    )

  // 5. Apply filters
  if (q) query = query.ilike('name', `%${escapeIlike(q)}%`)
  if (brand) query = query.eq('brand_id', brand)
  if (gender) query = query.eq('gender', gender)
  if (concentration) query = query.eq('concentration', concentration)

  // 6. Sort config
  const { column, ascending, nullsFirst } = SORT_CONFIG[sort as SortKey]

  // 7. Cursor-based keyset pagination
  if (cursor) {
    const decoded = decodeCursor(cursor)
    if (!decoded) return errorResponse('Invalid cursor', 400)

    const { v, id } = decoded
    const valueOp = ascending ? 'gt' : 'lt'
    const idOp = ascending ? 'gt' : 'lt'

    if (v === null) {
      // Already in the NULL tail of the result set (nullsFirst: false).
      // Continue within NULL rows, tiebroken by id.
      query = query.or(`and(${column}.is.null,id.${idOp}.${id})`)
    } else {
      const vStr = typeof v === 'string' ? escapeOrValue(v) : String(v)
      const nullTail =
        ascending && NULLABLE_COLUMNS.has(column) ? `,${column}.is.null` : ''
      query = query.or(
        `${column}.${valueOp}.${vStr},and(${column}.eq.${vStr},id.${idOp}.${id})${nullTail}`
      )
    }
  }

  // 8. Sort: primary column + id tiebreaker (same direction)
  query = query
    .order(column, { ascending, nullsFirst })
    .order('id', { ascending })
    .limit(limit + 1)

  // 9. Execute
  const { data, error, count } = await query

  if (error) {
    return errorResponse(error.message, 500)
  }

  // 10. Slice & build next cursor
  const rows = data ?? []
  const hasMore = rows.length > limit
  const items = hasMore ? rows.slice(0, limit) : rows

  let nextCursor: string | null = null
  if (hasMore && items.length > 0) {
    const last = items[items.length - 1] as Record<string, unknown>
    const lastVal = last[column]
    const cursorObj: Cursor = {
      v:
        lastVal === null || lastVal === undefined
          ? null
          : (lastVal as string | number),
      id: last.id as string,
    }
    nextCursor = btoa(JSON.stringify(cursorObj))
  }

  return Response.json({
    data: items,
    hasMore,
    totalEstimate: count ?? null,
    cursor: nextCursor,
  })
  } catch (err) {
    console.error('GET /api/fragrances error:', err)
    return errorResponse('Internal server error', 500)
  }
}
