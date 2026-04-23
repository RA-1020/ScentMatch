import { Skeleton } from '@/components/ui/skeleton'

export default function SearchLoading() {
  return (
    <main className="mx-auto max-w-7xl px-6 py-12">
      <div className="mb-10 flex items-end justify-between">
        <Skeleton className="h-12 w-40 bg-plum-900" />
        <Skeleton className="h-9 w-32 bg-plum-900 lg:hidden" />
      </div>
      <div className="flex gap-10">
        <aside className="hidden w-64 shrink-0 flex-col gap-6 lg:flex">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex flex-col gap-2">
              <Skeleton className="h-3 w-20 bg-plum-900" />
              <Skeleton className="h-10 w-full bg-plum-900" />
            </div>
          ))}
        </aside>
        <section className="flex-1">
          <Skeleton className="mb-6 h-6 w-48 bg-plum-900" />
          <div className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 12 }).map((_, i) => (
              <Skeleton key={i} className="h-44 w-full bg-plum-900" />
            ))}
          </div>
        </section>
      </div>
    </main>
  )
}
