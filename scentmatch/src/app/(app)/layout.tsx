import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { AppNav } from '@/components/layout/nav'

// Auth guard for the (app) route group.
//
// Route protection normally lives in middleware.ts, but Next.js 16.2.3 has a
// dev-mode bug where middleware is never invoked (manifest not populated in
// either Turbopack or webpack mode). Guarding at the layout level works in
// both dev and prod and doesn't depend on middleware at all. middleware.ts is
// still wired up for session cookie refresh.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  return (
    <>
      <AppNav />
      <div>{children}</div>
    </>
  )
}
