-- =============================================================================
-- PHASE 2: NOTE SYNONYM FIX (note_families)
-- Mirrors the Phase 1 accord_families pattern for notes.
-- Run in Supabase SQL Editor (copy-paste entire file).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. CREATE note_families TABLE
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS note_families (
    id   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE
);

-- -----------------------------------------------------------------------------
-- 2. ADD family_id FK TO notes
-- -----------------------------------------------------------------------------
ALTER TABLE notes ADD COLUMN IF NOT EXISTS family_id UUID REFERENCES note_families(id);

-- -----------------------------------------------------------------------------
-- 3. INDEX for performance
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_notes_family_id ON notes(family_id) WHERE family_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- 4. SEED FAMILIES + UPDATE notes (one DO block per family)
-- -----------------------------------------------------------------------------

DO $$
DECLARE v_fam_id UUID;
BEGIN
  INSERT INTO note_families (name) VALUES ('pepper') RETURNING id INTO v_fam_id;
  UPDATE notes SET family_id = v_fam_id WHERE id IN (
    'dcf66d82-61d7-405a-9950-1470c5f20939',
    '6535d92c-8251-498c-9e50-36ec89213b8a',
    '77783e0c-68f7-4c2f-91ef-ad8177a245eb',
    'e4fa0376-e480-477d-8a9e-9d6b9fd70546',
    '67fb5b96-6c42-4336-b048-4c6e73b6e11c',
    '17376741-b6b0-4feb-ba30-95e3574cb1e3',
    '8783fece-44a6-4f4a-a563-f115954c25f2',
    '5356a864-1c3b-4fae-b6f9-005d3ff93e2f'
  );
END $$;

DO $$
DECLARE v_fam_id UUID;
BEGIN
  INSERT INTO note_families (name) VALUES ('amber_ambroxan') RETURNING id INTO v_fam_id;
  UPDATE notes SET family_id = v_fam_id WHERE id IN (
    '1e01e006-df78-4b25-b75f-bedaedb9706a',
    '803c0d5a-e5e2-4ab9-98f7-8e37474fc182',
    '1810f5e2-275a-4a51-bc6a-08d56b052891',
    '5842db7e-7aab-4ba9-b6dc-efe99a296d2c',
    'beca77eb-b6eb-4d8f-8cee-c114a93a5788',
    'acfecb96-5439-4c6d-bbf9-b371d56d0126',
    '1b92ef46-62b9-432a-9bab-b46561ed6e18',
    '910b364a-36be-40f9-9695-fee5326b080d',
    '8118917e-2ff0-470d-bcc8-d9d774ef42d8',
    'd911d221-2f6f-4c74-9347-f0fef6f3ec95'
  );
END $$;

DO $$
DECLARE v_fam_id UUID;
BEGIN
  INSERT INTO note_families (name) VALUES ('cedar_wood') RETURNING id INTO v_fam_id;
  UPDATE notes SET family_id = v_fam_id WHERE id IN (
    '03c97654-70db-463a-9db2-6e5558b1cef7',
    'd4432a86-ea60-464e-a8ea-b122d9df1f67',
    '8e010999-0412-45eb-a1e0-a2be65a99e9d',
    'f0b22969-2a8f-4189-8e03-99df6c727c92',
    'f50c3646-3f29-42c1-8516-7b706069e856',
    'b7a40407-71a1-4a79-a518-0eb561f3bee6',
    'a76c7040-27ff-454b-8242-ec71d7410db2',
    'dddfce8e-80b3-40ca-ae5e-20af49ef662e',
    '02affb70-7971-4d24-abb0-5f72836ca25c'
  );
END $$;

