import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { CollectionFilterSchema, CollectionCreateSchema } from '@/lib/api/schemas'
import { errorResponse } from '@/lib/api/utils'

export async function GET(request: NextRequest) {
  try {
    // 1. Auth check — ALL collection endpoints require auth
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return errorResponse('Authentication required', 401)

    // 2. Parse optional type filter
    const raw = Object.fromEntries(request.nextUrl.searchParams.entries())
    const parsed = CollectionFilterSchema.safeParse(raw)
    if (!parsed.success) {
      return errorResponse('Invalid filter: type must be owned, wishlist, or tried', 400)
    }

    const { type, fragrance_id } = parsed.data

    // 3. Query — RLS ensures only own items returned
    let query = supabase
      .from('user_collections')
      .select(`
        id,
        type,
        personal_rating,
        created_at,
        fragrance:fragrances(
          id, name, concentration, gender, avg_rating, image_url,
          brand:brands(id, name, type)
        )
      `)
      .order('created_at', { ascending: false })

    if (type) {
      query = query.eq('type', type)
    }
    if (fragrance_id) {
      query = query.eq('fragrance_id', fragrance_id)
    }

    const { data, error } = await query

    if (error) {
      console.error('GET /api/collections error:', error)
      return errorResponse('Failed to fetch collections', 500)
    }

    return Response.json({ data: data ?? [] })

  } catch (err) {
    console.error('GET /api/collections error:', err)
    return errorResponse('Internal server error', 500)
  }
}

export async function POST(request: NextRequest) {
  try {
    // 1. Auth check
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return errorResponse('Authentication required', 401)

    // 2. Parse and validate body
    let body: unknown
    try {
      body = await request.json()
    } catch {
      return errorResponse('Invalid JSON body', 400)
    }

    const parsed = CollectionCreateSchema.safeParse(body)
    if (!parsed.success) {
      const issues = parsed.error.issues.map(i => i.message).join('; ')
      return errorResponse(issues, 400)
    }

    const { fragrance_id, type, personal_rating } = parsed.data

    // 3. Verify fragrance exists
    const { data: fragrance, error: fragError } = await supabase
      .from('fragrances')
      .select('id')
      .eq('id', fragrance_id)
      .single()

    if (fragError || !fragrance) {
      return errorResponse('Fragrance not found', 404)
    }

    // 4. Insert — let DB constraints handle:
    //    - UNIQUE (user_id, fragrance_id, type) → already in collection
    //    - CHECK personal_rating BETWEEN 1 AND 10
    //    - RLS → user_id must equal auth.uid()
    const { data, error } = await supabase
      .from('user_collections')
      .insert({
        user_id: user.id,
        fragrance_id,
        type,
        personal_rating: personal_rating ?? null,
      })
      .select(`
        id, type, personal_rating, created_at,
        fragrance:fragrances(
          id, name, concentration, gender, avg_rating, image_url,
          brand:brands(id, name, type)
        )
      `)
      .single()

    if (error) {
      if (error.code === '23505') {
        return errorResponse(`This fragrance is already in your ${type} collection`, 409)
      }
      console.error('POST /api/collections insert error:', error)
      return errorResponse('Failed to add to collection', 500)
    }

    return Response.json({ data }, { status: 201 })

  } catch (err) {
    console.error('POST /api/collections error:', err)
    return errorResponse('Internal server error', 500)
  }
}
