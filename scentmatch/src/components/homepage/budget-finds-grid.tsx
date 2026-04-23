"use client";

import Link from "next/link";
import { motion } from "motion/react";
import type { BudgetAlternativeRow } from "@/types/rpc";
import { toTitleCase } from "@/lib/utils/format";
import { SimilarityBar } from "@/components/features/similarity-bar";
import { PriceTag } from "@/components/features/price-tag";

const LUX_EASE = [0.22, 1, 0.36, 1] as const;

const cardVariants = {
  hidden: { opacity: 0, scale: 0.96 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.6, ease: LUX_EASE },
  },
};

const cardBaseClass =
  "group relative block rounded-2xl border border-border bg-card p-6 transition-shadow duration-300 hover:shadow-[0_8px_32px_color-mix(in_oklch,var(--color-gold-400)_12%,transparent)]";

function compareHref(originalId: string | null, dupeId: string | null) {
  return `/compare?a=${encodeURIComponent(originalId ?? "")}&b=${encodeURIComponent(dupeId ?? "")}`;
}

function LargeCard({ row }: { row: BudgetAlternativeRow }) {
  const pct = Math.round(Math.max(0, Math.min(10, row.community_score ?? 0)) * 10);
  const savings = Math.round(row.savings_amount ?? 0);
  const originalDisplay = toTitleCase(row.original_name);
  const dupeDisplay = toTitleCase(row.dupe_name);

  return (
    <motion.div variants={cardVariants} className="md:col-span-2">
      <Link href={compareHref(row.original_id, row.dupe_id)} className={`${cardBaseClass} h-full`}>
        <div className="flex h-full flex-col justify-between gap-8">
          <div>
            <p className="font-sans text-xs font-normal uppercase tracking-widest text-plum-400">
              Instead of
            </p>
            <p title={row.original_brand_name} className="mt-2 truncate font-sans text-sm text-plum-300">
              {row.original_brand_name}
            </p>
            <h3 title={originalDisplay} className="truncate font-display text-3xl text-plum-50">
              {originalDisplay}
            </h3>
            {row.original_price != null && row.original_size_ml != null && (
              <p className="mt-1 font-sans text-sm text-plum-400 line-through">
                {row.original_price} {row.original_currency} / {row.original_size_ml}ml
              </p>
            )}
          </div>

          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-gold-400 px-4 py-1.5 font-sans text-sm font-semibold text-plum-950">
              Save {savings} {row.dupe_currency} · {pct}% match
            </span>
            <p title={row.dupe_brand_name} className="mt-4 truncate font-sans text-sm text-plum-300">
              {row.dupe_brand_name}
            </p>
            <h4 title={dupeDisplay} className="truncate font-display text-2xl text-plum-50">
              {dupeDisplay}
            </h4>
            {row.dupe_price != null && row.dupe_size_ml != null && (
              <p className="mt-1 font-sans text-sm font-semibold text-plum-200">
                {row.dupe_price} {row.dupe_currency} / {row.dupe_size_ml}ml
              </p>
            )}
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

function SmallCard({ row }: { row: BudgetAlternativeRow }) {
  const pct = Math.round(Math.max(0, Math.min(10, row.community_score ?? 0)) * 10);
  const originalDisplay = toTitleCase(row.original_name);
  const dupeDisplay = toTitleCase(row.dupe_name);

  return (
    <motion.div variants={cardVariants}>
      <Link href={compareHref(row.original_id, row.dupe_id)} className={`${cardBaseClass} h-full`}>
        <div className="flex h-full flex-col gap-4">
          <div>
            <p title={row.original_brand_name} className="truncate font-sans text-xs text-plum-400">
              {row.original_brand_name}
            </p>
            <p title={originalDisplay} className="truncate font-sans text-base font-semibold text-plum-50">
              {originalDisplay}
            </p>
          </div>

          <span aria-hidden className="font-display text-xl text-gold-400">
            ↓
          </span>

          <div>
            <p title={row.dupe_brand_name} className="truncate font-sans text-xs text-plum-400">
              {row.dupe_brand_name}
            </p>
            <p title={dupeDisplay} className="truncate font-sans text-base font-semibold text-plum-50">
              {dupeDisplay}
            </p>
          </div>

          <SimilarityBar percentage={pct} />

          <div className="flex items-center justify-between pt-1">
            {row.original_price != null && row.original_size_ml != null ? (
              <span className="font-sans text-xs text-plum-400 line-through">
                <PriceTag
                  currency={row.original_currency ?? ""}
                  amount={row.original_price}
                  size={row.original_size_ml}
                  textSize="sm"
                />
              </span>
            ) : (
              <span />
            )}
            {row.dupe_price != null && row.dupe_size_ml != null && (
              <PriceTag
                currency={row.dupe_currency ?? ""}
                amount={row.dupe_price}
                size={row.dupe_size_ml}
                textSize="md"
              />
            )}
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

export function BudgetFindsGrid({ rows }: { rows: BudgetAlternativeRow[] }) {
  if (rows.length === 1) {
    return (
      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-80px" }}
        variants={{ hidden: {}, visible: {} }}
        className="mx-auto mt-12 max-w-3xl"
      >
        <LargeCard row={rows[0]} />
      </motion.div>
    );
  }

  const [first, ...rest] = rows;

  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-80px" }}
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: 0.1 } },
      }}
      className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
    >
      <LargeCard row={first} />
      {rest.map((row) => (
        <SmallCard key={row.pair_id} row={row} />
      ))}
    </motion.div>
  );
}