DO $$
DECLARE v_fam_id UUID;
BEGIN
  INSERT INTO note_families (name) VALUES ('jasmine') RETURNING id INTO v_fam_id;
  UPDATE notes SET family_id = v_fam_id WHERE id IN (
    '786d0e9c-34b6-4487-ba09-d6339d790941',
    'cbe161d7-e7ab-442a-ae12-1d8c5a724eaf',
    '3acdddf3-139a-4716-83e8-52fc6db4ae8a',
    'ebbdbb75-2265-4788-804d-e1dd1df14541',
    'ae6f49a4-b411-44c7-ae8f-603bfe96c457',
    '8df5013d-fcc5-4765-a3b7-c7b48f8c745d',
    '61525b0a-cc39-4757-90fe-5f5795e4c3f9',
    'd32bcdd2-c6d8-44be-86a7-8e40488c5976',
    'd8a5f11b-aff6-437f-8304-096bb37b8a04',
    '822cdb92-1092-4ca1-bc10-c5970ad2de51',
    'ed0fcf82-4de2-426a-9bf8-b8296f88cc67',
    '44031419-8054-41cd-ae80-8abf4b65e4ee',
    '45d0eb09-8a3d-4bd5-b1d5-953ab4870985'
  );
END $$;

DO $$
DECLARE v_fam_id UUID;
BEGIN
  INSERT INTO note_families (name) VALUES ('musk') RETURNING id INTO v_fam_id;
  UPDATE notes SET family_id = v_fam_id WHERE id IN (
    'efa8e8d6-1bbb-4399-afa7-9f00f7e721cd',
    'b15edea7-09c9-4cae-859a-b7a99dd8f600',
    '94f1c2ff-a5f4-44dc-a076-28dc9eb75896',
    'c28fb3f3-6302-426f-9b7f-12e152ac3671',
    '4411ffdf-318d-44e1-9f1e-335227487a88',
    'f39f4cef-79f1-4b45-a965-6e1e9371bf30',
    '98cd34aa-b04e-474d-9d7b-6e8646194e25'
  );
END $$;

DO $$
DECLARE v_fam_id UUID;
BEGIN
  INSERT INTO note_families (name) VALUES ('rose') RETURNING id INTO v_fam_id;
  UPDATE notes SET family_id = v_fam_id WHERE id IN (
    '86cfc5e7-b26b-44aa-85f8-0a5eb0da8739',
    'b378c5f7-2697-4fef-8d84-69b14697d30e',
    'a0ca3309-3e16-4523-a5fe-821e9da7f6a1',
    'f4dc90ae-c98e-48aa-b4f1-d972438f1298',
    'e0da0d89-e87c-4851-ab06-a1a346fe84f1',
    '5a552b14-aa56-452d-940c-6f0b57f488a5',
    '3296a603-d819-4f16-aa9f-7492c825f96a',
    '0b6d7696-7c79-4e3f-b2b3-5769fb695f1f',
    'ebca1cf2-7fff-46fc-8a88-d052e5089cf7',
    '96a42cb4-1895-4052-ad47-b0c20a1f6ef6',
    '6a161592-c302-4ec8-9220-48fb7ac4b97c',
    'd9674194-8c83-4269-a854-ff4a7be5273a',
    'de805f19-fc20-4430-aa29-725ec625b909',
    'c13313a4-e3b7-4c93-acaf-893a245bf891',
    'a27d64ae-08b0-415c-a25f-950d2a3597b0',
    '4bcc1e7d-102b-4060-afcc-0546e73cb4c7',
    'eb6e40b0-cc73-4532-942c-8bd9910e6313',
    '9b861764-0bde-4587-ac61-f3df83de6b3e',
    'dcc55b51-e572-425e-a1d5-232fab8b5fea',
    '807f5bc7-1e09-41bb-b4a9-8a1eff9fa3db',
    'cd2c2583-3616-4f64-9134-94739ba729e9'
  );
END $$;

DO $$
DECLARE v_fam_id UUID;
BEGIN
  INSERT INTO note_families (name) VALUES ('sandalwood') RETURNING id INTO v_fam_id;
  UPDATE notes SET family_id = v_fam_id WHERE id IN (
    'f06f543d-6055-4453-a621-273bbb1e4350',
    'f7365c34-5871-47c7-864b-c38fc2f426c4',
    'e6cc83a9-9809-4119-a17a-a51e37b2bead',
    '585941aa-98b5-4cf3-895a-c05bcd6852b7'
  );
