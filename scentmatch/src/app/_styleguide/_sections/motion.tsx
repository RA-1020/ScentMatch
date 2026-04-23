import { MotionShowcase } from "../_motion-showcase";
import { Section } from "./_shared";

export default function MotionSection() {
  return (
    <Section title="6 · Motion Showcase">
      <div className="space-y-4">
        <p className="font-sans text-sm text-plum-400">
          All animations use ease-luxury{" "}
          <code className="rounded bg-plum-800 px-1.5 py-0.5 font-mono text-xs text-plum-200">
            cubic-bezier(0.22, 1, 0.36, 1)
          </code>{" "}
          or spring{" "}
          <code className="rounded bg-plum-800 px-1.5 py-0.5 font-mono text-xs text-plum-200">
            stiffness:200 damping:30 mass:1
          </code>
        </p>
        <MotionShowcase />
      </div>
    </Section>
  );
}
