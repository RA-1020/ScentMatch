-- =============================================================================
-- ScentMatch — Day 25: Database Views
-- =============================================================================
-- Date:    2026-04-21 (Monday)
-- Phase:   Week 4 — Core Database Features
-- Purpose: 4 views supporting home page sections, detail page optimization,
--          and platform analytics.
--
-- Dependencies:
--   - Day 24 triggers deployed (on_dupe_pair_insert, on_dupe_vote_change)
--   - Existing indexes: idx_dp_status_approved, idx_fn_fragrance_id,
--     idx_fa_fragrance_id, idx_pl_fragrance_currency
--
-- Views created:
--   1. v_top_dupes           — approved community dupes (home: Trending)
--   2. v_budget_alternatives — pairs with biggest price savings (home: Budget Finds)
--   3. v_popular_fragrances  — most referenced fragrances (analytics)
--   4. v_fragrance_full      — complete fragrance profile w/ JSON notes/accords
--
-- All views are idempotent (CREATE OR REPLACE). Safe to re-run.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. v_top_dupes
-- -----------------------------------------------------------------------------
-- Purpose: Power the home page "Trending Dupes" section (FR-08.2).
-- Behavior: Only shows APPROVED pairs (community-verified). Auto-approve threshold
--   is vote_count >= 5 AND community_score >= 6.0, so everything here has been
--   vetted. Ordered by community score, then vote count as tiebreaker.
-- Index use: idx_dp_status_approved (partial index on status = 'approved').
-- -----------------------------------------------------------------------------

CREATE OR REPLACE VIEW v_top_dupes AS
SELECT
    dp.id               AS pair_id,
    dp.algo_score,
    dp.community_score,
    dp.vote_count,
    dp.status,
    dp.created_at,
    -- Original fragrance
    fo.id               AS original_id,
    fo.name             AS original_name,
    fo.concentration    AS original_concentration,
    fo.gender           AS original_gender,
    fo.avg_rating       AS original_rating,
    fo.image_url        AS original_image,
    bo.id               AS original_brand_id,
    bo.name             AS original_brand_name,
    bo.type             AS original_brand_type,
    -- Dupe fragrance
    fd.id               AS dupe_id,
    fd.name             AS dupe_name,
    fd.concentration    AS dupe_concentration,
    fd.gender           AS dupe_gender,
    fd.avg_rating       AS dupe_rating,
    fd.image_url        AS dupe_image,
    bd.id               AS dupe_brand_id,
    bd.name             AS dupe_brand_name,
    bd.type             AS dupe_brand_type
FROM dupe_pairs dp
JOIN fragrances fo ON fo.id = dp.original_id
JOIN brands     bo ON bo.id = fo.brand_id
JOIN fragrances fd ON fd.id = dp.dupe_id
JOIN brands     bd ON bd.id = fd.brand_id
WHERE dp.status = 'approved'
ORDER BY dp.community_score DESC, dp.vote_count DESC;


-- -----------------------------------------------------------------------------
-- 2. v_budget_alternatives
-- -----------------------------------------------------------------------------
-- Purpose: Power the home page "Budget Finds" section (FR-08.3).
-- Behavior: Dupe pairs where BOTH sides have price data AND the dupe is cheaper.
--   Uses LATERAL JOIN to pull the cheapest listing per fragrance (essential when
--   a fragrance has multiple retailer listings). Computes savings amount and
--   percentage, orders by largest % savings first.
-- Constraint: INNER JOIN LATERAL eliminates pairs where either side lacks pricing.
--   Expected to return few rows until price_listings is expanded past 71 entries.
-- -----------------------------------------------------------------------------

CREATE OR REPLACE VIEW v_budget_alternatives AS
SELECT
    dp.id                           AS pair_id,
    dp.algo_score,
    dp.community_score,
    dp.vote_count,
    dp.status,
    -- Original
    fo.id                           AS original_id,
    fo.name                         AS original_name,
    bo.name                         AS original_brand_name,
    orig_price.min_price            AS original_price,
    orig_price.currency             AS original_currency,
    orig_price.size_ml              AS original_size_ml,
    -- Dupe
    fd.id                           AS dupe_id,
    fd.name                         AS dupe_name,
    bd.name                         AS dupe_brand_name,
    dupe_price.min_price            AS dupe_price,
    dupe_price.currency             AS dupe_currency,
    dupe_price.size_ml              AS dupe_size_ml,
    -- Savings
    (orig_price.min_price - dupe_price.min_price) AS savings_amount,
    ROUND(
        ((orig_price.min_price - dupe_price.min_price) / orig_price.min_price) * 100,
        1
    )                               AS savings_percentage
FROM dupe_pairs dp
JOIN fragrances fo ON fo.id = dp.original_id
JOIN brands     bo ON bo.id = fo.brand_id
JOIN fragrances fd ON fd.id = dp.dupe_id
JOIN brands     bd ON bd.id = fd.brand_id
-- Cheapest price for original
INNER JOIN LATERAL (
    SELECT price AS min_price, currency, size_ml
    FROM price_listings
    WHERE fragrance_id = dp.original_id
    ORDER BY price ASC
    LIMIT 1
) orig_price ON true
-- Cheapest price for dupe
INNER JOIN LATERAL (
    SELECT price AS min_price, currency, size_ml
    FROM price_listings
    WHERE fragrance_id = dp.dupe_id
    ORDER BY price ASC
    LIMIT 1
) dupe_price ON true
WHERE orig_price.min_price > dupe_price.min_price  -- dupe must actually be cheaper
ORDER BY savings_percentage DESC;


