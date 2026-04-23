import { Section, SectionLabel } from "./_shared";

const plumStops = [
  { stop: 50, oklch: "oklch(0.97 0.01 325)" },
  { stop: 100, oklch: "oklch(0.93 0.03 325)" },
  { stop: 200, oklch: "oklch(0.86 0.05 325)" },
  { stop: 300, oklch: "oklch(0.73 0.09 325)" },
  { stop: 400, oklch: "oklch(0.58 0.13 325)" },
  { stop: 500, oklch: "oklch(0.47 0.15 325)" },
  { stop: 600, oklch: "oklch(0.38 0.14 325)" },
  { stop: 700, oklch: "oklch(0.30 0.13 325)" },
  { stop: 800, oklch: "oklch(0.25 0.11 330)" },
  { stop: 900, oklch: "oklch(0.20 0.09 330)" },
  { stop: 950, oklch: "oklch(0.13 0.07 330)" },
];

const goldStops = [
  { stop: 50, oklch: "oklch(0.98 0.03 95)" },
  { stop: 100, oklch: "oklch(0.95 0.06 95)" },
  { stop: 200, oklch: "oklch(0.90 0.11 95)" },
  { stop: 300, oklch: "oklch(0.84 0.15 90)" },
  { stop: 400, oklch: "oklch(0.81 0.18 90)" },
  { stop: 500, oklch: "oklch(0.73 0.16 85)" },
  { stop: 600, oklch: "oklch(0.61 0.13 85)" },
  { stop: 700, oklch: "oklch(0.50 0.10 85)" },
  { stop: 800, oklch: "oklch(0.40 0.08 85)" },
  { stop: 900, oklch: "oklch(0.30 0.06 85)" },
  { stop: 950, oklch: "oklch(0.20 0.04 85)" },
];

const semanticColors = [
  { name: "background", cssVar: "--color-background", label: "plum-950" },
  { name: "foreground", cssVar: "--color-foreground", label: "warm white" },
  { name: "card", cssVar: "--color-card", label: "plum-900" },
  { name: "primary", cssVar: "--color-primary", label: "gold-400" },
  { name: "secondary", cssVar: "--color-secondary", label: "plum-800" },
  { name: "muted", cssVar: "--color-muted", label: "plum-900 (surface)" },
  { name: "border", cssVar: "--color-border", label: "white/8" },
  { name: "destructive", cssVar: "--color-destructive", label: "red oklch" },
];

export default function ColorsSection() {
  return (
    <Section title="1 · Color Palette">
      <div className="space-y-8">
        <div>
          <SectionLabel>Plum</SectionLabel>
          <div className="mt-3 grid grid-cols-11 gap-2">
            {plumStops.map(({ stop, oklch }) => (
              <div key={stop} className="space-y-1.5">
                <div
                  className="h-20 w-full rounded-xl border border-white/5"
                  style={{ background: oklch }}
                />
                <p className="font-sans text-[10px] font-medium text-plum-300">plum-{stop}</p>
                <p className="font-sans text-[9px] text-plum-500 leading-tight break-all">{oklch}</p>
              </div>
            ))}
          </div>
        </div>

        <div>
          <SectionLabel>Gold</SectionLabel>
          <div className="mt-3 grid grid-cols-11 gap-2">
            {goldStops.map(({ stop, oklch }) => (
              <div key={stop} className="space-y-1.5">
                <div
                  className="h-20 w-full rounded-xl border border-white/5"
                  style={{ background: oklch }}
                />
                <p className="font-sans text-[10px] font-medium text-plum-300">gold-{stop}</p>
                <p className="font-sans text-[9px] text-plum-500 leading-tight break-all">{oklch}</p>
              </div>
            ))}
          </div>
        </div>

        <div>
          <SectionLabel>Semantic Tokens</SectionLabel>
          <div className="mt-3 grid grid-cols-4 gap-3">
            {semanticColors.map(({ name, cssVar, label }) => (
              <div key={name} className="space-y-1.5">
                <div
                  className="h-16 w-full rounded-xl border border-white/8"
                  style={{ background: `var(${cssVar})` }}
                />
                <p className="font-sans text-xs font-medium text-plum-200">{name}</p>
                <p className="font-sans text-[10px] text-plum-500">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Section>
  );
}
