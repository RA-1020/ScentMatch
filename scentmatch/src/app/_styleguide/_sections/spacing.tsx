import { Section, SectionLabel } from "./_shared";

export default function SpacingSection() {
  return (
    <Section title="3 · Spacing &amp; Layout">
      <div className="space-y-8">
        <div>
          <SectionLabel>Spacing Scale</SectionLabel>
          <div className="mt-4 flex items-end gap-4 flex-wrap">
            {[
              [0, "0px"], [1, "4px"], [2, "8px"], [4, "16px"],
              [8, "32px"], [12, "48px"], [16, "64px"], [24, "96px"],
              [32, "128px"],
            ].map(([step, px]) => (
              <div key={step} className="flex flex-col items-center gap-1">
                <div
                  className="bg-gold-400/30 border border-gold-400/40 rounded"
                  style={{ width: `${Number(step) * 4 + 4}px`, height: "32px" }}
                />
                <span className="font-sans text-[10px] text-plum-400">{step}</span>
                <span className="font-sans text-[9px] text-plum-600">{px}</span>
              </div>
            ))}
          </div>
        </div>

        <div>
          <SectionLabel>Container Widths</SectionLabel>
          <div className="mt-4 space-y-2">
            {[
              ["max-w-sm", "384px", "Mobile modal"],
              ["max-w-2xl", "672px", "Narrow content"],
              ["max-w-4xl", "896px", "Article width"],
              ["max-w-6xl", "1152px", "Page max"],
              ["max-w-7xl", "1280px", "Wide page"],
            ].map(([cls, px, label]) => (
              <div key={cls} className="flex items-center gap-4">
                <span className="w-28 shrink-0 font-mono text-xs text-plum-400">{cls}</span>
                <div className={`h-6 rounded bg-plum-800 border border-white/8 ${cls}`} style={{ width: px }} />
                <span className="font-sans text-xs text-plum-500">{px} · {label}</span>
              </div>
            ))}
          </div>
        </div>

        <div>
          <SectionLabel>Grid — 4 Column Desktop</SectionLabel>
          <div className="mt-4 grid grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-20 rounded-xl border border-white/8 bg-plum-900 flex items-center justify-center">
                <span className="font-sans text-xs text-plum-500">col {i + 1}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Section>
  );
}
