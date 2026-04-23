import { Section, SectionLabel, TypographySpec } from "./_shared";

export default function TypographySection() {
  return (
    <Section title="2 · Typography">
      <div className="space-y-10">
        <div className="space-y-4">
          <SectionLabel>Clash Display Variable — Display &amp; Headlines</SectionLabel>
          <div className="space-y-3">
            <TypographySpec size="clamp(2.8rem,…,4.58rem)" weight="700" cls="font-display">
              <span className="font-display font-bold" style={{ fontSize: "clamp(2.8rem, 1.85rem + 4.5vw, 4.58rem)" }}>
                The Art of Scent
              </span>
            </TypographySpec>
            <TypographySpec size="clamp(1.94rem,…,2.93rem)" weight="600" cls="font-display">
              <span className="font-display text-headline font-semibold">
                Fragrance Discovery, Redefined
              </span>
            </TypographySpec>
            <TypographySpec size="clamp(1.35rem,…,1.88rem)" weight="500" cls="font-display">
              <span className="font-display text-title font-medium">
                Find your perfect dupe
              </span>
            </TypographySpec>
            <TypographySpec size="1.25rem / 20px" weight="400" cls="font-display text-xl">
              <span className="font-display text-xl">Section heading</span>
            </TypographySpec>
          </div>
        </div>

        <div className="space-y-3">
          <SectionLabel>Satoshi Variable — Body &amp; UI</SectionLabel>
          <div className="space-y-2">
            {[
              { weight: "600", cls: "font-semibold", sample: "Fragrance name label" },
              { weight: "500", cls: "font-medium", sample: "Navigation item · Button text · Badge" },
              { weight: "400", cls: "font-normal", sample: "Body copy. Bergamot, vetiver and white musk settle into warm sandalwood." },
            ].map(({ weight, cls, sample }) => (
              <div key={weight} className="flex items-baseline gap-6">
                <span className="w-16 shrink-0 font-sans text-xs text-plum-500">{weight}</span>
                <span className={`font-sans text-base text-plum-50 ${cls}`}>{sample}</span>
              </div>
            ))}
            <div className="mt-3 grid grid-cols-4 gap-4">
              {[["text-xs", "12px"], ["text-sm", "14px"], ["text-base", "16px"], ["text-lg", "18px"]].map(([cls, px]) => (
                <div key={cls} className="space-y-1">
                  <span className={`font-sans text-plum-100 ${cls}`}>Satoshi</span>
                  <p className="font-sans text-[10px] text-plum-500">{cls} · {px}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <SectionLabel>Playfair Display — Editorial &amp; Descriptions</SectionLabel>
          <div className="space-y-2">
            <p className="font-serif text-xl text-plum-100">
              &ldquo;A stroll through a cedar forest at dusk, long after the rain.&rdquo;
            </p>
            <p className="font-serif text-base italic text-plum-300">
              Top notes of bergamot and pink pepper
            </p>
            <p className="font-serif text-sm text-plum-400">
              Editorial caption · fragrance family description · poetic subhead
            </p>
          </div>
        </div>
      </div>
    </Section>
  );
}
