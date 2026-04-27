import { AppNav } from '@/components/layout/nav'

// The (app) route group is the authenticated app shell, but most routes inside
// are public (browse, search, fragrance detail, compare). Per-page guards
// protect the routes that actually require login (/profile, /collections).
// middleware.ts handles session cookie refresh and the protected-prefix redirect
// when middleware is invoked. RLS protects writes regardless.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AppNav />
      <div>{children}</div>
    </>
  )
}
