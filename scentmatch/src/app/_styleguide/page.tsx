import { notFound } from "next/navigation";
import dynamic from "next/dynamic";

const ColorsSection = dynamic(() => import("./_sections/colors"), { ssr: false });
const TypographySection = dynamic(() => import("./_sections/typography"), { ssr: false });
const SpacingSection = dynamic(() => import("./_sections/spacing"), { ssr: false });
const PrimitivesSection = dynamic(() => import("./_sections/primitives"), { ssr: false });
const CustomComponentsSection = dynamic(() => import("./_sections/custom-components"), { ssr: false });
const MotionSection = dynamic(() => import("./_sections/motion"), { ssr: false });

export default function StyleguidePage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-6xl px-8 py-16 space-y-24">

        <div className="border-b border-white/8 pb-8">
          <h1 className="font-display text-5xl text-plum-50">ScentMatch Design System</h1>
          <p className="mt-3 font-sans text-base text-plum-300">
            Phase 1 aesthetic lock · dev only · {new Date().toISOString().slice(0, 10)}
          </p>
        </div>

        <ColorsSection />
        <TypographySection />
        <SpacingSection />
        <PrimitivesSection />
        <CustomComponentsSection />
        <MotionSection />

      </div>
    </div>
  );
}
