'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { ArrowLeftRight, Loader2, Sparkles, Star, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

import { cn, formatDisplayName } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

export interface ProfileCardItem {
  id: string
  created_at: string
  fragrance: {
    id: string
    name: string
    concentration: string | null
    year_released: number | null
    avg_rating: number | null
    image_url: string | null
    brand: { id: string; name: string } | null
    accords: { id: string; name: string; color_hex: string | null }[]
  }
}

interface Props {
  item: ProfileCardItem
}

export function ProfileFragranceCard({ item }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [removed, setRemoved] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const { fragrance } = item

  function goToDetail() {
    router.push(`/fragrance/${fragrance.id}`)
  }

  function openConfirm(e: React.MouseEvent) {
    e.stopPropagation()
    setConfirmOpen(true)
  }

  function handleRemoveConfirmed() {
    startTransition(async () => {
      const res = await fetch(`/api/collections/${item.id}`, { method: 'DELETE' })
      if (res.ok) {
        setConfirmOpen(false)
        setRemoved(true)
        router.refresh()
        toast.success('Removed from collection', { duration: 2000 })
      } else {
        toast.error('Failed to remove')
      }
    })
  }

  function handleCompare(e: React.MouseEvent) {
    e.stopPropagation()
    router.push(`/compare?a=${fragrance.id}`)
  }

  if (removed) return null

  const displayName = formatDisplayName(fragrance.name)
  const brandName = fragrance.brand ? formatDisplayName(fragrance.brand.name) : ''
  const topAccords = fragrance.accords.slice(0, 3)

  return (
    <>
    <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
      <DialogContent
        showCloseButton={false}
        className="border-plum-800 bg-plum-950 text-plum-50 sm:max-w-sm"
        onClick={(e) => e.stopPropagation()}
      >
        <DialogHeader>
          <DialogTitle className="font-display text-lg text-plum-50">
            Remove from collection?
          </DialogTitle>
          <DialogDescription className="font-sans text-sm text-plum-400">
            Remove <span className="text-plum-200">{displayName}</span> from your collection?
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="border-plum-800/50 bg-plum-900/50">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setConfirmOpen(false)}
            className="border-plum-700 bg-transparent text-plum-300 hover:bg-plum-800 hover:text-plum-50"
          >
            Cancel
          </Button>
          <Button
            size="sm"
            onClick={handleRemoveConfirmed}
            disabled={isPending}
            className="bg-red-500 text-white hover:bg-red-600"
          >
            {isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Remove'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    <div
      role="button"
      tabIndex={0}
      onClick={goToDetail}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          goToDetail()
        }
      }}
      className={cn(
        'group relative flex h-[220px] cursor-pointer flex-col overflow-hidden rounded-xl border border-plum-800/40 bg-plum-900/40 transition-all duration-200',
        'hover:scale-[1.02] hover:border-plum-700/60 hover:shadow-[0_0_24px_oklch(0.81_0.18_90/0.10)]',
        isPending && 'pointer-events-none opacity-60'
      )}
    >
      {/* Image / placeholder area — ~60% */}
      <div className="relative flex h-[132px] w-full items-center justify-center bg-gradient-to-b from-plum-800/50 to-plum-900/60">
        {fragrance.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={fragrance.image_url}
            alt={displayName}
            className="h-full w-full object-contain p-4"
            loading="lazy"
          />
        ) : (
          <Sparkles className="h-10 w-10 text-plum-500" strokeWidth={1.2} />
        )}

        {/* Accord dots */}
        {topAccords.length > 0 && (
          <div className="absolute bottom-2 left-3 flex items-center gap-1.5">
            {topAccords.map((a) => (
              <span
                key={a.id}
                title={a.name}
                className="h-2 w-2 rounded-full ring-1 ring-black/30"
                style={{
                  backgroundColor: a.color_hex ?? 'oklch(0.55 0.12 310)',
                  opacity: 0.85,
                }}
              />
            ))}
          </div>
        )}

        {/* Hover action bar */}
        <div
          aria-hidden="true"
          className="absolute inset-x-2 bottom-2 flex translate-y-2 items-center justify-end gap-1.5 opacity-0 transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100"
        >
          <button
            type="button"
            tabIndex={-1}
            onClick={handleCompare}
            className="inline-flex items-center gap-1 rounded-md bg-plum-950/90 px-2 py-1 font-sans text-[11px] font-medium text-plum-200 backdrop-blur-sm transition-colors hover:bg-plum-800 hover:text-plum-50"
          >
            <ArrowLeftRight className="h-3 w-3" />
            Compare
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={openConfirm}
            disabled={isPending}
            className="inline-flex items-center gap-1 rounded-md bg-plum-950/90 px-2 py-1 font-sans text-[11px] font-medium text-plum-200 backdrop-blur-sm transition-colors hover:bg-red-500/80 hover:text-white"
          >
            <Trash2 className="h-3 w-3" />
            Remove
          </button>
        </div>
      </div>

      {/* Info block */}
      <div className="flex flex-1 flex-col justify-center gap-0.5 px-3 py-2">
        <p className="truncate font-sans text-sm font-semibold text-plum-50">
          {displayName}
        </p>
        <p className="truncate font-sans text-xs text-plum-400">
          {brandName}
          {fragrance.concentration && (
            <>
              {' '}
              <span className="text-plum-600">·</span>{' '}
              <span className="text-plum-300">{fragrance.concentration}</span>
            </>
          )}
        </p>
        {(fragrance.avg_rating != null || fragrance.year_released != null) && (
          <p className="mt-0.5 flex items-center gap-1.5 font-sans text-[11px] text-plum-400">
            {fragrance.avg_rating != null && (
              <span className="inline-flex items-center gap-0.5 text-gold-400">
                <Star className="h-3 w-3 fill-current" />
                {fragrance.avg_rating.toFixed(1)}
              </span>
            )}
            {fragrance.avg_rating != null && fragrance.year_released != null && (
              <span className="text-plum-700">·</span>
            )}
            {fragrance.year_released != null && (
              <span>{fragrance.year_released}</span>
            )}
          </p>
        )}
      </div>
    </div>
    </>
  )
}
