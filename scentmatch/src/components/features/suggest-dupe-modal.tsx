'use client'

import { useState, useEffect, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { X } from 'lucide-react'

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
  SheetTrigger,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { SearchAutocomplete } from '@/components/features/search-autocomplete'
import type { FragranceSearchResult } from '@/lib/api/schemas'

interface SuggestDupeModalProps {
  fragranceId: string
  fragranceName: string
  brandName: string
  trigger: ReactNode
}

export function SuggestDupeModal({
  fragranceId,
  fragranceName,
  brandName,
  trigger,
}: SuggestDupeModalProps) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState<FragranceSearchResult | null>(null)
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [isDesktop, setIsDesktop] = useState(true)

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)')
    setIsDesktop(mq.matches)
    const handler = (e: MediaQueryListEvent) => setIsDesktop(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  function handleClose() {
    setOpen(false)
    setSelected(null)
    setComment('')
  }

  async function handleSubmit() {
    if (!selected) return
    setSubmitting(true)
    try {
      const pairRes = await fetch('/api/dupe-pairs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ original_id: fragranceId, dupe_id: selected.id }),
      })
      const pairData = await pairRes.json()

      if (pairRes.status === 201) {
        if (comment.trim()) {
          await fetch('/api/dupe-votes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              dupe_pair_id: pairData.data?.id,
              accuracy: 8,
              comment: comment.trim(),
            }),
          })
        }
        toast.success("Submitted — it'll appear once it gets community votes.")
        router.refresh()
        handleClose()
      } else if (pairRes.status === 401) {
        toast.error('Please sign in to suggest a dupe.')
      } else if (pairRes.status === 409) {
        toast.error(pairData.error ?? 'This pair already exists — vote on the existing one instead.')
      } else if (pairRes.status === 422) {
        toast.error('Invalid selection.')
      } else {
        toast.error("Couldn't submit. Try again.")
      }
    } finally {
      setSubmitting(false)
    }
  }

  const title = (
    <>
      Suggest a dupe for{' '}
      <span className="text-gold-400">
        {brandName} {fragranceName}
      </span>
    </>
  )

  const body = (
    <div className="flex flex-col gap-4">
      {!selected ? (
        <SearchAutocomplete
          excludeId={fragranceId}
          variant="default"
          placeholder="Search for the dupe…"
          onSelect={(result) => setSelected(result)}
          autoFocus
        />
      ) : (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-plum-700/50 bg-plum-800/40 p-4">
          <div className="min-w-0">
            <p className="font-sans text-xs text-plum-400">{selected.brand_name}</p>
            <p className="truncate font-sans font-semibold text-plum-50">{selected.name}</p>
            {selected.concentration && (
              <span className="mt-1 inline-block rounded-full bg-plum-900/60 px-2.5 py-0.5 font-sans text-[11px] text-plum-400">
                {selected.concentration}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setSelected(null)}
            className="flex-shrink-0 rounded-full p-1 text-plum-400 transition-colors hover:text-plum-200"
            aria-label="Change selection"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <Textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        maxLength={500}
        placeholder="Why is this a good match? (optional)"
        disabled={!selected}
        className="min-h-[80px] resize-none border-plum-700/50 bg-plum-900/40 text-plum-100 placeholder:text-plum-500 disabled:opacity-40"
        rows={3}
      />
    </div>
  )

  const footer = (
    <>
      <Button
        variant="outline"
        onClick={handleClose}
        className="border-plum-700 text-plum-300 hover:text-plum-100"
      >
        Cancel
      </Button>
      <Button
        onClick={handleSubmit}
        disabled={!selected || submitting}
        className="border border-gold-400/20 bg-gold-400/10 text-gold-400 hover:bg-gold-400/20"
      >
        {submitting ? 'Submitting…' : 'Submit'}
      </Button>
    </>
  )

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={(v) => (v ? setOpen(true) : handleClose())}>
        <DialogTrigger asChild>{trigger}</DialogTrigger>
        <DialogContent
          className="border-plum-700/50 bg-plum-900 text-plum-50 sm:max-w-lg"
          showCloseButton={false}
        >
          <DialogHeader>
            <DialogTitle className="font-display text-xl text-plum-50">{title}</DialogTitle>
          </DialogHeader>
          {body}
          <DialogFooter className="border-plum-800 bg-plum-950/50">{footer}</DialogFooter>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Sheet open={open} onOpenChange={(v) => (v ? setOpen(true) : handleClose())}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent
        side="bottom"
        className="max-h-[90svh] overflow-y-auto rounded-t-2xl border-plum-700/50 bg-plum-900 px-6 pb-8 text-plum-50"
        showCloseButton={false}
      >
        <SheetHeader className="px-0">
          <SheetTitle className="text-left font-display text-xl text-plum-50">{title}</SheetTitle>
        </SheetHeader>
        <div className="mt-4">{body}</div>
        <SheetFooter className="mt-4 flex-row justify-end gap-2 px-0">{footer}</SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
