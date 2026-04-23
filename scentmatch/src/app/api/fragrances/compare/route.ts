import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { CompareSchema } from '@/lib/api/schemas'
import { errorResponse } from '@/lib/api/utils'

export async function GET(request: NextRequest) {
  try {
    // 1. Parse and validate query params
    const raw = Object.fromEntries(request.nextUrl.searchParams.entries())
    const parsed = CompareSchema.safeParse(raw)
    if (!parsed.success) return errorResponse('Two valid fragrance UUIDs required (a and b)', 400)

    const { a, b } = parsed.data
    if (a === b) return errorResponse('Cannot compare a fragrance to itself', 400)

    const supabase = await createClient()

    // 2. Fetch both full profiles in parallel
    // Reuse the same nested select pattern from the detail endpoint
    const profileSelect = `
      id, name, concentration, gender, year_released, avg_rating, rating_count, image_url, description,
      brand:brands(id, name, type, country),
      fragrance_notes(
        layer,
        note:notes(id, name, canonical_name)
      ),
      fragrance_accords(
        strength,
        accord:accords(id, name, color_hex)
      ),
      fragrance_seasons(
        season:seasons(id, name)
      ),
      fragrance_occasions(
        occasion:occasions(id, name)
      ),
      price_listings(
        id, price, currency, size_ml, last_updated,
        retailer:retailers(id, name, url)
      )
    `

    const [resultA, resultB] = await Promise.all([
      supabase.from('fragrances').select(profileSelect).eq('id', a).single(),
      supabase.from('fragrances').select(profileSelect).eq('id', b).single(),
    ])

    if (resultA.error || !resultA.data) return errorResponse('Fragrance A not found', 404)
    if (resultB.error || !resultB.data) return errorResponse('Fragrance B not found', 404)

    const fragA = resultA.data
    const fragB = resultB.data

    // 3. Compute shared and unique notes (by note ID)
    const notesA = new Map(
      (fragA.fragrance_notes ?? []).map((fn: any) => [fn.note?.id, fn])
    )
    const notesB = new Map(
      (fragB.fragrance_notes ?? []).map((fn: any) => [fn.note?.id, fn])
    )

    const sharedNoteIds = [...notesA.keys()].filter(id => id && notesB.has(id))
    const sharedNotes = sharedNoteIds.map(id => ({
      note: notesA.get(id)!.note,
      layer_a: notesA.get(id)!.layer,
      layer_b: notesB.get(id)!.layer,
    }))

    const uniqueNotesA = [...notesA.entries()]
      .filter(([id]) => id && !notesB.has(id))
      .map(([, fn]) => ({ note: fn.note, layer: fn.layer }))

    const uniqueNotesB = [...notesB.entries()]
      .filter(([id]) => id && !notesA.has(id))
      .map(([, fn]) => ({ note: fn.note, layer: fn.layer }))

    // 4. Compute shared accords (by accord ID)
    const accordsA = new Set(
      (fragA.fragrance_accords ?? []).map((fa: any) => fa.accord?.id).filter(Boolean)
    )
    const accordsB = new Map(
      (fragB.fragrance_accords ?? []).map((fa: any) => [fa.accord?.id, fa])
    )

    const sharedAccordIds = [...accordsA].filter(id => accordsB.has(id))
    const sharedAccords = sharedAccordIds.map(id => accordsB.get(id)!.accord)

    // 5. Price comparison
    // Find cheapest price for each fragrance (if any exist)
    const cheapestA = (fragA.price_listings ?? [])
      .sort((x: any, y: any) => x.price - y.price)[0] ?? null
    const cheapestB = (fragB.price_listings ?? [])
      .sort((x: any, y: any) => x.price - y.price)[0] ?? null

    let priceDelta = null
    if (cheapestA && cheapestB) {
      const diff = cheapestA.price - cheapestB.price
      const savingsPercent = cheapestA.price > 0
        ? Math.round((diff / cheapestA.price) * 100)
        : 0
      priceDelta = {
        a_cheapest: cheapestA,
        b_cheapest: cheapestB,
        difference: Math.abs(diff),
        cheaper: diff > 0 ? 'b' : diff < 0 ? 'a' : 'equal',
        savings_percent: Math.abs(savingsPercent),
      }
    }

    // 6. Check if a dupe_pair exists between these two (either direction)
    const { data: existingPair } = await supabase
      .from('dupe_pairs')
      .select('id, original_id, dupe_id, algo_score, community_score, vote_count, status')
      .or(`and(original_id.eq.${a},dupe_id.eq.${b}),and(original_id.eq.${b},dupe_id.eq.${a})`)
      .maybeSingle()

    // 7. Response
    return Response.json({
      data: {
        fragrance_a: fragA,
        fragrance_b: fragB,
        comparison: {
          shared_notes: sharedNotes,
          unique_notes_a: uniqueNotesA,
          unique_notes_b: uniqueNotesB,
          shared_notes_count: sharedNotes.length,
          total_notes_a: notesA.size,
          total_notes_b: notesB.size,
          shared_accords: sharedAccords,
          shared_accords_count: sharedAccordIds.length,
          price_delta: priceDelta,
          existing_dupe_pair: existingPair ?? null,
        }
      }
    })

  } catch (err) {
    console.error('GET /api/fragrances/compare error:', err)
    return errorResponse('Internal server error', 500)
  }
}
