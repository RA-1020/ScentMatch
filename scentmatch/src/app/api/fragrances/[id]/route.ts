import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { errorResponse, uuidParam } from '@/lib/api/utils'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 1. Await params — Next.js 16 requirement for route handlers
    const { id } = await params

    // 2. Validate UUID
    const uuidResult = uuidParam.safeParse(id)
    if (!uuidResult.success) return errorResponse('Invalid fragrance ID', 400)

    // 3. Create Supabase client
    const supabase = await createClient()

    // 4. Single query with nested selects — ALL relations in one round trip
    const { data, error } = await supabase
      .from('fragrances')
      .select(`
        *,
        brand:brands(id, name, type, country),
        fragrance_notes(
          layer,
          note:notes(id, name, canonical_name)
        ),
        fragrance_accords(
          strength,
          accord:accords(id, name, color_hex)
        ),
        fragrance_seasons(
          season:seasons(id, name)
        ),
        fragrance_occasions(
          occasion:occasions(id, name)
        ),
        fragrance_perfumers(
          perfumer:perfumers(id, name)
        ),
        price_listings(
          id, price, currency, size_ml, last_updated,
          retailer:retailers(id, name, url)
        )
      `)
      .eq('id', id)
      .order('price', { referencedTable: 'price_listings', ascending: true })
      .single()

    // 5. Handle not found
    if (error || !data) return errorResponse('Fragrance not found', 404)

    // 6. Return full fragrance object
    return Response.json({ data })

  } catch (err) {
    console.error('GET /api/fragrances/[id] error:', err)
    return errorResponse('Internal server error', 500)
  }
}
