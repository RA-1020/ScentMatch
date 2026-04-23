-- =============================================================================
-- Day 23 — Stored Procedures
-- =============================================================================
-- Date:    2026-04-19
-- Author:  Rohaan Ahmad (CMS 429399)
--
-- Functions:
--   1. find_dupes(p_target_id, p_min_shared, p_max_results) — weighted similarity search
--   2. compute_algo_score(p_orig_id, p_dupe_id) — pairwise scoring for dupe_pairs trigger
--   3. get_fragrance_profile(p_frag_id) — full fragrance detail as JSON
--
-- All functions: SECURITY INVOKER, STABLE, GRANT to anon + authenticated
-- search_fragrances() deliberately omitted — PostgREST handles search natively
-- =============================================================================

-- Performance indexes (added Day 23)
CREATE INDEX IF NOT EXISTS idx_fn_note_frag ON fragrance_notes(note_id, fragrance_id);
CREATE INDEX IF NOT EXISTS idx_fa_accord_frag ON fragrance_accords(accord_id, fragrance_id);

-- =============================================================================
-- 1. find_dupes
-- =============================================================================

CREATE OR REPLACE FUNCTION public.find_dupes(p_target_id uuid, p_min_shared integer DEFAULT 2, p_max_results integer DEFAULT 20)
 RETURNS TABLE(fragrance_id uuid, fragrance_name text, brand_name text, brand_type text, gender text, concentration text, avg_rating numeric, image_url text, shared_notes integer, shared_accords integer, note_sim numeric, accord_sim numeric, conc_bonus integer, gender_bonus integer, final_score numeric)
 LANGUAGE plpgsql
 STABLE
 SET statement_timeout TO '10s'
AS $function$
DECLARE
    v_note_count  INT;
    v_accord_count INT;
    v_conc        concentration_type;
    v_gender      gender_type;
    v_note_ids    UUID[];
    v_accord_ids  UUID[];
BEGIN
    SELECT f.concentration, f.gender
    INTO v_conc, v_gender
    FROM fragrances f
    WHERE f.id = p_target_id;

    IF NOT FOUND THEN RETURN; END IF;

    -- Materialize input notes into array
    SELECT array_agg(fn.note_id), COUNT(*)::int
    INTO v_note_ids, v_note_count
    FROM fragrance_notes fn
    WHERE fn.fragrance_id = p_target_id;

    IF v_note_count = 0 THEN RETURN; END IF;

    -- Materialize input accords into array
    SELECT array_agg(fa.accord_id), COUNT(*)::int
    INTO v_accord_ids, v_accord_count
    FROM fragrance_accords fa
    WHERE fa.fragrance_id = p_target_id;

    RETURN QUERY
    WITH note_matches AS (
        SELECT
            fn.fragrance_id AS cand_id,
            COUNT(*)::int AS n_shared
        FROM fragrance_notes fn
        WHERE fn.note_id = ANY(v_note_ids)
          AND fn.fragrance_id != p_target_id
        GROUP BY fn.fragrance_id
        HAVING COUNT(*) >= p_min_shared
    ),
    accord_matches AS (
        SELECT
            fa.fragrance_id AS cand_id,
            COUNT(*)::int AS a_shared
        FROM fragrance_accords fa
        INNER JOIN note_matches nm ON nm.cand_id = fa.fragrance_id
        WHERE fa.accord_id = ANY(v_accord_ids)
        GROUP BY fa.fragrance_id
    )
    SELECT
        nm.cand_id,
        f.name::text,
        b.name::text,
        b.type::text,
        f.gender::text,
        f.concentration::text,
        f.avg_rating,
        f.image_url::text,
        nm.n_shared,
        COALESCE(am.a_shared, 0),
        ROUND((nm.n_shared::numeric / v_note_count) * 100, 2),
        CASE
            WHEN v_accord_count > 0 THEN
                ROUND((COALESCE(am.a_shared, 0)::numeric / v_accord_count) * 100, 2)
            ELSE 0
        END,
        CASE
            WHEN v_conc IS NOT NULL AND f.concentration IS NOT NULL
                 AND v_conc = f.concentration
            THEN 5 ELSE 0
        END,
        CASE
            WHEN v_gender = f.gender THEN 3 ELSE 0
        END,
        LEAST(
            CASE
                WHEN v_accord_count > 0 THEN
                    ROUND((
                        ROUND((nm.n_shared::numeric / v_note_count) * 100, 2)
                        + 2 * ROUND((COALESCE(am.a_shared, 0)::numeric / v_accord_count) * 100, 2)
                    ) / 3, 2)
                ELSE ROUND((nm.n_shared::numeric / v_note_count) * 100, 2)
            END
            + CASE WHEN v_conc IS NOT NULL AND f.concentration IS NOT NULL AND v_conc = f.concentration THEN 5 ELSE 0 END
            + CASE WHEN v_gender = f.gender THEN 3 ELSE 0 END,
            100
        )::numeric
    FROM note_matches nm
    LEFT JOIN accord_matches am ON am.cand_id = nm.cand_id
    JOIN fragrances f ON f.id = nm.cand_id
    JOIN brands b ON b.id = f.brand_id
    ORDER BY 15 DESC, nm.n_shared DESC
    LIMIT p_max_results;
