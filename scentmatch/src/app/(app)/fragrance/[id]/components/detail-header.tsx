"use client"

import Link from "next/link"
import { useState } from "react"
import { motion } from "motion/react"
import {
  Check,
  Flame,
  GitCompare,
  Leaf,
  Share2,
  Snowflake,
  Sun,
  type LucideIcon,
} from "lucide-react"

import { toTitleCase } from "@/lib/utils/format"
import { Button } from "@/components/ui/button"
import { CollectionDropdown } from "@/components/features/collection-dropdown"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import type { FragranceDetail } from "@/types/fragrance-detail"

const LUXURY_EASE = [0.22, 1, 0.36, 1] as const

function cleanDescription(text: string): string {
  return text.replace(/([a-z])([A-Z])/g, '$1 $2')
}

function capitalize(value: string): string {
  if (value.length === 0) return value
  return value.charAt(0).toUpperCase() + value.slice(1)
}

const SEASON_META: Record<string, { label: string; icon: LucideIcon }> = {
  spring: { label: "Spring", icon: Sun },
  summer: { label: "Summer", icon: Flame },
  fall: { label: "Fall", icon: Leaf },
  winter: { label: "Winter", icon: Snowflake },
}

interface DetailHeaderProps {
  fragrance: FragranceDetail
  seasons: string[]
  occasions: string[]
}

export function DetailHeader({ fragrance, seasons, occasions }: DetailHeaderProps) {
  const [copied, setCopied] = useState(false)

  const handleShare = async () => {
    if (typeof window === "undefined") return
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // clipboard blocked — silently ignore
    }
  }

  const accordTint = fragrance.accords[0]?.color_hex ?? null

  return (
    <section aria-label="Fragrance header" className="flex flex-col gap-10">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3, ease: LUXURY_EASE }}
      >
        <Breadcrumb>
          <BreadcrumbList className="font-sans text-sm text-plum-300">
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href="/" className="text-plum-300 transition-colors hover:text-plum-50">
                  Home
                </Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="text-plum-400" />
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link
                  href={`/search?brand=${encodeURIComponent(fragrance.brand.id)}`}
                  className="text-plum-300 transition-colors hover:text-plum-50"
                >
                  {fragrance.brand.name}
                </Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="text-plum-400" />
            <BreadcrumbItem>
              <BreadcrumbPage className="text-plum-50">{toTitleCase(fragrance.name)}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </motion.div>

      <div className="grid gap-12 md:grid-cols-12">
        <div className="flex flex-col md:col-span-7">
          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2, ease: LUXURY_EASE }}
            className="font-display text-5xl tracking-tight text-plum-50 md:text-7xl"
          >
            {toTitleCase(fragrance.name)}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.4, ease: LUXURY_EASE }}
            className="mt-4 font-serif text-xl italic text-plum-300"
          >
            <Link
              href={`/search?brand=${encodeURIComponent(fragrance.brand.id)}`}
              className="transition-colors hover:text-gold-400"
            >
              {fragrance.brand.name}
            </Link>
          </motion.p>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.5, ease: LUXURY_EASE }}
            className="mt-6 flex flex-wrap gap-2"
          >
            {fragrance.concentration && <MetaBadge>{fragrance.concentration}</MetaBadge>}
            <MetaBadge>{fragrance.gender}</MetaBadge>
            {fragrance.year_released !== null && (
              <MetaBadge>{fragrance.year_released}</MetaBadge>
            )}
          </motion.div>

          {fragrance.description && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.4, delay: 0.6, ease: LUXURY_EASE }}
              className="mt-6 max-w-xl font-serif text-lg leading-relaxed text-plum-200"
            >
              {cleanDescription(fragrance.description)}
            </motion.p>
          )}

          <div className="mt-8 flex flex-wrap gap-3">
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.7, ease: LUXURY_EASE }}
            >
              <CollectionDropdown fragranceId={fragrance.id} />
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.76, ease: LUXURY_EASE }}
            >
              <Button
                asChild
                variant="outline"
                size="sm"
                className="border-plum-700 bg-transparent text-plum-300 hover:bg-plum-900 hover:text-plum-50"
              >
                <Link href={`/compare?a=${fragrance.id}`}>
                  <GitCompare className="size-4" />
                  Compare
                </Link>
              </Button>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.82, ease: LUXURY_EASE }}
            >
              <Button
                variant="ghost"
                size="sm"
                onClick={handleShare}
                className="text-plum-300 hover:bg-plum-900 hover:text-plum-50"
              >
                {copied ? (
                  <>
                    <Check className="size-4" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Share2 className="size-4" />
                    Share
                  </>
                )}
              </Button>
            </motion.div>
          </div>

          {(seasons.length > 0 || occasions.length > 0) && (
            <div className="mt-6 flex flex-col gap-3">
              {seasons.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="w-20 flex-shrink-0 font-sans text-xs text-plum-500">
                    Best worn in
                  </span>
                  {seasons.slice(0, 3).map((season) => {
                    const meta = SEASON_META[season.toLowerCase()]
                    const Icon = meta?.icon
                    const label = meta?.label ?? capitalize(season)
                    return (
                      <span
                        key={season}
                        className="inline-flex h-7 items-center gap-1.5 rounded-full border border-plum-800 px-3 font-sans text-xs text-plum-300"
                      >
                        {Icon && <Icon className="h-3 w-3 text-plum-400" />}
                        {label}
                      </span>
                    )
                  })}
                </div>
              )}

              {occasions.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="w-20 flex-shrink-0 font-sans text-xs text-plum-500">
                    Works for
                  </span>
                  {occasions.slice(0, 3).map((occasion) => (
                    <span
                      key={occasion}
                      className="inline-flex h-7 items-center rounded-full border border-plum-800 px-3 font-sans text-xs text-plum-300"
                    >
                      {capitalize(occasion)}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.3, ease: LUXURY_EASE }}
          className="relative hidden aspect-[4/5] overflow-hidden rounded-2xl border border-plum-800 md:col-span-5 md:block"
          style={
            accordTint
              ? { backgroundColor: hexWithAlpha(accordTint, 0.08) }
              : undefined
          }
        >
          {!accordTint && <div className="absolute inset-0 bg-plum-900" aria-hidden />}
          <span className="absolute inset-0 flex items-center justify-center font-sans text-xs text-plum-500">
            Bottle imagery · v2
          </span>
        </motion.div>
      </div>
    </section>
  )
}

function MetaBadge({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex h-6 items-center rounded-full bg-plum-800 px-3 font-sans text-xs font-medium text-plum-200">
      {children}
    </span>
  )
}

function hexWithAlpha(hex: string, alpha: number): string {
  const clean = hex.replace("#", "")
  if (clean.length !== 6) return hex
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}