END $$;

DO $$
DECLARE v_fam_id UUID;
BEGIN
  INSERT INTO note_families (name) VALUES ('vetiver') RETURNING id INTO v_fam_id;
  UPDATE notes SET family_id = v_fam_id WHERE id IN (
    '22b052f7-e55e-4d29-b493-cfa6fc1fc8b5',
    '11371ec6-7e4e-4024-aa5e-8963c3327662',
    '60cf86c6-5b6e-4545-9be9-b4879cdc741a',
    '5f3cd357-bfec-47c8-807e-1ad2bf9b6d49',
    'd2efbb34-8600-46d3-9e77-c4a44f16e5b8'
  );
END $$;

DO $$
DECLARE v_fam_id UUID;
BEGIN
  INSERT INTO note_families (name) VALUES ('patchouli') RETURNING id INTO v_fam_id;
  UPDATE notes SET family_id = v_fam_id WHERE id IN (
    'da404d27-45f3-4608-b29e-3dc5b08f7a8e',
    '31ba7865-06c9-43ee-9127-66c303a58f56',
    'c719a1bb-2367-4b67-b4ec-140a416ea5aa',
    'e1ca138b-d4d6-4453-a92a-0e03fd14ce82',
    'f6ed39b8-1eea-4883-9c6e-445859b601c6'
  );
END $$;

DO $$
DECLARE v_fam_id UUID;
BEGIN
  INSERT INTO note_families (name) VALUES ('vanilla') RETURNING id INTO v_fam_id;
  UPDATE notes SET family_id = v_fam_id WHERE id IN (
    '0dd18f40-5098-4db2-92b5-f8521674a8e0',
    'ffb90330-8d03-452c-a5e5-fcb2df233f7c',
    '1adbba88-ce58-4a75-8fdd-c15e524b6cba',
    'fd44ba4e-a132-4b1e-aa36-afcfaa215f00',
    'd62c321c-14bd-4281-820e-f1f98c8e22ee',
    '184b30f7-a440-4672-b77e-4058fb02993f',
    '36fd5151-2dc6-4419-95e0-490e062b6efe',
    '4e6738e6-f65a-4adb-9211-30065fb93357'
  );
END $$;

DO $$
DECLARE v_fam_id UUID;
BEGIN
  INSERT INTO note_families (name) VALUES ('iris_orris') RETURNING id INTO v_fam_id;
  UPDATE notes SET family_id = v_fam_id WHERE id IN (
    '542fc97b-363e-4045-bd56-24ac12a85924',
    'f90cc450-f049-4059-9580-fbaf1f2b62f8',
    'e17b46b3-1de5-4fff-aad6-bd406e7986e3',
    '55f5676e-b64a-4c84-bb1f-18af762e6bdc',
    '6ddda977-13f2-4391-aeb8-0ee699467189',
    '09af8d33-3396-43fa-8041-f9c1ca99f3bb',
    'e2fe3b49-ede9-40b9-b8e3-25c95a255717'
  );
END $$;

DO $$
DECLARE v_fam_id UUID;
BEGIN
  INSERT INTO note_families (name) VALUES ('oakmoss') RETURNING id INTO v_fam_id;
  UPDATE notes SET family_id = v_fam_id WHERE id IN (
    'eaf0c2fe-fed3-4864-95c2-d64ee145b23d',
    'be73f6ca-c248-445a-a1f0-7131297aadca',
    '9ee1fd28-b082-4be0-a12f-00effc1eefa8'
  );
END $$;

DO $$
DECLARE v_fam_id UUID;
BEGIN
  INSERT INTO note_families (name) VALUES ('bergamot') RETURNING id INTO v_fam_id;
  UPDATE notes SET family_id = v_fam_id WHERE id IN (
    '78dada40-82a0-4e56-a54a-3ac8bef5ae70',
    'f87e5328-28f3-4e25-849f-b6742a8ad680',
    '0cfdf020-4f41-4af9-b3f7-329e07787aca'
  );
