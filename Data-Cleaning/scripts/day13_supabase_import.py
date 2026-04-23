"""
ScentMatch — Day 13: Supabase PostgreSQL Import
================================================
Imports all cleaned CSV seed data into Supabase PostgreSQL in FK-dependency order.

Inputs (Data-Cleaning/output/):
  brands.csv, fragrances.csv, notes.csv, accords.csv, perfumers.csv,
  seasons.csv, occasions.csv, retailers.csv, fragrance_notes.csv,
  fragrance_accords.csv, fragrance_seasons.csv, fragrance_occasions.csv,
  fragrance_perfumers.csv, price_listings.csv

Output:
  Data-Cleaning/logs/day13_supabase_import.md

Run:
  export SUPABASE_DB_URL="postgresql://postgres.[ref]:[pw]@aws-0-[region].pooler.supabase.com:5432/postgres"
  .venv/bin/python Data-Cleaning/scripts/day13_supabase_import.py
  .venv/bin/python Data-Cleaning/scripts/day13_supabase_import.py --dry-run
  .venv/bin/python Data-Cleaning/scripts/day13_supabase_import.py --table brands --force
"""

import argparse
import os
import sys
from io import StringIO
from pathlib import Path

import pandas as pd
import psycopg2
import psycopg2.extras

# ── Paths ─────────────────────────────────────────────────────────────────────
ROOT       = Path(__file__).resolve().parents[2]
OUTPUT_DIR = ROOT / "Data-Cleaning" / "output"
LOGS_DIR   = ROOT / "Data-Cleaning" / "logs"
LOGS_DIR.mkdir(parents=True, exist_ok=True)
LOG_MD     = LOGS_DIR / "day13_supabase_import.md"

# ── ENUM valid value sets ──────────────────────────────────────────────────────
VALID_BRAND_TYPE    = {"designer", "niche", "clone_house"}
VALID_CONCENTRATION = {"EDT", "EDP", "Parfum", "Cologne", "Extrait"}
VALID_GENDER        = {"male", "female", "unisex"}
VALID_NOTE_LAYER    = {"top", "middle", "base"}

# ── FK-ordered import manifest ────────────────────────────────────────────────
# Each entry: (table_name, csv_filename)
IMPORT_ORDER: list[tuple[str, str]] = [
    ("brands",               "brands.csv"),
    ("fragrances",           "fragrances.csv"),
    ("notes",                "notes.csv"),
    ("accords",              "accords.csv"),
    ("perfumers",            "perfumers.csv"),
    ("seasons",              "seasons.csv"),
    ("occasions",            "occasions.csv"),
    ("retailers",            "retailers.csv"),
    ("fragrance_notes",      "fragrance_notes.csv"),
    ("fragrance_accords",    "fragrance_accords.csv"),
    ("fragrance_seasons",    "fragrance_seasons.csv"),
    ("fragrance_occasions",  "fragrance_occasions.csv"),
    ("fragrance_perfumers",  "fragrance_perfumers.csv"),
    ("price_listings",       "price_listings.csv"),
]

# COPY threshold: tables with more rows than this use COPY instead of executemany
COPY_THRESHOLD = 10_000

# Rows per COPY batch — avoids overwhelming the pooler on large tables
COPY_BATCH_SIZE = 50_000

# Tables with CASCADE dependents (used for TRUNCATE safety warning)
CASCADE_DEPS: dict[str, list[str]] = {
    "brands": [
        "fragrances", "fragrance_notes", "fragrance_accords",
        "fragrance_seasons", "fragrance_occasions", "fragrance_perfumers",
        "price_listings", "user_collections", "dupe_pairs",
    ],
    "fragrances": [
        "fragrance_notes", "fragrance_accords", "fragrance_seasons",
        "fragrance_occasions", "fragrance_perfumers", "price_listings",
        "user_collections", "dupe_pairs",
    ],
    "notes":      ["fragrance_notes"],
    "accords":    ["fragrance_accords"],
    "perfumers":  ["fragrance_perfumers"],
    "seasons":    ["fragrance_seasons"],
    "occasions":  ["fragrance_occasions"],
    "retailers":  ["price_listings"],
}

