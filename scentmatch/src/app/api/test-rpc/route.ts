import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('find_dupes', {
    p_target_id: 'b6e60d70-6727-49c6-897b-e18f1cb11693',
    p_min_shared: 2,
    p_max_results: 5,
  })
  return NextResponse.json({ data, error })
}