END $$;

-- -----------------------------------------------------------------------------
-- 5. REWRITE find_dupes() — note family-aware
--    Keeps Phase 1 accord family logic (COALESCE on accord family_id) intact.
-- -----------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.find_dupes(uuid, integer, integer);

CREATE OR REPLACE FUNCTION public.find_dupes(
    p_target_id  UUID,
    p_min_shared INT  DEFAULT 2,
    p_max_results INT DEFAULT 20
)
RETURNS TABLE(
    frag_id            UUID,
    fragrance_name     CHARACTER VARYING,
    brand_name         CHARACTER VARYING,
    brand_type         TEXT,
    frag_gender        TEXT,
    frag_concentration TEXT,
    frag_avg_rating    NUMERIC,
    shared_notes       BIGINT,
    shared_accords     BIGINT,
    note_sim           NUMERIC,
    accord_sim         NUMERIC,
    conc_bonus         INTEGER,
    gender_bonus       INTEGER,
    final_score        NUMERIC,
    cheapest_price     NUMERIC,
    price_currency     CHARACTER VARYING,
    price_size_ml      INTEGER
)
LANGUAGE plpgsql
AS $function$
BEGIN
    RETURN QUERY
    WITH
    -- Phase 2: include note family_key for synonym collapsing
    input_notes AS (
        SELECT fn.note_id, COALESCE(n.family_id, n.id) AS family_key
        FROM fragrance_notes fn
        JOIN notes n ON n.id = fn.note_id
        WHERE fn.fragrance_id = p_target_id
        LIMIT 30
    ),
    -- Denominator: count DISTINCT family groups (not raw notes)
    input_note_count AS (
        SELECT COUNT(DISTINCT family_key)::NUMERIC AS total FROM input_notes
    ),
    -- Phase 1 accord logic — unchanged
    input_accord_groups AS (
        SELECT DISTINCT COALESCE(a.family_id, a.id) AS group_id
        FROM fragrance_accords fa
        JOIN accords a ON a.id = fa.accord_id
        WHERE fa.fragrance_id = p_target_id
    ),
    input_accord_count AS (
        SELECT COUNT(*)::NUMERIC AS total FROM input_accord_groups
    ),
    input_fragrance AS (
        SELECT f.concentration AS inf_conc, f.gender AS inf_gender
        FROM fragrances f
        WHERE f.id = p_target_id
    ),
    -- Phase 2: match candidates by note family group, not raw note_id
    note_matches AS (
        SELECT
            fn.fragrance_id AS nm_frag_id,
            COUNT(DISTINCT COALESCE(n_cand.family_id, n_cand.id)) AS nm_shared
        FROM fragrance_notes fn
        JOIN notes n_cand ON n_cand.id = fn.note_id
        JOIN input_notes inp ON COALESCE(n_cand.family_id, n_cand.id) = inp.family_key
        WHERE fn.fragrance_id != p_target_id
        GROUP BY fn.fragrance_id
        HAVING COUNT(DISTINCT COALESCE(n_cand.family_id, n_cand.id)) >= p_min_shared
    ),
    -- Phase 1 accord logic — unchanged
    candidate_accord_groups AS (
        SELECT DISTINCT
            fa.fragrance_id             AS cag_frag_id,
            COALESCE(a.family_id, a.id) AS group_id
        FROM fragrance_accords fa
        JOIN accords a ON a.id = fa.accord_id
        WHERE fa.fragrance_id != p_target_id
    ),
    accord_matches AS (
        SELECT
            cag.cag_frag_id AS am_frag_id,
            COUNT(*)        AS am_shared
        FROM candidate_accord_groups cag
        INNER JOIN input_accord_groups iag ON iag.group_id = cag.group_id
        GROUP BY cag.cag_frag_id
    ),
    scored AS (
        SELECT
            nm.nm_frag_id,
            nm.nm_shared,
            COALESCE(am.am_shared, 0)                                           AS sc_accord_shared,
            inc.total                                                            AS sc_note_total,
            iac.total                                                            AS sc_accord_total,
            ROUND((nm.nm_shared::NUMERIC / NULLIF(inc.total, 0)) * 100, 2)     AS sc_note_sim,
            CASE
                WHEN iac.total > 0 THEN
                    ROUND((COALESCE(am.am_shared, 0)::NUMERIC / iac.total) * 100, 2)
                ELSE 0
            END                                                                  AS sc_accord_sim,
            CASE
                WHEN inf.inf_conc IS NOT NULL
                 AND inf.inf_conc = f.concentration THEN 5
                ELSE 0
            END                                                                  AS sc_conc_bonus,
            CASE WHEN inf.inf_gender = f.gender THEN 3 ELSE 0 END              AS sc_gender_bonus
        FROM note_matches nm
        LEFT JOIN accord_matches   am  ON am.am_frag_id  = nm.nm_frag_id
        CROSS JOIN input_note_count    inc
        CROSS JOIN input_accord_count  iac
        CROSS JOIN input_fragrance     inf
        JOIN fragrances f ON f.id = nm.nm_frag_id
        WHERE inc.total > 0
    )
    SELECT
        s.nm_frag_id,
        f.name,
        b.name,
        b.type::TEXT,
        f.gender::TEXT,
        f.concentration::TEXT,
        f.avg_rating,
        s.nm_shared,
        s.sc_accord_shared,
        s.sc_note_sim,
        s.sc_accord_sim,
        s.sc_conc_bonus,
        s.sc_gender_bonus,
        LEAST(
            CASE
                WHEN s.sc_accord_total > 0 THEN
                    ROUND((s.sc_note_sim + 2 * s.sc_accord_sim) / 3, 2)
                ELSE s.sc_note_sim
            END + s.sc_conc_bonus + s.sc_gender_bonus,
            100
        ),
        p.p_price,
        p.p_currency,
        p.p_size_ml
    FROM scored s
    JOIN fragrances f ON f.id = s.nm_frag_id
    JOIN brands     b ON b.id = f.brand_id
    LEFT JOIN LATERAL (
        SELECT
            pl.price    AS p_price,
            pl.currency AS p_currency,
            pl.size_ml  AS p_size_ml
        FROM price_listings pl
        WHERE pl.fragrance_id = s.nm_frag_id
        ORDER BY pl.price ASC
        LIMIT 1
    ) p ON true
    ORDER BY
        LEAST(
            CASE
                WHEN s.sc_accord_total > 0 THEN
                    ROUND((s.sc_note_sim + 2 * s.sc_accord_sim) / 3, 2)
                ELSE s.sc_note_sim
            END + s.sc_conc_bonus + s.sc_gender_bonus,
            100
        ) DESC,
        f.name ASC
    LIMIT p_max_results;
