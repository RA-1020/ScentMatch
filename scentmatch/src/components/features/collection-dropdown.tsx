'use client'

import { useState, useEffect, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Archive, Check, ChevronDown, Heart, Loader2, Plus, TestTube } from 'lucide-react'
import { toast } from 'sonner'

import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

type CollectionType = 'owned' | 'wishlist' | 'tried'

const OPTIONS = [
  { label: 'I Own This',     value: 'owned' as CollectionType,    icon: Archive  },
  { label: 'On My Wishlist', value: 'wishlist' as CollectionType, icon: Heart    },
  { label: "I've Tried It",  value: 'tried' as CollectionType,    icon: TestTube },
]

const TOAST_MESSAGES: Record<CollectionType, string> = {
  owned:    'Added to your collection',
  wishlist: 'Added to wishlist',
  tried:    'Marked as tried',
}

interface Props {
  fragranceId: string
}

export function CollectionDropdown({ fragranceId }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [currentType, setCurrentType] = useState<CollectionType | null>(null)
  const [collectionItemId, setCollectionItemId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function checkStatus() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setLoading(false); return }

      const res = await fetch(`/api/collections?fragrance_id=${fragranceId}`)
      if (res.ok) {
        const json = await res.json()
        const item = (json.data as { id: string; type: CollectionType }[] | undefined)?.[0] ?? null
        if (item) {
          setCurrentType(item.type)
          setCollectionItemId(item.id)
        }
      }
      setLoading(false)
    }
    checkStatus()
  }, [fragranceId])

  async function handleSelect(type: CollectionType) {
    if (isPending) return

    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      router.push(`/login?next=/fragrance/${fragranceId}`)
      return
    }

    if (currentType === type) {
      toast.info(`Already in your ${type} collection`)
      return
    }

    startTransition(async () => {
      let res: Response
      if (collectionItemId) {
        res = await fetch(`/api/collections/${collectionItemId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type }),
        })
      } else {
        res = await fetch('/api/collections', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fragrance_id: fragranceId, type }),
        })
      }

      if (res.ok) {
        const json = await res.json() as { data?: { id: string } }
        setCurrentType(type)
        if (!collectionItemId && json.data?.id) {
          setCollectionItemId(json.data.id)
        }
        toast.success(TOAST_MESSAGES[type])
      } else {
        const json = await res.json().catch(() => ({})) as { error?: string }
        if (res.status === 409) {
          toast.info(`Already in your ${type} collection`)
          setCurrentType(type)
        } else {
          toast.error(json.error ?? 'Failed to update collection')
        }
      }
    })
  }

  const currentOption = OPTIONS.find((o) => o.value === currentType)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          disabled={loading || isPending}
          className={cn(
            'gap-1.5',
            currentType
              ? 'border-gold-400/40 bg-gold-400/10 text-gold-300 hover:bg-gold-400/15 hover:text-gold-200'
              : 'border-plum-700 bg-transparent text-plum-300 hover:bg-plum-900 hover:text-plum-50',
          )}
        >
          {isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : currentOption ? (
            <currentOption.icon className="size-4" />
          ) : (
            <Plus className="size-4" />
          )}
          {currentType ? `In Collection · ${currentOption?.label}` : 'Add to Collection'}
          <ChevronDown className="size-3 opacity-60" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="min-w-44 border-plum-800 bg-plum-900"
      >
        {OPTIONS.map((opt) => {
          const Icon = opt.icon
          const isActive = currentType === opt.value
          return (
            <DropdownMenuItem
              key={opt.value}
              onClick={() => handleSelect(opt.value)}
              className={cn(
                'cursor-pointer gap-2 font-sans text-sm text-plum-200 focus:bg-plum-800 focus:text-plum-50',
                isActive && 'text-gold-300',
              )}
            >
              <Icon
                className={cn('size-4', isActive ? 'text-gold-400' : 'text-plum-400')}
              />
              {opt.label}
              {isActive && <Check className="ml-auto size-3 text-gold-400" />}
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
