'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { UserNav } from '@/components/features/user-nav'

export function HomeNav() {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 10)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'border-b border-white/8 bg-plum-950/90 backdrop-blur-md'
          : 'border-b border-transparent bg-transparent'
      }`}
    >
      <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between px-6">
        <Link
          href="/"
          className="font-display text-xl text-plum-50 transition-colors hover:text-gold-400"
        >
          ScentMatch
        </Link>
        <UserNav />
      </div>
    </header>
  )
}
