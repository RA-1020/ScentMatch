export function ZeroNoteFallback() {
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <svg
        viewBox="0 0 120 80"
        className="h-20 w-30"
        fill="none"
        stroke="var(--color-plum-600)"
        strokeWidth={1.5}
        strokeLinecap="round"
        aria-hidden
      >
        <path d="M10 20 C 35 5, 85 5, 110 20" />
        <path d="M10 40 C 35 25, 85 25, 110 40" />
        <path d="M10 60 C 35 45, 85 45, 110 60" />
        <path d="M10 75 C 35 65, 85 65, 110 75" />
      </svg>
      <h3 className="font-display text-2xl text-plum-200">
        Defined by its accord profile
      </h3>
      <p className="font-serif text-base italic text-plum-400">
        Note breakdown isn&apos;t available yet. The accords below tell the story.
      </p>
    </div>
  )
}