# ── Logger ────────────────────────────────────────────────────────────────────
_lines: list[str] = []


def log(line: str = "") -> None:
    print(line)
    _lines.append(line)


def save_log() -> None:
    with open(LOG_MD, "w", encoding="utf-8") as f:
        f.write("\n".join(_lines) + "\n")
    print(f"\n[saved] {LOG_MD.relative_to(ROOT)}")


# ── CSV loading ───────────────────────────────────────────────────────────────

def load_csv(path: Path) -> pd.DataFrame:
    """Load a cleaned output CSV; all columns as str, empty string → NaN."""
    df = pd.read_csv(
        path,
        dtype=str,
        encoding="utf-8",
        na_values=[""],
        keep_default_na=False,
    )
    log(f"  Loaded {len(df):,} rows × {len(df.columns)} cols  ← {path.name}")
    return df


# ── NaN / NULL helpers ────────────────────────────────────────────────────────

def nan_to_none(val):
    """Convert pandas NaN / numpy nan to Python None; leave everything else as-is."""
    if val is None:
        return None
    try:
        if pd.isna(val):
            return None
    except (TypeError, ValueError):
        pass
    return val


def row_to_none(row: tuple) -> tuple:
    """Convert all NaN values in a row tuple to None."""
    return tuple(nan_to_none(v) for v in row)


def df_to_none_rows(df: pd.DataFrame) -> list[tuple]:
    """Return list of tuples with NaN → None for executemany."""
    return [row_to_none(r) for r in df.itertuples(index=False, name=None)]


# ── ENUM validation ───────────────────────────────────────────────────────────

def validate_enums(dfs: dict[str, pd.DataFrame]) -> bool:
    """
    Check ENUM columns in loaded DataFrames.
    Warns on invalid values; returns False if any NOT NULL ENUM has bad values.
    """
    ok = True

    # brands.type — NOT NULL
    if "brands" in dfs:
        df = dfs["brands"]
        bad = df["type"].dropna()
        bad = bad[~bad.isin(VALID_BRAND_TYPE)]
        if not bad.empty:
            log(f"  [FAIL] brands.type: {len(bad):,} invalid values: {bad.unique().tolist()}")
            ok = False
        else:
            log(f"  [OK] brands.type  — all {df['type'].notna().sum():,} values valid")

    # fragrances.concentration — nullable ENUM (invalid → NULL, not an error)
    if "fragrances" in dfs:
        df = dfs["fragrances"]
        conc = df["concentration"].dropna()
        bad_conc = conc[~conc.isin(VALID_CONCENTRATION)]
        if not bad_conc.empty:
            log(f"  [WARN] fragrances.concentration: {len(bad_conc):,} unrecognised values → will be set to NULL")
            log(f"         values: {bad_conc.unique().tolist()}")
        else:
            log(f"  [OK] fragrances.concentration — all non-null values valid")

        # fragrances.gender — NOT NULL (DEFAULT 'unisex' handles empty rows, but flag them)
        bad_gender = df["gender"].dropna()
        bad_gender = bad_gender[~bad_gender.isin(VALID_GENDER)]
        null_gender = df["gender"].isna().sum()
        if null_gender:
            log(f"  [WARN] fragrances.gender: {null_gender:,} NULL rows → DB DEFAULT 'unisex' will apply")
        if not bad_gender.empty:
            log(f"  [FAIL] fragrances.gender: {len(bad_gender):,} invalid values: {bad_gender.unique().tolist()}")
            ok = False
        else:
            log(f"  [OK] fragrances.gender  — non-null values all valid")

    # fragrance_notes.layer — nullable ENUM
    if "fragrance_notes" in dfs:
        df = dfs["fragrance_notes"]
        layer = df["layer"].dropna()
        bad_layer = layer[~layer.isin(VALID_NOTE_LAYER)]
        if not bad_layer.empty:
            log(f"  [WARN] fragrance_notes.layer: {len(bad_layer):,} unrecognised values → will be set to NULL")
        else:
            log(f"  [OK] fragrance_notes.layer  — all non-null values valid")

    return ok


