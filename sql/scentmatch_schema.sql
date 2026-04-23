-- ============================================================
-- ScentMatch: Complete Database Schema
-- Run in Supabase SQL Editor (in order, top to bottom)
-- ============================================================
-- Tables: 18 | ENUMs: 6 | Extensions: 1
-- Trigger functions: 2 (updated_at, reverse-pair check)
-- Triggers: 19 (18 updated_at + 1 reverse-pair)
-- Indexes: 20 custom (+ automatic PK/UNIQUE indexes)
-- ============================================================


-- ============================================================
-- 0. EXTENSIONS
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "pg_trgm";   -- fuzzy search via GIN indexes
-- uuid-ossp / pgcrypto not needed: gen_random_uuid() is built-in since PG 13


-- ============================================================
-- 1. ENUM TYPES
-- ============================================================

CREATE TYPE brand_type         AS ENUM ('designer', 'niche', 'clone_house');
CREATE TYPE concentration_type AS ENUM ('EDT', 'EDP', 'Parfum', 'Cologne', 'Extrait');
CREATE TYPE gender_type        AS ENUM ('male', 'female', 'unisex');
CREATE TYPE note_layer         AS ENUM ('top', 'middle', 'base');
CREATE TYPE dupe_status        AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE collection_type    AS ENUM ('owned', 'wishlist', 'tried');


-- ============================================================
-- 2. UTILITY: auto-update updated_at trigger function
-- ============================================================
-- Applied to every table that has an updated_at column.
-- Fires BEFORE UPDATE so the new row already has the timestamp.

CREATE OR REPLACE FUNCTION fn_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;


-- ============================================================
-- 3. TABLES (dependency order)
-- ============================================================


-- ----------------------
-- 3.1  brands
-- ----------------------

