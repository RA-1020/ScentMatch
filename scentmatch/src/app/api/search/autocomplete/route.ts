import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { AutocompleteSchema } from '@/lib/api/schemas'
import { errorResponse, buildSearchPattern } from '@/lib/api/utils'

export async function GET(request: NextRequest) {
  try {
    // 1. Parse query params
    const raw = Object.fromEntries(request.nextUrl.searchParams.entries())
    const parsed = AutocompleteSchema.safeParse(raw)
    if (!parsed.success) return errorResponse('Search query is required (1-200 characters)', 400)

    const q = parsed.data.q.trim()
    if (!q) return Response.json({ data: [] })

    // 2. Supabase client
    const supabase = await createClient()
    const searchPattern = buildSearchPattern(q)

    // 3. Optional: First fetch if any brands match to allow searching fragrances by brand name
    const { data: matchedBrands } = await supabase
      .from('brands')
      .select('id')
      .ilike('name', searchPattern)
      .limit(20)

    const brandIds = matchedBrands?.map(b => b.id) || []
    let filterStr = `name.ilike.${searchPattern}`
    if (brandIds.length > 0) {
      filterStr = `${filterStr},brand_id.in.(${brandIds.join(',')})`
    }

    // 4. Query fragrances with OR
    const { data, error } = await supabase
      .from('fragrances')
      .select('id, name, brand:brands(name)')
      .or(filterStr)
      .order('name', { ascending: true })
      .limit(8)

    if (error) return errorResponse('Search failed', 500)

    // 4. Return results
    return Response.json({ data: data ?? [] })

  } catch (err) {
    console.error('GET /api/search/autocomplete error:', err)
    return errorResponse('Internal server error', 500)
  }
}