# ── Column mapping per table ──────────────────────────────────────────────────

def get_db_columns(table: str, csv_columns: list[str]) -> list[str]:
    """
    Return the DB column names to insert, in CSV column order.
    Handles:
      - brands: skip 'slug' (not in schema)
      - junction tables: include created_at/updated_at only if present in CSV
    """
    if table == "brands":
        # Remove 'slug' — not in DB schema
        return [c for c in csv_columns if c != "slug"]

    # Junction tables with composite PK (no id column)
    junction_tables = {"fragrance_seasons", "fragrance_occasions", "fragrance_perfumers"}
    if table in junction_tables:
        # Include created_at/updated_at if present in CSV headers
        base = {
            "fragrance_seasons":   ["fragrance_id", "season_id"],
            "fragrance_occasions": ["fragrance_id", "occasion_id"],
            "fragrance_perfumers": ["fragrance_id", "perfumer_id"],
        }[table]
        extra = [c for c in csv_columns if c in ("created_at", "updated_at")]
        return base + extra

    # All other tables: use CSV columns as-is (already match DB schema)
    return list(csv_columns)


# ── Numeric type coercion before COPY ────────────────────────────────────────

def prepare_int_columns(table: str, df: pd.DataFrame) -> pd.DataFrame:
    """
    Cast float-stored integer columns to nullable Int64 before COPY.
    pandas reads rating_count/year_released as "5.0"/"2019.0" (float strings).
    PostgreSQL rejects these for INT/SMALLINT columns.
    Int64 NAs serialize as empty string via to_csv(na_rep="").
    """
    if table != "fragrances":
        return df
    df = df.copy()
    for col in ("rating_count", "year_released"):
        if col in df.columns:
            df[col] = pd.to_numeric(df[col], errors="coerce").astype("Int64")
    return df


# ── ENUM coercion before insert ───────────────────────────────────────────────

def coerce_enums(table: str, df: pd.DataFrame) -> pd.DataFrame:
    """Coerce invalid/null ENUM values to None for nullable ENUMs."""
    df = df.copy()
    if table == "fragrances" and "concentration" in df.columns:
        mask = df["concentration"].notna() & ~df["concentration"].isin(VALID_CONCENTRATION)
        df.loc[mask, "concentration"] = None
    if table == "fragrance_notes" and "layer" in df.columns:
        mask = df["layer"].notna() & ~df["layer"].isin(VALID_NOTE_LAYER)
        df.loc[mask, "layer"] = None
    return df


# ── Core import functions ─────────────────────────────────────────────────────

def import_small(cur, table: str, db_cols: list[str], rows: list[tuple]) -> int:
    """
    Import using executemany() with parameterized INSERT.
    For price_listings: cast last_updated via ::timestamptz.
    Returns row count inserted.
    """
    if table == "price_listings" and "last_updated" in db_cols:
        idx = db_cols.index("last_updated")
        placeholders = []
        for i, col in enumerate(db_cols):
            if col == "last_updated":
                placeholders.append("%s::timestamptz")
            else:
                placeholders.append("%s")
        ph = ", ".join(placeholders)
    else:
        ph = ", ".join(["%s"] * len(db_cols))

    cols_sql = ", ".join(db_cols)
    sql = f"INSERT INTO {table} ({cols_sql}) VALUES ({ph})"
    psycopg2.extras.execute_batch(cur, sql, rows, page_size=500)
    return len(rows)


def import_large(cur, table: str, db_cols: list[str], df: pd.DataFrame) -> int:
    """
    Import using COPY FROM STDIN CSV in batches of COPY_BATCH_SIZE rows.
    Batching avoids statement timeouts and gives per-batch progress output.
    Returns total row count inserted.
    """
    df_out = df[[c for c in db_cols if c in df.columns]]
    cols_sql = ", ".join(db_cols)
    copy_sql = f"COPY {table} ({cols_sql}) FROM STDIN CSV HEADER NULL ''"
    total = len(df_out)
    inserted = 0
    for start in range(0, total, COPY_BATCH_SIZE):
        chunk = df_out.iloc[start:start + COPY_BATCH_SIZE]
        buf = StringIO()
        chunk.to_csv(buf, index=False, header=True, na_rep="")
        buf.seek(0)
        cur.copy_expert(copy_sql, buf)
        inserted += len(chunk)
        log(f"       batch {start + 1:,}–{inserted:,} / {total:,}")
    return inserted