-- -----------------------------------------------------------------------------
-- 3. v_popular_fragrances
-- -----------------------------------------------------------------------------
-- Purpose: Most referenced fragrances across the platform (analytics + optional
--   home page "Popular" section).
-- Scoring: popularity_score = dupe_pair_appearances + collection_appearances.
--   A fragrance in 5 dupe pairs (as original or dupe) + 10 collections = score 15.
-- Behavior: Filters out fragrances with zero references (WHERE clause) to avoid
--   returning all 69,946 rows. UNION ALL counts both sides of a dupe pair so a
--   fragrance used as BOTH original and dupe in different pairs is counted twice.
-- -----------------------------------------------------------------------------

CREATE OR REPLACE VIEW v_popular_fragrances AS
WITH dupe_appearances AS (
    -- Count times a fragrance appears in dupe_pairs (as original OR dupe)
    SELECT fragrance_id, COUNT(*) AS dupe_count
    FROM (
        SELECT original_id AS fragrance_id FROM dupe_pairs
        UNION ALL
        SELECT dupe_id     AS fragrance_id FROM dupe_pairs
    ) dupe_refs
    GROUP BY fragrance_id
),
collection_appearances AS (
    -- Count times a fragrance is in any user's collection (owned/wishlist/tried)
    SELECT fragrance_id, COUNT(*) AS collection_count
    FROM user_collections
    GROUP BY fragrance_id
)
SELECT
    f.id                                              AS fragrance_id,
    f.name                                            AS fragrance_name,
    b.name                                            AS brand_name,
    b.type                                            AS brand_type,
    f.gender,
    f.avg_rating,
    f.image_url,
    COALESCE(da.dupe_count, 0)                        AS dupe_appearances,
    COALESCE(ca.collection_count, 0)                  AS collection_appearances,
    COALESCE(da.dupe_count, 0) + COALESCE(ca.collection_count, 0) AS popularity_score
FROM fragrances f
JOIN brands b ON b.id = f.brand_id
LEFT JOIN dupe_appearances       da ON da.fragrance_id = f.id
LEFT JOIN collection_appearances ca ON ca.fragrance_id = f.id
WHERE COALESCE(da.dupe_count, 0) + COALESCE(ca.collection_count, 0) > 0
ORDER BY popularity_score DESC, f.avg_rating DESC NULLS LAST;


-- -----------------------------------------------------------------------------
-- 4. v_fragrance_full
-- -----------------------------------------------------------------------------
-- Purpose: Complete fragrance profile in a single row for the detail page.
--   Nested data (notes, accords) is JSON-aggregated so one SELECT returns the
--   whole profile — no client-side join assembly.
-- Performance: EXPLAIN ANALYZE on Aventus = 0.596ms (all index scans, no seq
--   scans on large tables). MUST be queried with a WHERE clause or LIMIT —
--   SELECT * without a filter builds JSON for all 69,946 rows.
-- Ordering: Notes ordered top → middle → base → other (per standard note pyramid).
--   Accords ordered by strength DESC so dominant accords appear first.
-- Empty-set handling: COALESCE with '[]'::json keeps notes/accords as empty
--   arrays (not NULL) when a fragrance has no note/accord data.
-- -----------------------------------------------------------------------------

CREATE OR REPLACE VIEW v_fragrance_full AS
SELECT
    f.id,
    f.name,
    f.concentration,
    f.gender,
    f.year_released,
    f.description,
    f.avg_rating,
    f.rating_count,
    f.image_url,
    f.fragrantica_url,
    -- Brand as JSON object
    json_build_object(
        'id',      b.id,
        'name',    b.name,
        'type',    b.type,
        'country', b.country
    ) AS brand,
    -- Notes as JSON array (ordered by layer: top → middle → base → other)
    COALESCE((
        SELECT json_agg(
            json_build_object(
                'id',             n.id,
                'name',           n.name,
                'canonical_name', n.canonical_name,
                'layer',          fn.layer
            ) ORDER BY
                CASE fn.layer
                    WHEN 'top'    THEN 1
                    WHEN 'middle' THEN 2
                    WHEN 'base'   THEN 3
                    ELSE 4
                END,
                n.name
        )
        FROM fragrance_notes fn
        JOIN notes n ON n.id = fn.note_id
        WHERE fn.fragrance_id = f.id
    ), '[]'::json) AS notes,
    -- Accords as JSON array (ordered by strength DESC)
    COALESCE((
        SELECT json_agg(
            json_build_object(
                'id',        a.id,
                'name',      a.name,
                'color_hex', a.color_hex,
                'strength',  fa.strength
            ) ORDER BY fa.strength DESC, a.name
        )
        FROM fragrance_accords fa
        JOIN accords a ON a.id = fa.accord_id
        WHERE fa.fragrance_id = f.id
    ), '[]'::json) AS accords,
    -- Cheapest price (uses idx_pl_fragrance_currency)
    (
        SELECT MIN(pl.price)
        FROM price_listings pl
        WHERE pl.fragrance_id = f.id
    ) AS cheapest_price,
    -- Note count (useful for similarity eligibility check)
    (
        SELECT COUNT(*)
        FROM fragrance_notes fn
        WHERE fn.fragrance_id = f.id
    )::int AS note_count,
    -- Accord count
    (
        SELECT COUNT(*)
        FROM fragrance_accords fa
        WHERE fa.fragrance_id = f.id
    )::int AS accord_count
FROM fragrances f
JOIN brands b ON b.id = f.brand_id;


-- =============================================================================
-- End of Day 25 views
-- =============================================================================
