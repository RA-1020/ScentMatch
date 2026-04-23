-- =============================================================================
-- Day 22 — Full Weighted Similarity Query
-- =============================================================================
-- Date:    2026-04-18
-- Author:  Rohaan Ahmad (CMS 429399)
-- Input:   Target fragrance UUID (replace placeholder below)
-- Output:  Top 20 candidates ranked by weighted similarity score
--
-- FORMULA:
--   When input has accords:
--     base = (note_sim + 2 * accord_sim) / 3     [weighted average]
--   When input has 0 accords:
--     base = note_sim                              [fallback: note-only]
--
--   final_score = LEAST(base + conc_bonus + gender_bonus, 100)
--
-- WHY WEIGHTED AVERAGE (not additive):
--   Additive (note + 2*accord) ranges 0-300, almost always hitting the 100 cap.
--   Weighted average keeps the base in 0-100, letting bonuses push meaningfully.
--   Accords get 2× influence because they are curated family-level tags —
--   stronger signal than individual notes.
--
-- ACCORD SIMILARITY (mirrors note similarity — recall-oriented):
--   accord_sim = (shared_accords / input_accord_count) * 100
--   Same recall denominator as notes: what fraction of the input's accords
--   does the candidate share?
--
-- ACCORD FALLBACK (0-accord input):
--   1,437 fragrances have 0 accords. When input has no accords, the formula
--   skips the accord component entirely (not penalized — data simply absent).
--   Guarded by: CASE WHEN input_accord_total > 0
--
-- CONCENTRATION BONUS (+5%):
--   Only fires when BOTH input and candidate have non-NULL concentration
--   AND they match exactly. NULL vs NULL does NOT get the bonus.
--   Only 3.3% of fragrances have concentration data, but when present
--   it's a meaningful signal (EDP vs Cologne is a real scent difference).
--
-- GENDER BONUS (+3%):
--   Exact match only. 'unisex' matches 'unisex', 'male' matches 'male'.
--   No partial credit for unisex↔male. Gender is NOT NULL (default 'unisex').
--
-- ACCORD STRENGTH (1-5):
--   NOT used in scoring. Binary overlap only (shared or not).
--   Requirements specify "accord overlap", not weighted overlap.
--   Strength is available for display but not part of the formula.
--
-- PRICE LATERAL JOIN:
--   LEFT JOIN LATERAL fetches the cheapest price per candidate.
--   LIMIT 1 inside the subquery prevents row duplication.
--   Returns NULL for the 99.9% of fragrances without price data.
--
-- SCORE CAP:
--   LEAST(..., 100) prevents weighted score + bonuses exceeding 100%.
--
-- PERFORMANCE (Aventus, 13 notes, 10 accords):
--   ~8.8s — accord_matches CTE is the bottleneck (193K rows scanned,
--   HashAggregate spills to disk). Day 23 stored procedure will add
--   HAVING filter to accord_matches and note cap for optimization.
--
-- KNOWN LIMITATION:
--   Note matching uses exact canonical name (note_id). Synonyms like
--   Pepper↔Black Pepper, Ambroxan↔Amber, Cedar↔Dry Wood are missed.
--   A note_synonyms/note_families table is planned post-Week 4.
-- =============================================================================

WITH input_notes AS (
    SELECT note_id
    FROM fragrance_notes
    WHERE fragrance_id = 'TARGET_UUID_HERE'
),
input_note_count AS (
    SELECT COUNT(*)::numeric AS total
    FROM input_notes
),
input_accords AS (
    SELECT accord_id
    FROM fragrance_accords
    WHERE fragrance_id = 'TARGET_UUID_HERE'
),
input_accord_count AS (
    SELECT COUNT(*)::numeric AS total
    FROM input_accords
),
input_fragrance AS (
    SELECT concentration, gender
    FROM fragrances
    WHERE id = 'TARGET_UUID_HERE'
),
note_matches AS (
    SELECT
        fn.fragrance_id,
        COUNT(*) AS shared_notes
    FROM fragrance_notes fn
    INNER JOIN input_notes inp ON inp.note_id = fn.note_id
    WHERE fn.fragrance_id != 'TARGET_UUID_HERE'
    GROUP BY fn.fragrance_id
    HAVING COUNT(*) >= 2
),
accord_matches AS (
    SELECT
        fa.fragrance_id,
        COUNT(*) AS shared_accords
    FROM fragrance_accords fa
    INNER JOIN input_accords ia ON ia.accord_id = fa.accord_id
    WHERE fa.fragrance_id != 'TARGET_UUID_HERE'
    GROUP BY fa.fragrance_id
),
scored AS (
    SELECT
        nm.fragrance_id,
        nm.shared_notes,
        COALESCE(am.shared_accords, 0) AS shared_accords,
        inc.total AS input_note_total,
        iac.total AS input_accord_total,
        ROUND((nm.shared_notes::numeric / inc.total) * 100, 2) AS note_sim,
        CASE
            WHEN iac.total > 0 THEN ROUND((COALESCE(am.shared_accords, 0)::numeric / iac.total) * 100, 2)
            ELSE 0
        END AS accord_sim,
        CASE
            WHEN inf.concentration IS NOT NULL AND inf.concentration = f.concentration THEN 5
            ELSE 0
        END AS conc_bonus,
        CASE
            WHEN inf.gender = f.gender THEN 3
            ELSE 0
        END AS gender_bonus
    FROM note_matches nm
    LEFT JOIN accord_matches am ON am.fragrance_id = nm.fragrance_id
    CROSS JOIN input_note_count inc
    CROSS JOIN input_accord_count iac
    CROSS JOIN input_fragrance inf
    JOIN fragrances f ON f.id = nm.fragrance_id
    WHERE inc.total > 0
)
SELECT
    s.fragrance_id,
    f.name AS fragrance_name,
    b.name AS brand_name,
    b.type AS brand_type,
    f.gender,
    f.concentration,
    f.avg_rating,
    s.shared_notes,
    s.shared_accords,
    s.note_sim,
    s.accord_sim,
    s.conc_bonus,
    s.gender_bonus,
    LEAST(
        CASE
            WHEN s.input_accord_total > 0 THEN ROUND((s.note_sim + 2 * s.accord_sim) / 3, 2)
            ELSE s.note_sim
        END + s.conc_bonus + s.gender_bonus,
        100
    ) AS final_score,
    p.cheapest_price,
    p.currency,
    p.size_ml
FROM scored s
JOIN fragrances f ON f.id = s.fragrance_id
JOIN brands b ON b.id = f.brand_id
LEFT JOIN LATERAL (
    SELECT price AS cheapest_price, currency, size_ml
    FROM price_listings
    WHERE fragrance_id = s.fragrance_id
    ORDER BY price ASC
    LIMIT 1
) p ON true
ORDER BY
    LEAST(
        CASE
            WHEN s.input_accord_total > 0 THEN ROUND((s.note_sim + 2 * s.accord_sim) / 3, 2)
            ELSE s.note_sim
        END + s.conc_bonus + s.gender_bonus,
        100
    ) DESC,
    f.name
LIMIT 20;
