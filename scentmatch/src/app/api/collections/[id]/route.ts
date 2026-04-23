import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { CollectionUpdateSchema } from '@/lib/api/schemas'
import { errorResponse, uuidParam } from '@/lib/api/utils'

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    // 1. Validate UUID
    const uuidResult = uuidParam.safeParse(id)
    if (!uuidResult.success) return errorResponse('Invalid collection item ID', 400)

    // 2. Auth check
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return errorResponse('Authentication required', 401)

    // 3. Parse and validate body
    let body: unknown
    try {
      body = await request.json()
    } catch {
      return errorResponse('Invalid JSON body', 400)
    }

    const parsed = CollectionUpdateSchema.safeParse(body)
    if (!parsed.success) {
      const issues = parsed.error.issues.map(i => i.message).join('; ')
      return errorResponse(issues, 400)
    }

    // 4. Build update object — only include fields that were provided
    const updateData: Record<string, unknown> = {}
    if (parsed.data.type !== undefined) {
      updateData.type = parsed.data.type
    }
    if (parsed.data.personal_rating !== undefined) {
      // null = clear rating, number = set rating
      updateData.personal_rating = parsed.data.personal_rating
    }

    // 5. Update — RLS ensures ownership
    const { data, error } = await supabase
      .from('user_collections')
      .update(updateData)
      .eq('id', id)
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
        // Changing type created a duplicate: same fragrance already exists under new type
        return errorResponse(`This fragrance is already in your ${parsed.data.type} collection`, 409)
      }
      // .single() returns PGRST116 when 0 rows matched (item not found or not owned)
      if (error.code === 'PGRST116') {
        return errorResponse('Collection item not found', 404)
      }
      console.error('PATCH /api/collections/[id] error:', error)
      return errorResponse('Failed to update collection item', 500)
    }

    return Response.json({ data })

  } catch (err) {
    console.error('PATCH /api/collections/[id] error:', err)
    return errorResponse('Internal server error', 500)
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    // 1. Validate UUID
    const uuidResult = uuidParam.safeParse(id)
    if (!uuidResult.success) return errorResponse('Invalid collection item ID', 400)

    // 2. Auth check
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return errorResponse('Authentication required', 401)

    // 3. Delete — RLS ensures ownership
    const { data, error } = await supabase
      .from('user_collections')
      .delete()
      .eq('id', id)
      .select('id')
      .single()

    if (error) {
      // PGRST116 = .single() got 0 rows — not found or not owned
      if (error.code === 'PGRST116') {
        return errorResponse('Collection item not found', 404)
      }
      console.error('DELETE /api/collections/[id] error:', error)
      return errorResponse('Failed to delete collection item', 500)
    }

    return Response.json({ data: { id: data.id, deleted: true } })

  } catch (err) {
    console.error('DELETE /api/collections/[id] error:', err)
    return errorResponse('Internal server error', 500)
  }
}
