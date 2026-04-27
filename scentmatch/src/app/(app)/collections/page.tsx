import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export default async function CollectionsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login?next=/collections')

  return <h1>My Collections</h1>
}
