import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatPrice(price: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(price)
}

export function calcSavingsPercent(originalPrice: number, dupePrice: number): number {
  if (dupePrice >= originalPrice) return 0
  return Math.round(((originalPrice - dupePrice) / originalPrice) * 100)
}

export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  const truncated = text.slice(0, maxLength)
  const lastSpace = truncated.lastIndexOf(' ')
  return (lastSpace > 0 ? truncated.slice(0, lastSpace) : truncated) + '...'
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  }
  return parts[0].slice(0, 2).toUpperCase()
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function ratingToLabel(rating: number): string {
  if (rating <= 3) return 'Low'
  if (rating <= 6) return 'Moderate'
  if (rating <= 8) return 'High'
  return 'Very High'
}

export function formatDisplayName(name: string): string {
  if (!name) return name
  // Slug form: "creed-aventus" → "Creed Aventus"
  if (name.includes('-') && !name.includes(' ') && name === name.toLowerCase()) {
    return name.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
  }
  // All-lower or all-upper with spaces: title-case each word
  if (name === name.toLowerCase() || name === name.toUpperCase()) {
    return name.toLowerCase().split(/\s+/).map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
  }
  return name
}
