import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { DupeVoteCreateSchema } from '@/lib/api/schemas'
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

    const parsed = DupeVoteCreateSchema.safeParse(body)
    if (!parsed.success) {
      const issues = parsed.error.issues.map(i => i.message).join('; ')
      return errorResponse(issues, 400)
    }

    const { dupe_pair_id, accuracy, comment } = parsed.data

    // 3. Verify dupe pair exists
    const { data: pair, error: pairError } = await supabase
      .from('dupe_pairs')
      .select('id')
      .eq('id', dupe_pair_id)
      .single()

    if (pairError || !pair) {
      return errorResponse('Dupe pair not found', 404)
    }

    // 4. Insert — let DB constraints handle:
    //    - UNIQUE (dupe_pair_id, user_id) → already voted
    //    - CHECK accuracy BETWEEN 1 AND 10
    //    - RLS → user_id must equal auth.uid()
    const { data, error } = await supabase
      .from('dupe_votes')
      .insert({
        dupe_pair_id,
        user_id: user.id,
        accuracy,
        comment: comment ?? null,
      })
      .select('id, dupe_pair_id, accuracy, comment, created_at')
      .single()

    if (error) {
      if (error.code === '23505') {
        return errorResponse('You have already voted on this dupe pair', 409)
      }
      console.error('POST /api/dupe-votes insert error:', error)
      return errorResponse('Failed to create vote', 500)
    }

    return Response.json({ data }, { status: 201 })

  } catch (err) {
    console.error('POST /api/dupe-votes error:', err)
    return errorResponse('Internal server error', 500)
  }
}
