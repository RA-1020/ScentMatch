import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { DupePairCreateSchema } from '@/lib/api/schemas'
import { errorResponse } from '@/lib/api/utils'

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

    const parsed = DupePairCreateSchema.safeParse(body)
    if (!parsed.success) {
      const issues = parsed.error.issues.map(i => i.message).join('; ')
      return errorResponse(issues, 400)
    }

    const { original_id, dupe_id } = parsed.data

    // 3. Verify both fragrances exist (parallel)
    const [origResult, dupeResult] = await Promise.all([
      supabase.from('fragrances').select('id').eq('id', original_id).single(),
      supabase.from('fragrances').select('id').eq('id', dupe_id).single(),
    ])

    if (origResult.error || !origResult.data) {
      return errorResponse('Original fragrance not found', 404)
    }
    if (dupeResult.error || !dupeResult.data) {
      return errorResponse('Dupe fragrance not found', 404)
    }

    // 4. Insert — let DB constraints handle:
    //    - UNIQUE (original_id, dupe_id) → duplicate pair
    //    - Reverse-pair trigger → reverse already exists
    //    - RLS → submitted_by must equal auth.uid()
    const { data, error } = await supabase
      .from('dupe_pairs')
      .insert({
        original_id,
        dupe_id,
        submitted_by: user.id,
        // status defaults to 'pending'
        // algo_score stays NULL (trigger not built yet — Day 25)
      })
      .select('id, original_id, dupe_id, status, algo_score, created_at')
      .single()

    if (error) {
      // Parse known constraint violations for friendly errors
      if (error.code === '23505') {
        // Unique violation
        return errorResponse('This dupe pair already exists', 409)
      }
      if (error.message?.includes('Reverse dupe pair already exists')) {
        return errorResponse('The reverse dupe pair already exists. Vote on the existing pair instead.', 409)
      }
      console.error('POST /api/dupe-pairs insert error:', error)
      return errorResponse('Failed to create dupe pair', 500)
    }

    return Response.json({ data }, { status: 201 })

  } catch (err) {
    console.error('POST /api/dupe-pairs error:', err)
    return errorResponse('Internal server error', 500)
  }
}
