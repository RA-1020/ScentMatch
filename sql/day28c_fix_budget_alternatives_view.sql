-- =============================================================================
-- Day 28c — Fix v_budget_alternatives missing status filter
--
-- Bug: v_budget_alternatives had no WHERE dp.status = 'approved' clause.
-- Pending and rejected pairs with price data would bleed into the Budget Finds
-- homepage section (filtered only by algo_score >= 70 at the query level).
--
-- v_top_dupes already had the status filter baked in — this brings
-- v_budget_alternatives in line with that pattern.
-- =============================================================================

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
WHERE dp.status = 'approved'                       -- only approved pairs
  AND orig_price.min_price > dupe_price.min_price  -- dupe must actually be cheaper
ORDER BY savings_percentage DESC;
