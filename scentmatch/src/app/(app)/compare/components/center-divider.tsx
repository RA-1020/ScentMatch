interface CenterDividerProps {
  similarity: number | null
}

export function CenterDivider({ similarity }: CenterDividerProps) {
  return (
    <div className="relative flex items-center justify-center md:h-full md:min-h-[400px] md:flex-col md:pt-20">
      {/* Horizontal line (mobile) */}
      <div
        aria-hidden
        className="absolute left-0 right-0 top-1/2 h-0.5 -translate-y-1/2 bg-gradient-to-r from-gold-400/0 via-gold-400/60 to-gold-400/0 md:hidden"
      />
      {/* Vertical line (desktop) */}
      <div
        aria-hidden
        className="absolute bottom-0 left-1/2 top-0 hidden w-0.5 -translate-x-1/2 bg-gradient-to-b from-gold-400/0 via-gold-400/60 to-gold-400/0 md:block"
      />

      {similarity != null ? (
        <div className="animate-gold-pulse relative z-10 flex h-[72px] w-[72px] flex-col items-center justify-center rounded-full border-2 border-gold-400 bg-plum-950">
          <span className="font-serif text-lg font-bold text-gold-400">
            {Math.min(99, Math.max(0, similarity))}%
          </span>
          <span className="mt-0.5 font-sans text-[8px] uppercase tracking-widest text-plum-300">
            Match
          </span>
        </div>
      ) : (
        <div className="relative z-10 flex h-[60px] w-[60px] items-center justify-center rounded-full border border-plum-400/40 bg-plum-950">
          <span className="font-serif text-sm italic text-plum-300">vs</span>
        </div>
      )}
    </div>
  )
}
