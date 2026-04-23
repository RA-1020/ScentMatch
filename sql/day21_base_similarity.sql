-- =============================================================================
-- day21_base_similarity.sql
-- Base Similarity Query — ScentMatch (Day 21)
-- =============================================================================
--
-- WHAT IT DOES:
--   Given an input fragrance UUID, finds all candidate fragrances that share
--   at least 2 notes with the input, ranked by a recall-oriented similarity
--   score. Returns the top 20 matches.
--
-- FORMULA:
--   base_similarity = (shared_notes / input_total_notes) * 100
--
--   - shared_notes:     COUNT of notes present in both input and candidate
--   - input_total_notes: total notes on the INPUT fragrance (not the union)
--
-- WHY RECALL-ORIENTED (not Jaccard):
--   Jaccard = shared / (|A| + |B| - shared) penalises candidates with more
--   notes than the input. For dupe discovery we want to ask: "does the
--   candidate contain the input's signature?" A legitimate dupe might add
--   extra notes (house twist, cheaper ingredients) but should still score
--   high. Recall denominator rewards that correctly; Jaccard would penalise it.
--
--   Example — Aventus vs CDNIM:
--     Recall:  8/13 = 61.54%   ← correct signal
--     Jaccard: 8/17 = 47.06%   ← artificially lowered by CDNIM's extra notes
--
-- HAVING >= 2 EARLY FILTER:
--   Eliminates candidates that share only 1 note with the input.
--   1 shared note out of 13 = 7.7% — noise, not signal. With 1,855 unique
--   notes and avg 6.4 notes per fragrance, a single-note overlap is common
--   by chance. For Aventus this filter removed 13,265 candidates (33% of
--   matches) before the expensive JOIN, significantly reducing work.
--
-- EDGE CASES HANDLED:
--   - 0 notes on input  → input_count.total = 0, WHERE ic.total > 0 returns
--                          0 rows (no division by zero, no false matches)
--   - 1 note on input   → HAVING COUNT(*) >= 2 is never satisfied, returns
--                          0 rows (single shared note is not a dupe signal)
--   - Non-existent UUID → input_notes CTE is empty, candidates CTE produces
--                          no rows via INNER JOIN, returns 0 rows cleanly
--
-- KNOWN PERFORMANCE LIMITATION:
--   Fragrances with a high note count (e.g. Silver Olibanum at 65 notes)
--   cause a full scan of fragrance_notes (245K rows vs ~89K for 13-note
--   fragrances) and HashAggregate spill to disk at 3,443ms.
--   Fix tracked for Day 23 (cap input at 30 notes in stored procedure) and
--   Day 26 (composite index on (note_id, fragrance_id)).
--
-- USAGE:
--   Replace the two occurrences of the UUID below with your target fragrance.
--   The same UUID appears in the input_notes CTE and the WHERE exclusion clause
--   in the candidates CTE.
-- =============================================================================

WITH input_notes AS (
    SELECT note_id
    FROM fragrance_notes
    WHERE fragrance_id = 'b6e60d70-6727-49c6-897b-e18f1cb11693'  -- Creed Aventus
),
input_count AS (
    SELECT COUNT(*)::numeric AS total
    FROM input_notes
),
candidates AS (
    SELECT
        fn.fragrance_id AS candidate_id,
        COUNT(*) AS shared_count
    FROM fragrance_notes fn
    INNER JOIN input_notes inp ON fn.note_id = inp.note_id
    WHERE fn.fragrance_id != 'b6e60d70-6727-49c6-897b-e18f1cb11693'  -- exclude self
    GROUP BY fn.fragrance_id
    HAVING COUNT(*) >= 2
)
SELECT
    c.candidate_id,
    f.name                                          AS fragrance_name,
    b.name                                          AS brand_name,
    f.gender,
    c.shared_count,
    ic.total::int                                   AS input_note_count,
    ROUND(
        (c.shared_count::numeric / ic.total) * 100,
        2
    )                                               AS base_similarity
FROM candidates c
CROSS JOIN input_count ic
JOIN fragrances f ON f.id = c.candidate_id
JOIN brands b     ON b.id = f.brand_id
WHERE ic.total > 0
ORDER BY base_similarity DESC, c.shared_count DESC
LIMIT 20;
