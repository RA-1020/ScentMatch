import Link from 'next/link'
import { Search } from 'lucide-react'
import { UserNav } from '@/components/features/user-nav'

export function AppNav() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/8 bg-plum-950/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between px-6">
        <Link
          href="/"
          className="font-display text-xl text-plum-50 transition-colors hover:text-gold-400"
        >
          ScentMatch
        </Link>
        <nav className="flex items-center gap-5">
          <Link
            href="/search"
            className="flex items-center gap-1.5 font-sans text-sm text-plum-300 transition-colors hover:text-plum-50"
          >
            <Search className="h-3.5 w-3.5" />
            Search
          </Link>
          <UserNav />
        </nav>
      </div>
    </header>
  )
}
