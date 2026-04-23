"use client";

import Link from "next/link";
import { motion } from "motion/react";
import type { TopAccord } from "@/types/rpc";

const LUX_EASE = [0.22, 1, 0.36, 1] as const;

const PLUM_FALLBACK = "#C9A8C0";

function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// Lighten hex toward white so color-tinted text remains legible on plum-950.
function lightenForText(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const mix = (c: number) => Math.round(c + (255 - c) * 0.55);
  const toHex = (v: number) => v.toString(16).padStart(2, "0");
  return `#${toHex(mix(r))}${toHex(mix(g))}${toHex(mix(b))}`;
}

function AccordCard({ accord }: { accord: TopAccord }) {
  const hex = accord.color_hex ?? PLUM_FALLBACK;
  const bg = hexToRgba(hex, 0.15);
  const bgHover = hexToRgba(hex, 0.25);
  const border = hexToRgba(hex, 0.4);
  const textColor = lightenForText(hex);

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, scale: 0.97 },
        visible: {
          opacity: 1,
          scale: 1,
          transition: { duration: 0.5, ease: LUX_EASE },
        },
      }}
    >
      <Link
        href={`/search?accord=${encodeURIComponent(accord.id)}`}
        style={
          {
            "--accord-bg": bg,
            "--accord-bg-hover": bgHover,
            "--accord-border": border,
            backgroundColor: "var(--accord-bg)",
            borderColor: "var(--accord-border)",
          } as React.CSSProperties
        }
        className="group flex min-h-[120px] cursor-pointer flex-col items-center justify-center rounded-2xl border p-6 text-center transition-colors duration-300 hover:bg-[var(--accord-bg-hover)] hover:border-gold-400"
      >
        <h3
          className="font-display text-2xl capitalize"
          style={{ color: textColor }}
        >
          {accord.name}
        </h3>
        <p className="mt-2 font-sans text-sm font-normal text-plum-400">
          ({accord.count.toLocaleString()} fragrances)
        </p>
      </Link>
    </motion.div>
  );
}

export function AccordsGrid({ rows }: { rows: TopAccord[] }) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-80px" }}
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: 0.06 } },
      }}
      className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4"
    >
      {rows.map((accord) => (
        <AccordCard key={accord.id} accord={accord} />
      ))}
    </motion.div>
  );
}
