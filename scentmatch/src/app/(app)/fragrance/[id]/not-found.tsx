import { SearchX } from 'lucide-react'
import { EmptyState } from '@/components/features/empty-state'

export default function NotFound() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <EmptyState
        icon={SearchX}
        heading="Fragrance not found"
        body="We couldn't find that fragrance. It may have been removed, or the link may be incorrect."
        ctaText="Back to home"
        ctaHref="/"
      />
    </main>
  )
}