CREATE TABLE brands (
    id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    name       VARCHAR(255) NOT NULL UNIQUE,
    country    VARCHAR(100),                          -- nullable, ~90% NULL
    type       brand_type  NOT NULL DEFAULT 'designer',
    logo_url   TEXT,                                  -- nullable, future addition
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_brands_updated_at
    BEFORE UPDATE ON brands
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();


-- ----------------------
-- 3.2  fragrances
-- ----------------------

CREATE TABLE fragrances (
    id              UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    brand_id        UUID          NOT NULL REFERENCES brands(id) ON DELETE CASCADE,
    name            VARCHAR(500)  NOT NULL,
    concentration   concentration_type,                -- nullable if not parseable
    gender          gender_type   NOT NULL DEFAULT 'unisex',
    year_released   SMALLINT      CHECK (year_released BETWEEN 1900 AND 2030),
    description     TEXT,
    avg_rating      DECIMAL(3,2)  CHECK (avg_rating BETWEEN 1.0 AND 5.0),
    rating_count    INT           CHECK (rating_count >= 0),
    fragrantica_url TEXT          UNIQUE,              -- nullable but unique when present
    image_url       TEXT,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_fragrances_updated_at
    BEFORE UPDATE ON fragrances
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();


-- ----------------------
-- 3.3  notes
-- ----------------------

CREATE TABLE notes (
    id              UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    name            VARCHAR(255) NOT NULL UNIQUE,
    canonical_name  VARCHAR(255) NOT NULL UNIQUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_notes_updated_at
    BEFORE UPDATE ON notes
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();


-- ----------------------
-- 3.4  accords
-- ----------------------

CREATE TABLE accords (
    id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    name       VARCHAR(100) NOT NULL UNIQUE,
    color_hex  CHAR(7)     NOT NULL DEFAULT '#808080',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_accords_updated_at
    BEFORE UPDATE ON accords
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();


-- ----------------------
-- 3.5  perfumers
-- ----------------------

CREATE TABLE perfumers (
    id         UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    name       VARCHAR(255) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_perfumers_updated_at
    BEFORE UPDATE ON perfumers
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();


-- ----------------------
-- 3.6  seasons
-- ----------------------

CREATE TABLE seasons (
    id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    name       VARCHAR(50) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_seasons_updated_at
    BEFORE UPDATE ON seasons
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- ----------------------
-- 3.7  occasions
-- ----------------------

CREATE TABLE occasions (
    id         UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    name       VARCHAR(100) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_occasions_updated_at
    BEFORE UPDATE ON occasions
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- ----------------------
-- 3.8  retailers
-- ----------------------

CREATE TABLE retailers (
    id         UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    name       VARCHAR(255) NOT NULL UNIQUE,
    url        TEXT,
    country    VARCHAR(100),
    created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_retailers_updated_at
    BEFORE UPDATE ON retailers
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();


-- ----------------------
-- 3.9  profiles
-- ----------------------
-- Linked 1:1 to Supabase auth.users.
-- The on_auth_user_created trigger (Week 3, Day 17) will auto-insert rows here.

CREATE TABLE profiles (
    id         UUID        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    username   VARCHAR(50) NOT NULL UNIQUE CHECK (length(username) >= 3),
    avatar_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_profiles_updated_at
    BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();


-- ----------------------
-- 3.10  fragrance_notes (Junction — M:N)
-- ----------------------
-- Surrogate PK because `layer` is nullable (can't be in composite PK).
-- UNIQUE on (fragrance_id, note_id) only — layer is metadata, not uniqueness.
-- See: Day 3 Audit → fragrance_notes UNIQUE Fix rationale.

CREATE TABLE fragrance_notes (
    id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    fragrance_id UUID        NOT NULL REFERENCES fragrances(id) ON DELETE CASCADE,
    note_id      UUID        NOT NULL REFERENCES notes(id)      ON DELETE CASCADE,
    layer        note_layer,                                     -- nullable
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (fragrance_id, note_id)
);

CREATE TRIGGER trg_fragrance_notes_updated_at
    BEFORE UPDATE ON fragrance_notes
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();


-- ----------------------
-- 3.11  fragrance_accords (Junction — M:N)
-- ----------------------
-- Surrogate PK because it has an extra data column (strength).

CREATE TABLE fragrance_accords (
    id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    fragrance_id UUID        NOT NULL REFERENCES fragrances(id) ON DELETE CASCADE,
    accord_id    UUID        NOT NULL REFERENCES accords(id)    ON DELETE CASCADE,
    strength     INT         NOT NULL DEFAULT 3 CHECK (strength BETWEEN 1 AND 5),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (fragrance_id, accord_id)
);

CREATE TRIGGER trg_fragrance_accords_updated_at
    BEFORE UPDATE ON fragrance_accords
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();


-- ----------------------
-- 3.12  fragrance_seasons (Junction — M:N)
-- ----------------------
-- Pure link table. Composite PK (both FKs are NOT NULL).

CREATE TABLE fragrance_seasons (
    fragrance_id UUID        NOT NULL REFERENCES fragrances(id) ON DELETE CASCADE,
    season_id    UUID        NOT NULL REFERENCES seasons(id)    ON DELETE CASCADE,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (fragrance_id, season_id)
);

CREATE TRIGGER trg_fragrance_seasons_updated_at
    BEFORE UPDATE ON fragrance_seasons
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();


-- ----------------------
-- 3.13  fragrance_occasions (Junction — M:N)
-- ----------------------

CREATE TABLE fragrance_occasions (
    fragrance_id UUID        NOT NULL REFERENCES fragrances(id) ON DELETE CASCADE,
    occasion_id  UUID        NOT NULL REFERENCES occasions(id)  ON DELETE CASCADE,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (fragrance_id, occasion_id)
);

CREATE TRIGGER trg_fragrance_occasions_updated_at
    BEFORE UPDATE ON fragrance_occasions
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();


-- ----------------------
-- 3.14  fragrance_perfumers (Junction — M:N)
-- ----------------------

CREATE TABLE fragrance_perfumers (
    fragrance_id UUID        NOT NULL REFERENCES fragrances(id) ON DELETE CASCADE,
    perfumer_id  UUID        NOT NULL REFERENCES perfumers(id)  ON DELETE CASCADE,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (fragrance_id, perfumer_id)
);

CREATE TRIGGER trg_fragrance_perfumers_updated_at
    BEFORE UPDATE ON fragrance_perfumers
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();


-- ----------------------
-- 3.15  dupe_pairs
-- ----------------------

CREATE TABLE dupe_pairs (
    id              UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    original_id     UUID          NOT NULL REFERENCES fragrances(id) ON DELETE CASCADE,
    dupe_id         UUID          NOT NULL REFERENCES fragrances(id) ON DELETE CASCADE,
    submitted_by    UUID          REFERENCES profiles(id) ON DELETE SET NULL,  -- nullable
    algo_score      DECIMAL(5,2)  CHECK (algo_score BETWEEN 0 AND 100),
    community_score DECIMAL(3,1)  CHECK (community_score BETWEEN 1.0 AND 10.0),
    vote_count      INT           NOT NULL DEFAULT 0 CHECK (vote_count >= 0),
    status          dupe_status   NOT NULL DEFAULT 'pending',
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),

    -- A fragrance cannot be a dupe of itself
    CHECK (original_id != dupe_id),

    -- No duplicate pairs
    UNIQUE (original_id, dupe_id)
);

CREATE TRIGGER trg_dupe_pairs_updated_at
    BEFORE UPDATE ON dupe_pairs
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();


-- ----------------------
-- 3.15b  Reverse-pair prevention trigger
-- ----------------------
-- Blocks inserting (A → B) if (B → A) already exists.
-- Prevents vote-splitting across both directions.

CREATE OR REPLACE FUNCTION fn_check_reverse_dupe_pair()
RETURNS TRIGGER AS $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM dupe_pairs
        WHERE original_id = NEW.dupe_id
          AND dupe_id     = NEW.original_id
    ) THEN
        RAISE EXCEPTION 'Reverse dupe pair already exists (% → %). Submit votes on the existing pair instead.',
            NEW.dupe_id, NEW.original_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_dupe_pair_reverse_check
    BEFORE INSERT ON dupe_pairs
    FOR EACH ROW EXECUTE FUNCTION fn_check_reverse_dupe_pair();


-- ----------------------
-- 3.16  dupe_votes
-- ----------------------

CREATE TABLE dupe_votes (
    id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    dupe_pair_id UUID        NOT NULL REFERENCES dupe_pairs(id) ON DELETE CASCADE,
    user_id      UUID        NOT NULL REFERENCES profiles(id)   ON DELETE CASCADE,
    accuracy     INT         NOT NULL CHECK (accuracy BETWEEN 1 AND 10),
    comment      TEXT,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- One vote per user per pair
    UNIQUE (dupe_pair_id, user_id)
);

CREATE TRIGGER trg_dupe_votes_updated_at
    BEFORE UPDATE ON dupe_votes
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();


-- ----------------------
-- 3.17  price_listings
-- ----------------------

CREATE TABLE price_listings (
    id           UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    fragrance_id UUID          NOT NULL REFERENCES fragrances(id) ON DELETE CASCADE,
    retailer_id  UUID          NOT NULL REFERENCES retailers(id)  ON DELETE CASCADE,
    price        DECIMAL(10,2) NOT NULL CHECK (price > 0),
    currency     VARCHAR(3)    NOT NULL DEFAULT 'AED',
    size_ml      INT           NOT NULL CHECK (size_ml > 0),
    last_updated TIMESTAMPTZ   NOT NULL DEFAULT NOW(),     -- business-level: when price was verified
    created_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW()      -- system-level: auto-set by trigger
);

CREATE TRIGGER trg_price_listings_updated_at
    BEFORE UPDATE ON price_listings
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();


-- ----------------------
-- 3.18  user_collections
-- ----------------------

CREATE TABLE user_collections (
    id              UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID            NOT NULL REFERENCES profiles(id)    ON DELETE CASCADE,
    fragrance_id    UUID            NOT NULL REFERENCES fragrances(id)  ON DELETE CASCADE,
    type            collection_type NOT NULL,
    personal_rating INT             CHECK (personal_rating BETWEEN 1 AND 10),
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),

    -- Same fragrance + same type per user = no duplicates.
    -- Same fragrance CAN exist under different types (tried + owned).
    UNIQUE (user_id, fragrance_id, type)
);

CREATE TRIGGER trg_user_collections_updated_at
    BEFORE UPDATE ON user_collections
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();


-- ============================================================
-- 4. INDEXES
-- ============================================================
-- PostgreSQL auto-creates indexes for PRIMARY KEY and UNIQUE constraints.
-- Below are additional indexes for query performance.
-- Each index documents WHY it exists.
-- ============================================================


-- -------------------------------------------------------
-- 4.1  fragrances
-- -------------------------------------------------------

-- FK join: brand detail pages, brand filter on search
CREATE INDEX idx_fragrances_brand_id
    ON fragrances (brand_id);

-- Fuzzy search / autocomplete: "Savuage" → "Sauvage"
-- Powers FR-01.5 (pg_trgm fuzzy matching) and FR-01.1 (autocomplete)
CREATE INDEX idx_fragrances_name_trgm
    ON fragrances USING GIN (name gin_trgm_ops);

-- Filter queries on search/browse page (FR-01.3)
CREATE INDEX idx_fragrances_gender
    ON fragrances (gender);

CREATE INDEX idx_fragrances_concentration
    ON fragrances (concentration);


-- -------------------------------------------------------
-- 4.2  brands
-- -------------------------------------------------------

-- Brand name search / autocomplete
CREATE INDEX idx_brands_name_trgm
    ON brands USING GIN (name gin_trgm_ops);


-- -------------------------------------------------------
-- 4.3  fragrance_notes
-- -------------------------------------------------------

-- Similarity algorithm: "find all notes for fragrance X"
-- Hot path — find_dupes() JOINs through here for every query
CREATE INDEX idx_fn_fragrance_id
    ON fragrance_notes (fragrance_id);

-- Reverse lookup: "which fragrances contain this note?"
-- Used by similarity algorithm to find candidate dupes
CREATE INDEX idx_fn_note_id
    ON fragrance_notes (note_id);


-- -------------------------------------------------------
-- 4.4  fragrance_accords
-- -------------------------------------------------------

-- Similarity algorithm: "find all accords for fragrance X"
-- Accords weighted 2x in scoring — high-frequency access
CREATE INDEX idx_fa_fragrance_id
    ON fragrance_accords (fragrance_id);

-- Browse-by-accord: "show all fragrances with Woody accord" (FR-08.4)
CREATE INDEX idx_fa_accord_id
    ON fragrance_accords (accord_id);


-- -------------------------------------------------------
-- 4.5  Composite PK junction tables — secondary FK indexes
-- -------------------------------------------------------
-- Composite PK auto-indexes (fragrance_id, X) which covers fragrance_id lookups.
-- But the SECOND column is NOT independently indexed.
-- Without these, CASCADE deletes from the parent (season/occasion/perfumer)
-- force a sequential scan on the junction table to find rows to delete.

-- CASCADE from seasons(id) → fragrance_seasons needs to find matching rows
CREATE INDEX idx_fs_season_id
    ON fragrance_seasons (season_id);

-- CASCADE from occasions(id) → fragrance_occasions needs to find matching rows
CREATE INDEX idx_fo_occasion_id
    ON fragrance_occasions (occasion_id);

-- CASCADE from perfumers(id) → fragrance_perfumers needs to find matching rows
CREATE INDEX idx_fp_perfumer_id
    ON fragrance_perfumers (perfumer_id);


-- -------------------------------------------------------
-- 4.6  dupe_pairs
-- -------------------------------------------------------

-- "Show dupes for this fragrance" — detail page (FR-02.6, FR-02.7)
CREATE INDEX idx_dp_original_id
    ON dupe_pairs (original_id);

-- Reverse lookup: "is this fragrance a dupe of anything?"
CREATE INDEX idx_dp_dupe_id
    ON dupe_pairs (dupe_id);

-- Filter by moderation status (approved/pending/rejected)
CREATE INDEX idx_dp_status
    ON dupe_pairs (status);

-- Partial index: queries that only want approved dupes (most common filter)
-- Avoids scanning pending/rejected rows — used by v_top_dupes, home page, etc.
CREATE INDEX idx_dp_status_approved
    ON dupe_pairs (original_id)
    WHERE status = 'approved';


-- -------------------------------------------------------
-- 4.7  dupe_votes
-- -------------------------------------------------------

-- Vote aggregation: trigger recalculates AVG/COUNT per pair
CREATE INDEX idx_dv_pair_id
    ON dupe_votes (dupe_pair_id);


-- -------------------------------------------------------
-- 4.8  price_listings
-- -------------------------------------------------------

-- Price comparison: "cheapest price for fragrance X in AED"
-- Composite covers the common WHERE fragrance_id = ? AND currency = ? pattern
CREATE INDEX idx_pl_fragrance_currency
    ON price_listings (fragrance_id, currency);


-- -------------------------------------------------------
-- 4.9  user_collections
-- -------------------------------------------------------

-- "Show my collection" — user profile page (FR-06.5)
CREATE INDEX idx_uc_user_id
    ON user_collections (user_id);

-- CASCADE from fragrances(id) → user_collections needs to find matching rows.
-- UNIQUE on (user_id, fragrance_id, type) has user_id leftmost — doesn't help
-- when deleting a fragrance and needing to find all collection entries for it.
CREATE INDEX idx_uc_fragrance_id
    ON user_collections (fragrance_id);


-- ============================================================
-- 5. SCHEMA VERIFICATION QUERIES (run after creation)
-- ============================================================
-- Uncomment and run these to verify the schema was created correctly.

-- -- Count all tables
-- SELECT COUNT(*) AS table_count
-- FROM information_schema.tables
-- WHERE table_schema = 'public' AND table_type = 'BASE TABLE';
-- -- Expected: 18

-- -- Count all custom types (ENUMs)
-- SELECT typname FROM pg_type
-- WHERE typnamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
--   AND typtype = 'e'
-- ORDER BY typname;
-- -- Expected: brand_type, collection_type, concentration_type, dupe_status, gender_type, note_layer

-- -- Count all indexes (custom, not auto-generated)
-- SELECT indexname, tablename FROM pg_indexes
-- WHERE schemaname = 'public'
--   AND indexname LIKE 'idx_%'
-- ORDER BY tablename, indexname;
-- -- Expected: 20 custom indexes

-- -- Verify FK constraints
-- SELECT
--     tc.table_name,
--     kcu.column_name,
--     ccu.table_name AS foreign_table,
--     ccu.column_name AS foreign_column
-- FROM information_schema.table_constraints tc
-- JOIN information_schema.key_column_usage kcu
--     ON tc.constraint_name = kcu.constraint_name
-- JOIN information_schema.constraint_column_usage ccu
--     ON tc.constraint_name = ccu.constraint_name
-- WHERE tc.constraint_type = 'FOREIGN KEY'
--   AND tc.table_schema = 'public'
-- ORDER BY tc.table_name;

-- -- Verify triggers
-- SELECT trigger_name, event_object_table, event_manipulation
-- FROM information_schema.triggers
-- WHERE trigger_schema = 'public'
-- ORDER BY event_object_table, trigger_name;