def check_truncate_safety(table: str, force: bool) -> bool:
    """
    If the table has CASCADE dependents, warn and require --force.
    Returns True if it's safe to proceed.
    """
    deps = CASCADE_DEPS.get(table, [])
    if deps:
        log(f"  [WARN] TRUNCATE {table} will CASCADE to: {', '.join(deps)}")
        if not force:
            log(f"  [ABORT] Use --force to confirm. Suggestion: run full import instead.")
            return False
        else:
            log(f"  [FORCE] --force confirmed, proceeding with TRUNCATE CASCADE.")
    return True


def import_table(
    conn,
    table: str,
    csv_path: Path,
    dry_run: bool,
    force: bool,
) -> tuple[int, int]:
    """
    Import a single table. Returns (csv_rows, db_rows_inserted).
    db_rows_inserted is -1 on failure or dry-run.
    """
    log(f"  ── {table}")

    # Load CSV
    df = load_csv(csv_path)
    csv_rows = len(df)

    # Determine DB columns
    db_cols = get_db_columns(table, list(df.columns))
    log(f"     columns: {db_cols}")

    # Coerce ENUMs
    df = coerce_enums(table, df)

    # Cast float-stored integers to Int64 (e.g. "5.0" → 5 for rating_count)
    df = prepare_int_columns(table, df)

    # Subset DataFrame to DB columns only
    df_insert = df[[c for c in db_cols if c in df.columns]]

    if dry_run:
        strategy = "COPY" if csv_rows > COPY_THRESHOLD else "executemany"
        log(f"     [DRY-RUN] would TRUNCATE CASCADE + {strategy} {csv_rows:,} rows")
        return csv_rows, -1

    # Check TRUNCATE safety
    if not check_truncate_safety(table, force):
        return csv_rows, -1

    cur = conn.cursor()
    try:
        # TRUNCATE before re-import (idempotent)
        cur.execute(f"TRUNCATE {table} CASCADE")

        if csv_rows > COPY_THRESHOLD:
            # COPY path
            inserted = import_large(cur, table, db_cols, df_insert)
        else:
            # executemany path
            rows = df_to_none_rows(df_insert)
            inserted = import_small(cur, table, db_cols, rows)

        conn.commit()
        log(f"     [OK] inserted {inserted:,} rows")
        return csv_rows, inserted

    except Exception as exc:
        conn.rollback()
        log(f"     [FAIL] {exc}")
        return csv_rows, -1
    finally:
        cur.close()


# ── Validation ────────────────────────────────────────────────────────────────

