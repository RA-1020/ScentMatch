-- Fuzzy fragrance search RPC
-- Searches brand+name concatenated string via pg_trgm similarity + ILIKE fallback.
-- pg_trgm extension and GIN indexes (idx_fragrances_name_trgm, idx_brands_name_trgm)
-- already exist in scentmatch_schema.sql — do not recreate.

CREATE OR REPLACE FUNCTION search_fragrances_fuzzy(
  search_term  TEXT,
  result_limit INT  DEFAULT 30,
  exclude_id   UUID DEFAULT NULL
)
RETURNS TABLE (
  id               UUID,
  name             TEXT,
  brand_name       TEXT,
  image_url        TEXT,
  concentration    TEXT,
  gender           TEXT,
  similarity_score REAL
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT
    f.id,
    f.name::text,
    b.name::text                             AS brand_name,
    f.image_url,
    f.concentration::text,
    f.gender::text,
    GREATEST(
      similarity(b.name || ' ' || f.name, search_term),
      similarity(f.name, search_term),
      similarity(b.name, search_term)
    )                                        AS similarity_score
  FROM fragrances f
  JOIN brands b ON b.id = f.brand_id
  WHERE
    (exclude_id IS NULL OR f.id <> exclude_id)
    AND (
      f.name ILIKE '%' || search_term || '%'
      OR b.name ILIKE '%' || search_term || '%'
      OR (b.name || ' ' || f.name) ILIKE '%' || search_term || '%'
      OR similarity(b.name || ' ' || f.name, search_term) > 0.1
      OR similarity(f.name, search_term) > 0.15
    )
  ORDER BY similarity_score DESC, f.rating_count DESC NULLS LAST, f.name ASC
  LIMIT result_limit;
$$;

GRANT EXECUTE ON FUNCTION search_fragrances_fuzzy(TEXT, INT, UUID) TO anon, authenticated;
