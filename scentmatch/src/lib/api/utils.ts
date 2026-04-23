import { z } from 'zod'

export function errorResponse(message: string, status: number) {
  return Response.json({ error: message, status }, { status })
}

export const uuidParam = z.string().uuid()

export function escapeIlike(input: string): string {
  return input.replace(/%/g, '\\%').replace(/_/g, '\\_')
}

/**
 * Builds a robust ILIKE pattern from user input.
 * It escapes Postgres special chars and replaces spaces/hyphens with '%'
 * so that a search for "ombre leather" will match "ombre-leather".
 */
export function buildSearchPattern(input: string): string {
  const escaped = escapeIlike(input)
  const tokens = escaped.split(/[\s\-]+/).filter(Boolean)
  return tokens.length > 0 ? `%${tokens.join('%')}%` : ''
}
