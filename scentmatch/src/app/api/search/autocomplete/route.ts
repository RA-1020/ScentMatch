import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { AutocompleteSchema } from '@/lib/api/schemas'
import { errorResponse } from '@/lib/api/utils'

export async function GET(request: NextRequest) {
  try {
    const raw = Object.fromEntries(request.nextUrl.searchParams.entries())
    const parsed = AutocompleteSchema.safeParse(raw)
    if (!parsed.success) return errorResponse('Search query is required (1-200 characters)', 400)

    const { q, exclude, limit } = parsed.data
    const trimmed = q.trim()
    if (!trimmed) return Response.json({ data: [] })

    const supabase = await createClient()
    const { data, error } = await supabase.rpc('search_fragrances_fuzzy', {
      search_term:  trimmed,
      result_limit: limit ?? 30,
      exclude_id:   exclude ?? null,
    })

    if (error) return errorResponse('Search failed', 500)

    return Response.json({ data: data ?? [] })

  } catch (err) {
    console.error('GET /api/search/autocomplete error:', err)
    return errorResponse('Internal server error', 500)
  }
}
