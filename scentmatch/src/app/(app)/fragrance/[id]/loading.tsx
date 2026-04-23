import { Skeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <section className="grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <Skeleton className="aspect-[3/4] rounded-2xl bg-plum-900" />
        <div className="flex flex-col gap-4">
          <Skeleton className="h-4 w-32 bg-plum-900" />
          <Skeleton className="h-12 w-3/4 bg-plum-900" />
          <Skeleton className="h-4 w-full bg-plum-900" />
          <Skeleton className="h-4 w-5/6 bg-plum-900" />
          <div className="mt-4 flex gap-2">
            <Skeleton className="h-6 w-20 rounded-full bg-plum-900" />
            <Skeleton className="h-6 w-24 rounded-full bg-plum-900" />
            <Skeleton className="h-6 w-16 rounded-full bg-plum-900" />
          </div>
        </div>
      </section>

      <section className="mt-16 space-y-4">
        <Skeleton className="mx-auto h-10 w-48 bg-plum-900" />
        <Skeleton className="mx-auto h-10 w-64 bg-plum-900" />
        <Skeleton className="mx-auto h-10 w-80 bg-plum-900" />
      </section>

      <section className="mt-16 grid gap-6 md:grid-cols-2">
        <Skeleton className="h-48 rounded-2xl bg-plum-900" />
        <Skeleton className="h-48 rounded-2xl bg-plum-900" />
      </section>
    </main>
  )
}
