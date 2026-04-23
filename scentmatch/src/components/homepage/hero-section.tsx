"use client";

import { useRef, type MouseEvent } from "react";
import { useRouter } from "next/navigation";
import { motion, useScroll, useTransform } from "motion/react";
import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";

import { SearchAutocomplete } from "@/components/features/search-autocomplete";

gsap.registerPlugin(SplitText, useGSAP);

const LUX_EASE = [0.22, 1, 0.36, 1] as const;

const PILLS = [
  { label: "Trending", href: "#trending" },
  { label: "Budget Finds", href: "#budget" },
  { label: "By Accord", href: "#accords" },
] as const;

export default function HeroSection() {
  const router = useRouter();
  const headlineRef = useRef<HTMLHeadingElement>(null);

  const { scrollY } = useScroll();
  const bgY = useTransform(scrollY, [0, 1000], [0, 600]);
  const bgOpacity = useTransform(scrollY, [0, 600], [1, 0]);

  useGSAP(
    () => {
      if (!headlineRef.current) return;
      const split = new SplitText(headlineRef.current, { type: "chars" });
      gsap.set(split.chars, { opacity: 0, yPercent: 60 });
      gsap.to(split.chars, {
        opacity: 1,
        yPercent: 0,
        duration: 0.7,
        stagger: 0.04,
        ease: "power3.out",
        delay: 0.2,
      });
      return () => split.revert();
    },
    { scope: headlineRef },
  );

  const onPillClick = (href: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    const el = document.querySelector(href);
    if (el) {
      e.preventDefault();
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <section className="relative flex min-h-svh w-full items-center justify-center overflow-hidden">
      <motion.div
        aria-hidden
        style={{ y: bgY, opacity: bgOpacity, willChange: "transform, opacity" }}
        className="absolute inset-0 bg-plum-950"
      >
        <div className="aurora-bg absolute inset-0" />
        <div className="noise-overlay absolute inset-0" />
      </motion.div>

      <div className="relative z-10 mx-auto w-full max-w-[1280px] px-6">
        <div className="flex flex-col items-center gap-6 text-center">
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: LUX_EASE }}
            className="font-sans text-xs font-semibold uppercase text-plum-300"
            style={{ letterSpacing: "0.2em" }}
          >
            The Fragrance Dupe Database
          </motion.p>

          <h1
            ref={headlineRef}
            className="font-display font-normal text-foreground"
            style={{
              fontSize: "clamp(2.5rem, 7vw, 6rem)",
              letterSpacing: "-0.02em",
              lineHeight: "0.95",
            }}
          >
            Find what you love for less.
          </h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.8, ease: LUX_EASE }}
            className="mx-auto max-w-[560px] font-serif text-xl italic text-plum-300"
          >
            69,946 fragrances. 1,842 notes. Algorithmically matched, community-verified dupes.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 200, damping: 30, mass: 1, delay: 1.2 }}
            className="relative w-full max-w-[560px]"
          >
            <SearchAutocomplete
              variant="hero"
              placeholder="Search fragrances..."
              className="max-w-full [&_[cmdk-input-wrapper]]:h-[58px] [&_[cmdk-input]]:text-base shadow-2xl"
            />
          </motion.div>

          <motion.div
            initial="hidden"
            animate="visible"
            variants={{
              hidden: {},
              visible: { transition: { staggerChildren: 0.08, delayChildren: 1.4 } },
            }}
            className="mt-2 flex w-full max-w-[560px] snap-x snap-mandatory overflow-x-auto pb-1 sm:flex-wrap sm:justify-center sm:overflow-x-visible sm:pb-0 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <div className="flex shrink-0 items-center gap-2 px-1 sm:px-0 sm:flex-wrap sm:justify-center">
              {PILLS.map((pill) => (
                <motion.a
                  key={pill.label}
                  href={pill.href}
                  onClick={onPillClick(pill.href)}
                  variants={{
                    hidden: { opacity: 0, y: 8 },
                    visible: {
                      opacity: 1,
                      y: 0,
                      transition: { duration: 0.5, ease: LUX_EASE },
                    },
                  }}
                  className="snap-start whitespace-nowrap rounded-full border border-white/10 bg-plum-800 px-4 py-2 font-sans text-sm font-medium text-plum-300 transition-colors duration-200 hover:border-gold-400 hover:text-plum-100"
                >
                  {pill.label}
                </motion.a>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
