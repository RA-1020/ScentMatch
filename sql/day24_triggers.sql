-- ============================================================
-- fn_update_dupe_pair_stats(): Recalculate community_score,
-- vote_count, and check auto-approve/reject thresholds
-- Fires: AFTER INSERT, UPDATE, DELETE on dupe_votes
-- ============================================================

CREATE OR REPLACE FUNCTION fn_update_dupe_pair_stats()
RETURNS TRIGGER AS $$
DECLARE
    v_pair_id        UUID;
    v_new_count      INT;
    v_new_score      DECIMAL(3,1);
    v_current_status dupe_status;
BEGIN
    IF TG_OP = 'DELETE' THEN
        v_pair_id := OLD.dupe_pair_id;
    ELSE
        v_pair_id := NEW.dupe_pair_id;
    END IF;

    SELECT COUNT(*), ROUND(AVG(accuracy)::numeric, 1)
    INTO v_new_count, v_new_score
    FROM dupe_votes
    WHERE dupe_pair_id = v_pair_id;

    IF v_new_count = 0 THEN
        UPDATE dupe_pairs
        SET community_score = NULL, vote_count = 0
        WHERE id = v_pair_id;
    ELSE
        UPDATE dupe_pairs
        SET community_score = v_new_score, vote_count = v_new_count
        WHERE id = v_pair_id;
    END IF;

    SELECT status INTO v_current_status
    FROM dupe_pairs WHERE id = v_pair_id;

    IF v_current_status = 'pending' AND v_new_count >= 5 THEN
        IF v_new_score >= 6.0 THEN
            UPDATE dupe_pairs SET status = 'approved' WHERE id = v_pair_id;
        ELSIF v_new_score < 3.0 THEN
            UPDATE dupe_pairs SET status = 'rejected' WHERE id = v_pair_id;
        END IF;
    END IF;

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    ELSE
        RETURN NEW;
    END IF;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_dupe_vote_change
    AFTER INSERT OR UPDATE OR DELETE ON dupe_votes
    FOR EACH ROW EXECUTE FUNCTION fn_update_dupe_pair_stats();

-- ============================================================
-- fn_compute_algo_score_on_insert(): Auto-compute algo_score
-- when a new dupe_pair is created
-- Fires: AFTER INSERT on dupe_pairs
-- ============================================================

CREATE OR REPLACE FUNCTION fn_compute_algo_score_on_insert()
RETURNS TRIGGER AS $$
DECLARE
    v_score DECIMAL(5,2);
BEGIN
    v_score := compute_algo_score(NEW.original_id, NEW.dupe_id);
    UPDATE dupe_pairs SET algo_score = v_score WHERE id = NEW.id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_dupe_pair_algo_score
    AFTER INSERT ON dupe_pairs
    FOR EACH ROW EXECUTE FUNCTION fn_compute_algo_score_on_insert();

-- ============================================================
-- Test script
-- ============================================================

-- Step 1: Insert a dupe pair (trg_dupe_pair_algo_score fires → algo_score auto-populated)
-- INSERT INTO dupe_pairs (original_id, dupe_id, submitted_by)
-- VALUES (
--     'b6e60d70-6727-49c6-897b-e18f1cb11693',
--     'f28da4b6-b9a8-4b8d-9d89-1e5322ee3828',
--     (SELECT id FROM auth.users LIMIT 1)
-- )
-- RETURNING id, algo_score, status, vote_count, community_score;

-- Step 2: Insert votes one at a time; check community_score + vote_count update
-- INSERT INTO dupe_votes (dupe_pair_id, user_id, accuracy)
-- VALUES ('<pair_id>', (SELECT id FROM auth.users LIMIT 1), 8);

-- Step 3: Reach 5 votes with AVG >= 6.0 → status should flip to 'approved'
-- SELECT id, algo_score, status, vote_count, community_score FROM dupe_pairs WHERE id = '<pair_id>';

-- Step 4: Delete all votes → community_score = NULL, vote_count = 0, status stays 'approved'
-- DELETE FROM dupe_votes WHERE dupe_pair_id = '<pair_id>';
-- SELECT community_score, vote_count, status FROM dupe_pairs WHERE id = '<pair_id>';