END;
$function$;

GRANT EXECUTE ON FUNCTION public.find_dupes(uuid, integer, integer) TO anon, authenticated;

-- =============================================================================
-- 2. compute_algo_score
-- =============================================================================

CREATE OR REPLACE FUNCTION public.compute_algo_score(p_orig_id uuid, p_dupe_id uuid)
 RETURNS numeric
 LANGUAGE plpgsql
 STABLE
AS $function$
DECLARE
    v_orig_note_count  INT;
    v_orig_accord_count INT;
    v_shared_notes     INT;
    v_shared_accords   INT;
    v_note_sim         NUMERIC;
    v_accord_sim       NUMERIC;
    v_conc_bonus       INT := 0;
    v_gender_bonus     INT := 0;
    v_orig_conc        concentration_type;
    v_dupe_conc        concentration_type;
    v_orig_gender      gender_type;
    v_dupe_gender      gender_type;
    v_final            NUMERIC;
BEGIN
    SELECT concentration, gender INTO v_orig_conc, v_orig_gender
    FROM fragrances WHERE id = p_orig_id;
    IF NOT FOUND THEN RETURN 0; END IF;

    SELECT concentration, gender INTO v_dupe_conc, v_dupe_gender
    FROM fragrances WHERE id = p_dupe_id;
    IF NOT FOUND THEN RETURN 0; END IF;

    SELECT COUNT(*) INTO v_orig_note_count
    FROM fragrance_notes WHERE fragrance_id = p_orig_id;

    IF v_orig_note_count = 0 THEN RETURN 0; END IF;

    SELECT COUNT(*) INTO v_shared_notes
    FROM fragrance_notes fn1
    INNER JOIN fragrance_notes fn2
        ON fn1.note_id = fn2.note_id
    WHERE fn1.fragrance_id = p_orig_id
      AND fn2.fragrance_id = p_dupe_id;

    v_note_sim := ROUND((v_shared_notes::numeric / v_orig_note_count) * 100, 2);

    SELECT COUNT(*) INTO v_orig_accord_count
    FROM fragrance_accords WHERE fragrance_id = p_orig_id;

    IF v_orig_accord_count > 0 THEN
        SELECT COUNT(*) INTO v_shared_accords
        FROM fragrance_accords fa1
        INNER JOIN fragrance_accords fa2
            ON fa1.accord_id = fa2.accord_id
        WHERE fa1.fragrance_id = p_orig_id
          AND fa2.fragrance_id = p_dupe_id;

        v_accord_sim := ROUND((v_shared_accords::numeric / v_orig_accord_count) * 100, 2);
    ELSE
        v_accord_sim := 0;
        v_shared_accords := 0;
    END IF;

    IF v_orig_conc IS NOT NULL AND v_dupe_conc IS NOT NULL
       AND v_orig_conc = v_dupe_conc THEN
        v_conc_bonus := 5;
    END IF;

    IF v_orig_gender = v_dupe_gender THEN
        v_gender_bonus := 3;
    END IF;

    IF v_orig_accord_count > 0 THEN
        v_final := ROUND((v_note_sim + 2 * v_accord_sim) / 3, 2)
                   + v_conc_bonus + v_gender_bonus;
    ELSE
        v_final := v_note_sim + v_conc_bonus + v_gender_bonus;
    END IF;

    RETURN LEAST(v_final, 100)::DECIMAL(5,2);