def run_validation(conn, csv_counts: dict[str, int]) -> None:
    """Print COUNT(*) comparison table and FK spot-checks."""
    log("")
    log("STEP 7  Validation")
    log("─" * 62)

    cur = conn.cursor()

    # Count comparison
    header = f"  {'Table':<25} {'CSV Rows':>10} {'DB Rows':>10}  Match?"
    log(header)
    log("  " + "-" * 55)

    all_match = True
    for table, _ in IMPORT_ORDER:
        csv_n = csv_counts.get(table, 0)
        try:
            cur.execute(f"SELECT COUNT(*) FROM {table}")
            db_n = cur.fetchone()[0]
        except Exception as exc:
            db_n = f"ERR({exc})"
        match = "✓" if db_n == csv_n else "✗"
        if db_n != csv_n:
            all_match = False
        log(f"  {table:<25} {csv_n:>10,} {str(db_n):>10}  {match}")

    log("")
    if all_match:
        log("  [OK] All row counts match.")
    else:
        log("  [WARN] Some row counts do not match — check [FAIL] entries above.")

    log("")
    log("  FK spot-checks (expect 0):")

    fk_checks = [
        ("fragrances without valid brand_id",
         "SELECT COUNT(*) FROM fragrances WHERE brand_id NOT IN (SELECT id FROM brands)"),
        ("fragrance_notes with invalid fragrance_id",
         "SELECT COUNT(*) FROM fragrance_notes WHERE fragrance_id NOT IN (SELECT id FROM fragrances)"),
        ("fragrance_notes with invalid note_id",
         "SELECT COUNT(*) FROM fragrance_notes WHERE note_id NOT IN (SELECT id FROM notes)"),
        ("fragrance_accords with invalid fragrance_id",
         "SELECT COUNT(*) FROM fragrance_accords WHERE fragrance_id NOT IN (SELECT id FROM fragrances)"),
        ("price_listings with invalid retailer_id",
         "SELECT COUNT(*) FROM price_listings WHERE retailer_id NOT IN (SELECT id FROM retailers)"),
        ("price_listings with invalid fragrance_id",
         "SELECT COUNT(*) FROM price_listings WHERE fragrance_id NOT IN (SELECT id FROM fragrances)"),
    ]

    for label, sql in fk_checks:
        try:
            cur.execute(sql)
            n = cur.fetchone()[0]
            status = "[OK]" if n == 0 else "[FAIL]"
            log(f"    {status} {label}: {n:,}")
        except Exception as exc:
            log(f"    [ERR] {label}: {exc}")

    log("─" * 62)
    cur.close()


# ── Connection helper ─────────────────────────────────────────────────────────

def make_connection(db_url: str):
    """Connect to Supabase, disable statement_timeout, return connection."""
    conn = psycopg2.connect(db_url)
    conn.autocommit = False
    cur = conn.cursor()
    cur.execute("SET statement_timeout = '0'")
    conn.commit()
    cur.close()
    return conn


# ── Main ──────────────────────────────────────────────────────────────────────

def parse_args() -> argparse.Namespace:
    p = argparse.ArgumentParser(
        description="Import ScentMatch seed CSVs into Supabase PostgreSQL."
    )
    p.add_argument(
        "--dry-run",
        action="store_true",
        help="Show what would be imported without writing to the DB.",
    )
    p.add_argument(
        "--table",
        metavar="TABLE",
        help="Import a single table only (e.g. --table brands). "
             "If the table has CASCADE dependents, also requires --force.",
    )
    p.add_argument(
        "--force",
        action="store_true",
        help="Required when --table would TRUNCATE CASCADE dependent tables.",
    )
    return p.parse_args()


