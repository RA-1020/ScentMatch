'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { DupeVoteCreateSchema } from '@/lib/api/schemas'

export async function submitVote(
  dupePairId: string,
  accuracy: number,
  comment?: string,
  fragranceId?: string
): Promise<{ ok: true }> {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Must be signed in to vote')

  DupeVoteCreateSchema.parse({ dupe_pair_id: dupePairId, accuracy, comment })

  const { error } = await supabase
    .from('dupe_votes')
    .upsert(
      {
        dupe_pair_id: dupePairId,
        user_id: user.id,
        accuracy,
        comment: comment?.trim() || null,
      },
      { onConflict: 'dupe_pair_id,user_id' }
    )

  if (error) throw new Error(error.message)

  if (fragranceId) revalidatePath(`/fragrance/${fragranceId}`)
  revalidatePath('/compare')
  revalidatePath('/profile')

  return { ok: true }
}