END;
$function$;

GRANT EXECUTE ON FUNCTION public.find_dupes(uuid, integer, integer) TO anon, authenticated;

-- -----------------------------------------------------------------------------
-- 6. REWRITE compute_algo_score() — note family-aware
--    Keeps Phase 1 accord family logic intact.
-- -----------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.compute_algo_score(uuid, uuid);

CREATE OR REPLACE FUNCTION public.compute_algo_score(
    p_original_id UUID,
    p_dupe_id     UUID
)
RETURNS NUMERIC
LANGUAGE plpgsql
AS $function$
DECLARE
    v_note_sim     NUMERIC;
    v_accord_sim   NUMERIC;
    v_conc_bonus   INT;
    v_gender_bonus INT;
    v_accord_total NUMERIC;
    v_note_total   NUMERIC;
    v_shared_notes NUMERIC;
    v_shared_acc   NUMERIC;
    v_score        NUMERIC;
BEGIN
    -- Phase 2: count DISTINCT note family groups of original
    v_note_total := (
        SELECT COUNT(DISTINCT COALESCE(n.family_id, n.id))::NUMERIC
        FROM fragrance_notes fn
        JOIN notes n ON n.id = fn.note_id
        WHERE fn.fragrance_id = p_original_id
    );

    -- Phase 2: count DISTINCT shared note family groups
    v_shared_notes := (
        SELECT COUNT(DISTINCT COALESCE(n_d.family_id, n_d.id))::NUMERIC
        FROM fragrance_notes fn_d
        JOIN notes n_d ON n_d.id = fn_d.note_id
        WHERE fn_d.fragrance_id = p_dupe_id
          AND COALESCE(n_d.family_id, n_d.id) IN (
              SELECT DISTINCT COALESCE(n_o.family_id, n_o.id)
              FROM fragrance_notes fn_o
              JOIN notes n_o ON n_o.id = fn_o.note_id
              WHERE fn_o.fragrance_id = p_original_id
          )
    );

    IF v_note_total > 0 THEN
        v_note_sim := ROUND((v_shared_notes / v_note_total) * 100, 2);
    ELSE
        v_note_sim := 0;
    END IF;

    -- Phase 1 accord logic — unchanged
    v_accord_total := (
        SELECT COUNT(*)::NUMERIC
        FROM (
            SELECT DISTINCT COALESCE(a.family_id, a.id)
            FROM fragrance_accords fa
            JOIN accords a ON a.id = fa.accord_id
            WHERE fa.fragrance_id = p_original_id
        ) sub
    );

    IF v_accord_total > 0 THEN
        v_shared_acc := (
            SELECT COUNT(*)::NUMERIC
            FROM (
                SELECT DISTINCT COALESCE(a.family_id, a.id) AS grp
                FROM fragrance_accords fa
                JOIN accords a ON a.id = fa.accord_id
                WHERE fa.fragrance_id = p_dupe_id
            ) dg
            WHERE dg.grp IN (
                SELECT DISTINCT COALESCE(a2.family_id, a2.id)
                FROM fragrance_accords fa2
                JOIN accords a2 ON a2.id = fa2.accord_id
                WHERE fa2.fragrance_id = p_original_id
            )
        );
        v_accord_sim := ROUND((v_shared_acc / v_accord_total) * 100, 2);
    ELSE
        v_accord_sim := 0;
    END IF;

    v_conc_bonus := (
        SELECT CASE
            WHEN fo.concentration IS NOT NULL
             AND fo.concentration = fd.concentration THEN 5
            ELSE 0
        END
        FROM fragrances fo, fragrances fd
        WHERE fo.id = p_original_id AND fd.id = p_dupe_id
    );

    v_gender_bonus := (
        SELECT CASE
            WHEN fo.gender = fd.gender THEN 3
            ELSE 0
        END
        FROM fragrances fo, fragrances fd
        WHERE fo.id = p_original_id AND fd.id = p_dupe_id
    );

    v_score := LEAST(
        CASE
            WHEN v_accord_total > 0 THEN
                ROUND((COALESCE(v_note_sim, 0) + 2 * COALESCE(v_accord_sim, 0)) / 3, 2)
            ELSE
                COALESCE(v_note_sim, 0)
        END + COALESCE(v_conc_bonus, 0) + COALESCE(v_gender_bonus, 0),
        100
    );

    RETURN COALESCE(v_score, 0);
END;
$function$;

GRANT EXECUTE ON FUNCTION public.compute_algo_score(uuid, uuid) TO anon, authenticated;

-- -----------------------------------------------------------------------------
-- VALIDATION (run manually after migration)
-- -----------------------------------------------------------------------------

-- Check family assignments (expect 13 rows with correct note counts):
-- SELECT nf.name AS family, COUNT(*) AS note_count
-- FROM note_families nf
-- JOIN notes n ON n.family_id = nf.id
-- GROUP BY nf.name
-- ORDER BY note_count DESC;

-- Smoke test: find dupes for a known fragrance (replace UUID with Sauvage's ID):
-- SELECT fragrance_name, brand_name, shared_notes, note_sim, accord_sim, final_score
-- FROM find_dupes('<sauvage-uuid>', 2, 10);
