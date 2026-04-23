import Link from 'next/link'
import { ChevronLeft, ChevronRight, MoreHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import {
  buildSearchQuery,
  type ParsedSearchParams,
} from '@/lib/utils/search-params'

export type SearchPaginationProps = {
  currentPage: number
  totalPages: number
  params: ParsedSearchParams
}

function buildHref(current: ParsedSearchParams, targetPage: number): string {
  // Start from a URLSearchParams built out of the current parsed state, then patch `page`.
  const base = new URLSearchParams()
  if (current.q) base.set('q', current.q)
  if (current.brand) base.set('brand', current.brand)
  if (current.gender) base.set('gender', current.gender)
  if (current.concentration) base.set('concentration', current.concentration)
  if (current.accord) base.set('accord', current.accord)
  if (current.sort !== 'relevance') base.set('sort', current.sort)
  const qs = buildSearchQuery(base, { page: targetPage === 1 ? null : targetPage })
  return `/search${qs}`
}

// Returns a compact page window: [1, "...", p-1, p, p+1, "...", last]
function pageWindow(current: number, total: number): (number | 'gap')[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }
  const items: (number | 'gap')[] = [1]
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)
  if (start > 2) items.push('gap')
  for (let p = start; p <= end; p++) items.push(p)
  if (end < total - 1) items.push('gap')
  items.push(total)
  return items
}

export function SearchPagination({
  currentPage,
  totalPages,
  params,
}: SearchPaginationProps) {
  if (totalPages <= 1) return null

  const hasPrev = currentPage > 1
  const hasNext = currentPage < totalPages
  const items = pageWindow(currentPage, totalPages)

  return (
    <nav
      role="navigation"
      aria-label="Search pagination"
      className="flex w-full items-center justify-center gap-1"
    >
      <PaginationButton
        href={buildHref(params, currentPage - 1)}
        disabled={!hasPrev}
        aria-label="Previous page"
      >
        <ChevronLeft className="h-4 w-4" />
        <span className="hidden sm:inline">Previous</span>
      </PaginationButton>

      {items.map((it, i) =>
        it === 'gap' ? (
          <span
            key={`gap-${i}`}
            aria-hidden
            className="flex h-8 w-8 items-center justify-center text-plum-400"
          >
            <MoreHorizontal className="h-4 w-4" />
          </span>
        ) : (
          <PaginationButton
            key={it}
            href={buildHref(params, it)}
            active={it === currentPage}
            aria-label={`Go to page ${it}`}
          >
            {it}
          </PaginationButton>
        ),
      )}

      <PaginationButton
        href={buildHref(params, currentPage + 1)}
        disabled={!hasNext}
        aria-label="Next page"
      >
        <span className="hidden sm:inline">Next</span>
        <ChevronRight className="h-4 w-4" />
      </PaginationButton>
    </nav>
  )
}

function PaginationButton({
  href,
  active,
  disabled,
  children,
  ...props
}: {
  href: string
  active?: boolean
  disabled?: boolean
  children: React.ReactNode
} & Omit<React.AriaAttributes, 'children'>) {
  if (disabled) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled
        className="text-plum-400"
        {...props}
      >
        {children}
      </Button>
    )
  }
  return (
    <Button
      asChild
      variant={active ? 'outline' : 'ghost'}
      size="sm"
      className={cn(
        active
          ? 'border-gold-400/40 bg-gold-400/10 text-gold-400'
          : 'text-plum-300 hover:text-plum-50',
      )}
    >
      <Link
        href={href}
        aria-current={active ? 'page' : undefined}
        scroll={false}
        {...props}
      >
        {children}
      </Link>
    </Button>
  )
}
