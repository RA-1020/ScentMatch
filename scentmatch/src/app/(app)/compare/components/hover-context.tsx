'use client'

import { createContext, useContext, useState, type ReactNode } from 'react'

type Ctx = {
  hovered: string | null
  setHovered: (k: string | null) => void
}

const HoverCtx = createContext<Ctx>({ hovered: null, setHovered: () => {} })

export function NoteHoverProvider({ children }: { children: ReactNode }) {
  const [hovered, setHovered] = useState<string | null>(null)
  return (
    <HoverCtx.Provider value={{ hovered, setHovered }}>
      {children}
    </HoverCtx.Provider>
  )
}

export function useNoteHover() {
  return useContext(HoverCtx)
}