if __name__ == "__main__":
    args = parse_args()

    log("=" * 62)
    log("ScentMatch — Day 13: Supabase PostgreSQL Import")
    log("=" * 62)
    log("")

    # ── STEP 0  Args + env ────────────────────────────────────────────────────
    log("STEP 0  Parse args + validate environment")

    if args.dry_run:
        log("  [DRY-RUN] mode — no DB writes will occur")

    if args.table:
        valid_tables = [t for t, _ in IMPORT_ORDER]
        if args.table not in valid_tables:
            log(f"  [ABORT] Unknown table '{args.table}'. Valid: {valid_tables}")
            save_log()
            sys.exit(1)
        log(f"  --table mode: will import only '{args.table}'")

    db_url = os.environ.get("SUPABASE_DB_URL")
    if not db_url:
        log("  [ABORT] SUPABASE_DB_URL environment variable not set.")
        log("  Export it before running:")
        log('  export SUPABASE_DB_URL="postgresql://postgres.[ref]:[pw]@aws-0-[region].pooler.supabase.com:5432/postgres"')
        save_log()
        sys.exit(1)
    log(f"  SUPABASE_DB_URL: set ({db_url[:40]}...)")
    log("")

    # ── STEP 1  Connect ───────────────────────────────────────────────────────
    log("STEP 1  Connect to database")
    if args.dry_run:
        log("  [DRY-RUN] skipping connection")
        conn = None
    else:
        try:
            conn = make_connection(db_url)
            cur = conn.cursor()
            cur.execute("SELECT version()")
            ver = cur.fetchone()[0]
            cur.close()
            log(f"  [OK] connected — {ver[:60]}")
            log("  [OK] statement_timeout = 0 (disabled for this session)")
        except Exception as exc:
            log(f"  [ABORT] Connection failed: {exc}")
            save_log()
            sys.exit(1)
    log("")

    # ── STEP 2  Load CSVs ─────────────────────────────────────────────────────
    log("STEP 2  Load CSV files")
    targets = IMPORT_ORDER if not args.table else [(args.table, dict(IMPORT_ORDER)[args.table])]

    dfs: dict[str, pd.DataFrame] = {}
    for table, fname in targets:
        csv_path = OUTPUT_DIR / fname
        if not csv_path.exists():
            log(f"  [WARN] Missing CSV: {csv_path.name} — skipping {table}")
            continue
        dfs[table] = load_csv(csv_path)
    log("")

    # ── STEP 3  Validate ENUMs ────────────────────────────────────────────────
    log("STEP 3  Validate ENUM values")
    enum_ok = validate_enums(dfs)
    if not enum_ok:
        log("  [ABORT] ENUM validation failed — fix CSV values before importing.")
        save_log()
        sys.exit(1)
    log("  ENUM validation passed.")
    log("")

    # ── STEP 4  Disable triggers / FK checks ─────────────────────────────────
    log("STEP 4  Disable triggers (session_replication_role = replica)")
    if not args.dry_run and conn:
        cur = conn.cursor()
        cur.execute("SET session_replication_role = 'replica'")
        conn.commit()
        cur.close()
        log("  [OK] triggers and FK checks disabled")
    else:
        log("  [DRY-RUN] skipped")
    log("")

    # ── STEP 5  Import ────────────────────────────────────────────────────────
    log("STEP 5  Import tables")
    csv_counts: dict[str, int] = {}
    failed_tables: list[str] = []

    for table, fname in targets:
        if table not in dfs:
            continue

        # Reconnect if the connection dropped mid-import
        if not args.dry_run and conn and conn.closed:
            log(f"  [RECONNECT] connection lost — reconnecting before {table}...")
            try:
                conn = make_connection(db_url)
                cur = conn.cursor()
                cur.execute("SET session_replication_role = 'replica'")
                conn.commit()
                cur.close()
                log("  [RECONNECT] OK — triggers re-disabled")
            except Exception as exc:
                log(f"  [ABORT] reconnect failed: {exc}")
                failed_tables.append(table)
                break

        csv_path = OUTPUT_DIR / fname
        csv_rows, inserted = import_table(
            conn=conn,
            table=table,
            csv_path=csv_path,
            dry_run=args.dry_run,
            force=args.force,
        )
        csv_counts[table] = csv_rows
        if not args.dry_run and inserted == -1:
            failed_tables.append(table)

    log("")

    # ── STEP 6  Re-enable triggers ────────────────────────────────────────────
    log("STEP 6  Re-enable triggers (session_replication_role = origin)")
    if not args.dry_run and conn:
        cur = conn.cursor()
        cur.execute("SET session_replication_role = 'origin'")
        conn.commit()
        cur.close()
        log("  [OK] triggers and FK checks re-enabled")
    else:
        log("  [DRY-RUN] skipped")
    log("")

    # ── STEP 7  Validation ────────────────────────────────────────────────────
    if not args.dry_run and conn and not args.table:
        run_validation(conn, csv_counts)
    elif args.dry_run:
        log("STEP 7  Validation — skipped (dry-run)")
    else:
        log("STEP 7  Validation — skipped (single-table mode; run without --table to validate all)")
    log("")

    # ── Summary ───────────────────────────────────────────────────────────────
    log("=" * 62)
    total_csv = sum(csv_counts.values())
    log(f"  Total CSV rows processed: {total_csv:,}")
    if failed_tables:
        log(f"  [WARN] Failed tables ({len(failed_tables)}): {', '.join(failed_tables)}")
        log("  Re-run with --table <name> --force to retry individual tables.")
    else:
        if not args.dry_run:
            log("  [OK] All tables imported successfully.")
    log("=" * 62)
    log("")

    # ── STEP 8  Save log ──────────────────────────────────────────────────────
    log("STEP 8  Save log")
    save_log()

    if conn:
        conn.close()