END;
$function$;

GRANT EXECUTE ON FUNCTION public.compute_algo_score(uuid, uuid) TO anon, authenticated;

-- =============================================================================
-- 3. get_fragrance_profile
-- =============================================================================

CREATE OR REPLACE FUNCTION public.get_fragrance_profile(p_frag_id uuid)
 RETURNS json
 LANGUAGE plpgsql
 STABLE
AS $function$
DECLARE
    v_result JSON;
BEGIN
    SELECT json_build_object(
        'id', f.id,
        'name', f.name,
        'concentration', f.concentration,
        'gender', f.gender,
        'year_released', f.year_released,
        'description', f.description,
        'avg_rating', f.avg_rating,
        'rating_count', f.rating_count,
        'image_url', f.image_url,
        'brand', json_build_object(
            'id', b.id,
            'name', b.name,
            'type', b.type,
            'country', b.country
        ),
        'notes', COALESCE((
            SELECT json_agg(
                json_build_object(
                    'id', n.id,
                    'name', n.name,
                    'canonical_name', n.canonical_name,
                    'layer', fn.layer
                ) ORDER BY
                    CASE fn.layer
                        WHEN 'top' THEN 1
                        WHEN 'middle' THEN 2
                        WHEN 'base' THEN 3
                        ELSE 4
                    END,
                    n.name
            )
            FROM fragrance_notes fn
            JOIN notes n ON n.id = fn.note_id
            WHERE fn.fragrance_id = f.id
        ), '[]'::json),
        'accords', COALESCE((
            SELECT json_agg(
                json_build_object(
                    'id', a.id,
                    'name', a.name,
                    'color_hex', a.color_hex,
                    'strength', fa.strength
                ) ORDER BY fa.strength DESC, a.name
            )
            FROM fragrance_accords fa
            JOIN accords a ON a.id = fa.accord_id
            WHERE fa.fragrance_id = f.id
        ), '[]'::json),
        'seasons', COALESCE((
            SELECT json_agg(
                json_build_object('id', s.id, 'name', s.name)
                ORDER BY s.name
            )
            FROM fragrance_seasons fs
            JOIN seasons s ON s.id = fs.season_id
            WHERE fs.fragrance_id = f.id
        ), '[]'::json),
        'occasions', COALESCE((
            SELECT json_agg(
                json_build_object('id', o.id, 'name', o.name)
                ORDER BY o.name
            )
            FROM fragrance_occasions fo
            JOIN occasions o ON o.id = fo.occasion_id
            WHERE fo.fragrance_id = f.id
        ), '[]'::json),
        'prices', COALESCE((
            SELECT json_agg(
                json_build_object(
                    'id', pl.id,
                    'price', pl.price,
                    'currency', pl.currency,
                    'size_ml', pl.size_ml,
                    'last_updated', pl.last_updated,
                    'retailer', json_build_object(
                        'id', r.id,
                        'name', r.name,
                        'url', r.url
                    )
                ) ORDER BY pl.price ASC
            )
            FROM price_listings pl
            JOIN retailers r ON r.id = pl.retailer_id
            WHERE pl.fragrance_id = f.id
        ), '[]'::json)
    ) INTO v_result
    FROM fragrances f
    JOIN brands b ON b.id = f.brand_id
    WHERE f.id = p_frag_id;

    RETURN v_result;
END;
$function$;

GRANT EXECUTE ON FUNCTION public.get_fragrance_profile(uuid) TO anon, authenticated;

-- find_dupes statement timeout (also set inline via SET clause above)
ALTER FUNCTION public.find_dupes(uuid, integer, integer) SET statement_timeout = '10s';
