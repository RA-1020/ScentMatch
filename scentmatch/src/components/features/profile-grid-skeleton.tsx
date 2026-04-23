import { Skeleton } from '@/components/ui/skeleton'

export function ProfileGridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
      {Array.from({ length: 10 }).map((_, i) => (
        <div
          key={i}
          className="flex h-[220px] flex-col overflow-hidden rounded-xl border border-plum-800/40 bg-plum-900/40"
        >
          <Skeleton className="h-[132px] w-full rounded-none bg-plum-800/40" />
          <div className="flex flex-1 flex-col justify-center gap-1.5 px-3 py-2">
            <Skeleton className="h-3 w-3/4 bg-plum-800/40" />
            <Skeleton className="h-2.5 w-1/2 bg-plum-800/40" />
            <Skeleton className="h-2.5 w-2/5 bg-plum-800/40" />
          </div>
        </div>
      ))}
    </div>
  )
}
