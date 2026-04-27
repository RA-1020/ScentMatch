-- ============================================================
-- Day 28 — Auto-approve high-algo pairs + demo backfill
--
-- 1. Modify fn_compute_algo_score_on_insert() so a new pair with
--    algo_score >= 70 is flipped to 'approved' immediately.
--    The existing trg_dupe_vote_change trigger on dupe_votes is
--    unchanged — vote-driven promotion still requires 5+ votes
--    with AVG >= 6.0 and only acts on pending pairs.
--
-- 2. Backfill: any existing pending pair with algo_score >= 70
--    is approved.
--
-- 3. Inspection + manual demo-approve template at the bottom.
-- ============================================================

CREATE OR REPLACE FUNCTION fn_compute_algo_score_on_insert()
RETURNS TRIGGER AS $$
DECLARE
    v_score DECIMAL(5,2);
BEGIN
    v_score := compute_algo_score(NEW.original_id, NEW.dupe_id);

    UPDATE dupe_pairs
    SET algo_score = v_score,
        status = CASE
            WHEN v_score >= 70 AND status = 'pending' THEN 'approved'::dupe_status
            ELSE status
        END
    WHERE id = NEW.id;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Backfill — pending pairs that already have a strong algo_score
UPDATE dupe_pairs
SET status = 'approved'
WHERE status = 'pending' AND algo_score >= 70;

============================================================
Inspection: list the 20 most recent pairs with their state
============================================================
SELECT
  dp.id,
  b_o.name || ' — ' || f_o.name AS original,
  b_d.name || ' — ' || f_d.name AS dupe,
  dp.algo_score, dp.community_score, dp.vote_count, dp.status
FROM dupe_pairs dp
JOIN fragrances f_o ON dp.original_id = f_o.id JOIN brands b_o ON f_o.brand_id = b_o.id
JOIN fragrances f_d ON dp.dupe_id     = f_d.id JOIN brands b_d ON f_d.brand_id = b_d.id
ORDER BY dp.created_at DESC
LIMIT 20;

============================================================
Manual demo-approve (uncomment and fill in IDs):
UPDATE dupe_pairs SET status = 'approved'
WHERE id IN ('uuid1', 'uuid2', 'uuid3');
============================================================
