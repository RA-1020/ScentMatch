'use client'

import { cn } from '@/lib/utils'
import { useNoteHover } from './hover-context'

type Note = { id: string; name: string }

interface NotePillsProps {
  notes: Note[]
  sharedNoteNames: string[]
}

export function NotePills({ notes, sharedNoteNames }: NotePillsProps) {
  const sharedSet = new Set(sharedNoteNames)
  const { hovered, setHovered } = useNoteHover()

  return (
    <div className="flex flex-wrap gap-1.5">
      {notes.map((n) => {
        const key = n.name.toLowerCase()
        const shared = sharedSet.has(key)
        const isHovered = shared && hovered === key
        return (
          <span
            key={n.id}
            onMouseEnter={() => shared && setHovered(key)}
            onMouseLeave={() => shared && setHovered(null)}
            className={cn(
              'inline-flex cursor-default rounded-full border px-3 py-1 font-sans text-xs transition-all duration-150',
              shared
                ? 'border-gold-400/30 bg-gold-400/10 text-gold-300'
                : 'border-plum-700/40 bg-plum-800/40 text-plum-200',
              isHovered &&
                'scale-105 border-gold-400/70 bg-gold-400/25 text-gold-200 shadow-[0_0_12px_oklch(0.81_0.18_90/0.35)]'
            )}
          >
            {n.name}
          </span>
        )
      })}
    </div>
  )
}
