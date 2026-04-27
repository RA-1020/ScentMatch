-- =============================================================================
-- Day 28b — Fix algo_score trigger security context
--
-- Root cause: fn_compute_algo_score_on_insert runs SECURITY INVOKER.
-- When an authenticated user submits a dupe pair via the app, the trigger's
-- UPDATE on dupe_pairs is silently blocked by RLS (0 rows updated, no error).
-- Service-role inserts (day27 seed script) bypassed RLS — those have scores.
--
-- Fix: SECURITY DEFINER on the trigger wrapper only.
-- compute_algo_score itself is left to phase2_note_families.sql which
-- rewrites it with family-aware synonym matching. Run phase2 first.
--
-- Run order:
--   1. phase2_note_families.sql   (creates note_families, rewrites scoring)
--   2. this file                  (fixes trigger security + backfills)
-- =============================================================================

-- 1. Fix the trigger wrapper — SECURITY DEFINER so the UPDATE bypasses RLS.
--    Also picks up the algo-score-based auto-approve (from day28_auto_approve.sql).
CREATE OR REPLACE FUNCTION fn_compute_algo_score_on_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_score DECIMAL(5,2);
BEGIN
    v_score := COALESCE(compute_algo_score(NEW.original_id, NEW.dupe_id), 0);

    UPDATE dupe_pairs
    SET algo_score = v_score,
        status = CASE
            WHEN v_score >= 70 AND status = 'pending' THEN 'approved'::dupe_status
            ELSE status
        END
    WHERE id = NEW.id;

    RETURN NEW;
END;
$$;

-- 2. Backfill: recompute algo_score for pairs that got null (will now use the
--    family-aware compute_algo_score from phase2_note_families.sql)
UPDATE dupe_pairs
SET algo_score = COALESCE(compute_algo_score(original_id, dupe_id), 0)
WHERE algo_score IS NULL;

-- Auto-approve any backfilled pair that now scores >= 70
UPDATE dupe_pairs
SET status = 'approved'
WHERE status = 'pending' AND algo_score >= 70;

-- 3. Manual approve for 9pm → JPG Ultra Male
--    (community-known dupe; algo may still be < 70 even with family matching)
UPDATE dupe_pairs SET status = 'approved'
WHERE id = 'ae0f0d9f-cb43-4f09-b104-81d0f5245153';

-- Verify all pairs post-fix
SELECT
    b_o.name || ' — ' || f_o.name AS original,
    b_d.name || ' — ' || f_d.name AS dupe,
    dp.algo_score, dp.status
FROM dupe_pairs dp
JOIN fragrances f_o ON dp.original_id = f_o.id JOIN brands b_o ON f_o.brand_id = b_o.id
JOIN fragrances f_d ON dp.dupe_id     = f_d.id JOIN brands b_d ON f_d.brand_id = b_d.id
ORDER BY dp.created_at DESC;
