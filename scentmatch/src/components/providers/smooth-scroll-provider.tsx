"use client";

import { ReactLenis, useLenis as useLenisFromReact } from "lenis/react";
import { useEffect, useState, type ReactNode } from "react";

export const useLenis = useLenisFromReact;

const MOBILE_BREAKPOINT = 768;

// cubic-bezier(0.22, 1, 0.36, 1) approximated as easeOutQuart — the luxury curve
const luxuryEase = (t: number) => 1 - Math.pow(1 - t, 4);

export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const check = () => setEnabled(window.innerWidth >= MOBILE_BREAKPOINT);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  if (!enabled) return <>{children}</>;

  return (
    <ReactLenis
      root
      options={{
        duration: 1.4,
        easing: luxuryEase,
        orientation: "vertical",
        smoothWheel: true,
      }}
    >
      {children}
    </ReactLenis>
  );
}
