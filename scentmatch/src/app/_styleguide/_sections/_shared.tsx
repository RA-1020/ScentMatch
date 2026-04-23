export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-8">
      <h2 className="font-display text-3xl text-plum-50 border-b border-white/8 pb-4">{title}</h2>
      {children}
    </section>
  );
}

export function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="font-sans text-xs font-medium uppercase tracking-widest text-plum-500">
      {children}
    </p>
  );
}

export function TypographySpec({
  size,
  weight,
  cls,
  children,
}: {
  size: string;
  weight: string;
  cls: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-baseline gap-6">
      <div className="w-48 shrink-0 space-y-0.5">
        <p className="font-mono text-[10px] text-plum-500">{cls}</p>
        <p className="font-mono text-[10px] text-plum-600">{size} · {weight}</p>
      </div>
      <div className="text-plum-50">{children}</div>
    </div>
  );
}
