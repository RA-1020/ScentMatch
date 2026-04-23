"""
ScentMatch — Day 14: Database Validation
=========================================
Connects to Supabase PostgreSQL and runs a full post-import validation suite:
  - Row counts vs expected values for all 14 populated tables
  - Gender and brand-type distributions
  - Coverage stats (avg notes/accords per fragrance, zero-coverage counts)
  - Nullability stats (year_released, avg_rating, concentration)
  - Orphan brand check (brands with 0 fragrances)
  - 10 random fragrances with their notes and accords for manual review

Outputs:
  Data-Cleaning/logs/day14_validation.md  — full markdown report
  Terminal                                — PASS/FAIL summary with anomalies

Run:
  export SUPABASE_DB_URL="postgresql://postgres.[ref]:[pw]@..."
  .venv/bin/python Data-Cleaning/scripts/day14_validation.py
"""

import os
import sys
from datetime import date
from pathlib import Path

import psycopg2
import psycopg2.extras

# ── Paths ─────────────────────────────────────────────────────────────────────
ROOT     = Path(__file__).resolve().parents[2]
LOGS_DIR = ROOT / "Data-Cleaning" / "logs"
LOGS_DIR.mkdir(parents=True, exist_ok=True)
LOG_MD   = LOGS_DIR / "day14_validation.md"

# ── Expected row counts ───────────────────────────────────────────────────────
EXPECTED_COUNTS: dict[str, int] = {
    "brands":              1_748,
    "fragrances":         69_946,
    "notes":               1_855,
    "accords":                90,
    "perfumers":           1_362,
    "fragrance_notes":   447_703,
    "fragrance_accords": 553_207,
    "fragrance_seasons": 166_074,
    "fragrance_occasions": 323_223,
    "fragrance_perfumers": 29_343,
    "retailers":              10,
    "price_listings":         71,
    "dupe_pairs":              0,
    "dupe_votes":              0,
}

# Known non-blocking anomalies (expected deviations, not failures)
KNOWN_ZERO_NOTE_FRAGS  = 23_058
KNOWN_ZERO_ACCORD_FRAGS = 1_437

# ── Logger ────────────────────────────────────────────────────────────────────
_lines:    list[str] = []
_failures: list[str] = []
_warnings: list[str] = []


def log(line: str = "") -> None:
    print(line)
    _lines.append(line)


def ok(msg: str) -> None:
    log(f"  [OK]   {msg}")


def warn(msg: str) -> None:
    _warnings.append(msg)
    log(f"  [WARN] {msg}")


def fail(msg: str) -> None:
    _failures.append(msg)
    log(f"  [FAIL] {msg}")


def save_log() -> None:
    with open(LOG_MD, "w", encoding="utf-8") as f:
        f.write("\n".join(_lines) + "\n")
    print(f"\n[saved] {LOG_MD.relative_to(ROOT)}")


# ── Connection ────────────────────────────────────────────────────────────────

def connect(db_url: str):
    conn = psycopg2.connect(db_url)
    conn.autocommit = True          # read-only validation; no transactions needed
    return conn


def q(cur, sql: str, params=None):
    """Execute and fetch all rows."""
    cur.execute(sql, params)
    return cur.fetchall()


def q1(cur, sql: str, params=None):
    """Execute and fetch the first value of the first row."""
    cur.execute(sql, params)
    row = cur.fetchone()
    return row[0] if row else None


# ── Step 1: Row counts ────────────────────────────────────────────────────────

def step_row_counts(cur) -> dict[str, int]:
    log("## 1. Row Counts")
    log("")
    log(f"| {'Table':<25} | {'Expected':>10} | {'Actual':>10} | Status |")
    log(f"|{'-'*27}|{'-'*12}|{'-'*12}|--------|")

    actual: dict[str, int] = {}
    for table, expected in EXPECTED_COUNTS.items():
        n = q1(cur, f"SELECT COUNT(*) FROM {table}")
        actual[table] = n
        match = n == expected
        status = "✓" if match else "✗"
        log(f"| {table:<25} | {expected:>10,} | {n:>10,} | {status}      |")
        if not match:
            fail(f"{table}: expected {expected:,}, got {n:,}  (Δ {n - expected:+,})")

    log("")
    passed = sum(1 for t, e in EXPECTED_COUNTS.items() if actual.get(t) == e)
    total  = len(EXPECTED_COUNTS)
    if passed == total:
        ok(f"All {total} row counts match expected values.")
    else:
        log(f"  {passed}/{total} row counts match.")
    log("")
    return actual


# ── Step 2: Gender distribution ───────────────────────────────────────────────

def step_gender(cur) -> None:
    log("## 2. Gender Distribution")
    log("")
    rows = q(cur, """
        SELECT gender, COUNT(*) AS n
        FROM fragrances
        GROUP BY gender
        ORDER BY n DESC
    """)
    total = sum(r[1] for r in rows)
    log(f"| {'Gender':<10} | {'Count':>8} | {'%':>6} |")
    log(f"|{'-'*12}|{'-'*10}|{'-'*8}|")
    for gender, n in rows:
        pct = n / total * 100
        log(f"| {str(gender):<10} | {n:>8,} | {pct:>5.1f}% |")
    null_n = q1(cur, "SELECT COUNT(*) FROM fragrances WHERE gender IS NULL")
    if null_n:
        warn(f"gender: {null_n:,} NULL rows found (column is NOT NULL — investigate)")
    else:
        ok("No NULL gender values.")
    log("")


# ── Step 3: Brand type distribution ──────────────────────────────────────────

def step_brand_type(cur) -> None:
    log("## 3. Brand Type Distribution")
    log("")
    rows = q(cur, """
        SELECT type, COUNT(*) AS n
        FROM brands
        GROUP BY type
        ORDER BY n DESC
    """)
    total = sum(r[1] for r in rows)
    log(f"| {'Type':<15} | {'Count':>6} | {'%':>6} |")
    log(f"|{'-'*17}|{'-'*8}|{'-'*8}|")
    for btype, n in rows:
        pct = n / total * 100
        log(f"| {str(btype):<15} | {n:>6,} | {pct:>5.1f}% |")
    log("")
    ok(f"Brand types: {len(rows)} distinct values (expected: designer, niche, clone_house)")
    log("")


# ── Step 4: Coverage stats ────────────────────────────────────────────────────

def step_coverage(cur) -> None:
    log("## 4. Coverage Stats")
    log("")

    total_frags = q1(cur, "SELECT COUNT(*) FROM fragrances")

    avg_notes = q1(cur, """
        SELECT ROUND(COUNT(*)::numeric / (SELECT COUNT(*) FROM fragrances), 2)
        FROM fragrance_notes
    """)
    avg_accords = q1(cur, """
        SELECT ROUND(COUNT(*)::numeric / (SELECT COUNT(*) FROM fragrances), 2)
        FROM fragrance_accords
    """)

    zero_notes = q1(cur, """
        SELECT COUNT(*) FROM fragrances f
        WHERE NOT EXISTS (
            SELECT 1 FROM fragrance_notes fn WHERE fn.fragrance_id = f.id
        )
    """)
    zero_accords = q1(cur, """
        SELECT COUNT(*) FROM fragrances f
        WHERE NOT EXISTS (
            SELECT 1 FROM fragrance_accords fa WHERE fa.fragrance_id = f.id
        )
    """)

    log(f"| Metric | Value |")
    log(f"|--------|-------|")
    log(f"| Avg notes per fragrance | {avg_notes} |")
    log(f"| Avg accords per fragrance | {avg_accords} |")
    log(f"| Fragrances with 0 notes | {zero_notes:,} |")
    log(f"| Fragrances with 0 accords | {zero_accords:,} |")
    log(f"| Fragrances with ≥1 note | {total_frags - zero_notes:,} ({(total_frags - zero_notes)/total_frags*100:.1f}%) |")
    log(f"| Fragrances with ≥1 accord | {total_frags - zero_accords:,} ({(total_frags - zero_accords)/total_frags*100:.1f}%) |")
    log("")

    # Validate zero-note count vs known value
    if zero_notes == KNOWN_ZERO_NOTE_FRAGS:
        ok(f"Zero-note fragrances: {zero_notes:,} — matches known value. Not a blocker.")
    elif zero_notes < KNOWN_ZERO_NOTE_FRAGS:
        ok(f"Zero-note fragrances: {zero_notes:,} — lower than known ({KNOWN_ZERO_NOTE_FRAGS:,}), acceptable.")
    else:
        warn(f"Zero-note fragrances: {zero_notes:,} — higher than known ({KNOWN_ZERO_NOTE_FRAGS:,}).")

    if zero_accords == KNOWN_ZERO_ACCORD_FRAGS:
        ok(f"Zero-accord fragrances: {zero_accords:,} — matches known value.")
    elif zero_accords < KNOWN_ZERO_ACCORD_FRAGS:
        ok(f"Zero-accord fragrances: {zero_accords:,} — lower than known ({KNOWN_ZERO_ACCORD_FRAGS:,}), acceptable.")
    else:
        warn(f"Zero-accord fragrances: {zero_accords:,} — higher than known ({KNOWN_ZERO_ACCORD_FRAGS:,}).")
    log("")


# ── Step 5: Nullability stats ─────────────────────────────────────────────────

def step_nullability(cur) -> None:
    log("## 5. Nullability Stats (fragrances)")
    log("")

    total = q1(cur, "SELECT COUNT(*) FROM fragrances")

    checks = [
        ("year_released",   "SELECT COUNT(*) FROM fragrances WHERE year_released IS NOT NULL"),
        ("avg_rating",      "SELECT COUNT(*) FROM fragrances WHERE avg_rating IS NOT NULL"),
        ("rating_count",    "SELECT COUNT(*) FROM fragrances WHERE rating_count IS NOT NULL"),
        ("concentration",   "SELECT COUNT(*) FROM fragrances WHERE concentration IS NOT NULL"),
        ("description",     "SELECT COUNT(*) FROM fragrances WHERE description IS NOT NULL AND description <> ''"),
        ("image_url",       "SELECT COUNT(*) FROM fragrances WHERE image_url IS NOT NULL AND image_url <> ''"),
    ]

    log(f"| {'Column':<18} | {'Has Value':>10} | {'NULL':>10} | {'% Filled':>9} |")
    log(f"|{'-'*20}|{'-'*12}|{'-'*12}|{'-'*11}|")
    for col, sql in checks:
        has = q1(cur, sql)
        null = total - has
        pct = has / total * 100
        log(f"| {col:<18} | {has:>10,} | {null:>10,} | {pct:>8.1f}% |")
    log("")

    # Spot-checks against Day 11 expected values
    conc_has = q1(cur, "SELECT COUNT(*) FROM fragrances WHERE concentration IS NOT NULL")
    conc_pct = conc_has / total * 100
    if conc_pct < 15 or conc_pct > 30:
        warn(f"concentration fill rate {conc_pct:.1f}% — expected ~21% from Day 11")
    else:
        ok(f"concentration fill rate {conc_pct:.1f}% — within expected range (~21%)")

    year_has = q1(cur, "SELECT COUNT(*) FROM fragrances WHERE year_released IS NOT NULL")
    year_pct = year_has / total * 100
    if year_pct < 25 or year_pct > 40:
        warn(f"year_released fill rate {year_pct:.1f}% — expected ~31% from Day 11")
    else:
        ok(f"year_released fill rate {year_pct:.1f}% — within expected range (~31%)")
    log("")

    # ENUM spot-check
    log("### Concentration ENUM values in DB")
    log("")
    conc_rows = q(cur, """
        SELECT concentration, COUNT(*) AS n
        FROM fragrances
        WHERE concentration IS NOT NULL
        GROUP BY concentration
        ORDER BY n DESC
    """)
    log(f"| {'Concentration':<12} | {'Count':>8} |")
    log(f"|{'-'*14}|{'-'*10}|")
    for ctype, n in conc_rows:
        log(f"| {str(ctype):<12} | {n:>8,} |")
    log("")

    valid_enums = {"EDT", "EDP", "Parfum", "Cologne", "Extrait"}
    bad_enums = [r[0] for r in conc_rows if r[0] not in valid_enums]
    if bad_enums:
        fail(f"Invalid concentration ENUM values in DB: {bad_enums}")
    else:
        ok("All concentration values are valid ENUMs.")
    log("")


# ── Step 6: Orphan checks ─────────────────────────────────────────────────────

def step_orphans(cur) -> None:
    log("## 6. Orphan & Integrity Checks")
    log("")

    checks = [
        ("Brands with 0 fragrances",
         "SELECT COUNT(*) FROM brands b WHERE NOT EXISTS (SELECT 1 FROM fragrances f WHERE f.brand_id = b.id)"),
        ("fragrances with invalid brand_id",
         "SELECT COUNT(*) FROM fragrances WHERE brand_id NOT IN (SELECT id FROM brands)"),
        ("fragrance_notes with invalid fragrance_id",
         "SELECT COUNT(*) FROM fragrance_notes WHERE fragrance_id NOT IN (SELECT id FROM fragrances)"),
        ("fragrance_notes with invalid note_id",
         "SELECT COUNT(*) FROM fragrance_notes WHERE note_id NOT IN (SELECT id FROM notes)"),
        ("fragrance_accords with invalid accord_id",
         "SELECT COUNT(*) FROM fragrance_accords WHERE accord_id NOT IN (SELECT id FROM accords)"),
        ("fragrance_seasons with invalid season_id",
         "SELECT COUNT(*) FROM fragrance_seasons WHERE season_id NOT IN (SELECT id FROM seasons)"),
        ("fragrance_occasions with invalid occasion_id",
         "SELECT COUNT(*) FROM fragrance_occasions WHERE occasion_id NOT IN (SELECT id FROM occasions)"),
        ("fragrance_perfumers with invalid perfumer_id",
         "SELECT COUNT(*) FROM fragrance_perfumers WHERE perfumer_id NOT IN (SELECT id FROM perfumers)"),
        ("price_listings with invalid retailer_id",
         "SELECT COUNT(*) FROM price_listings WHERE retailer_id NOT IN (SELECT id FROM retailers)"),
        ("Duplicate (fragrance_id, note_id) in fragrance_notes",
         "SELECT COUNT(*) FROM (SELECT fragrance_id, note_id FROM fragrance_notes GROUP BY fragrance_id, note_id HAVING COUNT(*) > 1) sub"),
        ("Duplicate (fragrance_id, accord_id) in fragrance_accords",
         "SELECT COUNT(*) FROM (SELECT fragrance_id, accord_id FROM fragrance_accords GROUP BY fragrance_id, accord_id HAVING COUNT(*) > 1) sub"),
    ]

    log(f"| {'Check':<52} | {'Count':>6} | Status |")
    log(f"|{'-'*54}|{'-'*8}|--------|")

    all_zero = True
    for label, sql in checks:
        n = q1(cur, sql)
        status = "✓" if n == 0 else "✗"
        log(f"| {label:<52} | {n:>6,} | {status}      |")
        if n != 0:
            all_zero = False
            # Orphan brands are a warning, not a hard fail
            if "Brands with 0 fragrances" in label:
                warn(f"{label}: {n:,}")
            else:
                fail(f"{label}: {n:,}")

    log("")
    if all_zero:
        ok("All integrity checks passed — 0 orphans, 0 duplicates, 0 invalid FKs.")
    log("")


# ── Step 7: Sample fragrances ─────────────────────────────────────────────────

def step_sample_fragrances(cur) -> None:
    log("## 7. Sample Fragrances (10 random, with notes & accords)")
    log("")
    log("*For manual review — spot-check that joins, ENUMs, and NULLs look correct.*")
    log("")

    frags = q(cur, """
        SELECT f.id, f.name, b.name AS brand,
               f.concentration, f.gender, f.year_released,
               f.avg_rating, f.rating_count
        FROM fragrances f
        JOIN brands b ON f.brand_id = b.id
        ORDER BY random()
        LIMIT 10
    """)

    if not frags:
        fail("No fragrances returned — table may be empty.")
        return

    frag_ids = [r[0] for r in frags]

    # Fetch notes for all 10 in one query (cast to uuid[] to satisfy PostgreSQL)
    notes_rows = q(cur, """
        SELECT fn.fragrance_id::text, n.name, fn.layer
        FROM fragrance_notes fn
        JOIN notes n ON fn.note_id = n.id
        WHERE fn.fragrance_id = ANY(%s::uuid[])
        ORDER BY fn.fragrance_id, fn.layer NULLS LAST, n.name
    """, (frag_ids,))
    notes_by_frag: dict = {}
    for frag_id, name, layer in notes_rows:
        notes_by_frag.setdefault(frag_id, []).append(f"{name} ({layer or 'unspecified'})")

    # Fetch accords for all 10 in one query
    accords_rows = q(cur, """
        SELECT fa.fragrance_id::text, a.name, fa.strength
        FROM fragrance_accords fa
        JOIN accords a ON fa.accord_id = a.id
        WHERE fa.fragrance_id = ANY(%s::uuid[])
        ORDER BY fa.fragrance_id, fa.strength DESC
    """, (frag_ids,))
    accords_by_frag: dict = {}
    for frag_id, name, strength in accords_rows:
        accords_by_frag.setdefault(frag_id, []).append(f"{name} (str={strength})")

    for i, (fid, fname, brand, conc, gender, year, rating, rc) in enumerate(frags, 1):
        fid_str = str(fid)
        notes   = notes_by_frag.get(fid_str, [])
        accords = accords_by_frag.get(fid_str, [])
        log(f"### {i}. {fname} — {brand}")
        log(f"- **Gender:** {gender}  |  **Concentration:** {conc or 'NULL'}  |  **Year:** {year or 'NULL'}")
        log(f"- **Avg Rating:** {rating or 'NULL'}  |  **Rating Count:** {rc or 'NULL'}")
        log(f"- **Notes ({len(notes)}):** {', '.join(notes[:8]) or '—'}{'…' if len(notes) > 8 else ''}")
        log(f"- **Accords ({len(accords)}):** {', '.join(accords[:5]) or '—'}{'…' if len(accords) > 5 else ''}")
        log("")


# ── Step 8: Price listings spot-check ────────────────────────────────────────

def step_prices(cur) -> None:
    log("## 8. Price Listings Spot-Check")
    log("")

    rows = q(cur, """
        SELECT f.name, b.name AS brand, r.name AS retailer,
               pl.price, pl.currency, pl.size_ml, pl.last_updated
        FROM price_listings pl
        JOIN fragrances f  ON pl.fragrance_id = f.id
        JOIN brands b      ON f.brand_id = b.id
        JOIN retailers r   ON pl.retailer_id = r.id
        ORDER BY pl.price DESC
        LIMIT 10
    """)

    if not rows:
        warn("price_listings is empty — skipping spot-check.")
        return

    log(f"| {'Fragrance':<30} | {'Brand':<18} | {'Retailer':<12} | {'Price':>7} | {'Cur':>4} | {'mL':>4} |")
    log(f"|{'-'*32}|{'-'*20}|{'-'*14}|{'-'*9}|{'-'*6}|{'-'*6}|")
    for fname, brand, retailer, price, currency, size_ml, _ in rows:
        log(f"| {fname[:30]:<30} | {brand[:18]:<18} | {retailer[:12]:<12} | {float(price):>7.2f} | {currency:>4} | {size_ml:>4} |")

    # Validate all prices are positive AED
    bad_price = q1(cur, "SELECT COUNT(*) FROM price_listings WHERE price <= 0")
    bad_curr  = q1(cur, "SELECT COUNT(*) FROM price_listings WHERE currency <> 'AED'")
    bad_size  = q1(cur, "SELECT COUNT(*) FROM price_listings WHERE size_ml <= 0")

    log("")
    if bad_price == 0:
        ok("All prices are positive.")
    else:
        fail(f"{bad_price} price_listings rows have price ≤ 0.")

    if bad_curr == 0:
        ok("All prices are in AED.")
    else:
        warn(f"{bad_curr} price_listings rows use a non-AED currency.")

    if bad_size == 0:
        ok("All size_ml values are positive.")
    else:
        fail(f"{bad_size} price_listings rows have size_ml ≤ 0.")
    log("")


# ── Main ──────────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    today = date.today().isoformat()

    log(f"# ScentMatch — Day 14: Database Validation Report")
    log(f"")
    log(f"**Date:** {today}  ")
    log(f"**Database:** Supabase PostgreSQL (Session Mode pooler)  ")
    log(f"**Script:** `Data-Cleaning/scripts/day14_validation.py`  ")
    log(f"")
    log("---")
    log("")

    # ── Connect ───────────────────────────────────────────────────────────────
    db_url = os.environ.get("SUPABASE_DB_URL")
    if not db_url:
        print("[ABORT] SUPABASE_DB_URL not set.")
        sys.exit(1)

    try:
        conn = connect(db_url)
        cur  = conn.cursor()
        # Confirm connection with server version
        ver = q1(cur, "SELECT version()")
        log(f"**Server:** `{ver[:70]}`  ")
        log("")
        log("---")
        log("")
    except Exception as exc:
        print(f"[ABORT] Connection failed: {exc}")
        sys.exit(1)

    # ── Run all steps ─────────────────────────────────────────────────────────
    actual_counts = step_row_counts(cur)
    step_gender(cur)
    step_brand_type(cur)
    step_coverage(cur)
    step_nullability(cur)
    step_orphans(cur)
    step_sample_fragrances(cur)
    step_prices(cur)

    # ── Summary ───────────────────────────────────────────────────────────────
    log("---")
    log("")
    log("## Summary")
    log("")

    if not _failures and not _warnings:
        log("**Result: PASS ✓**")
        log("")
        log("All checks passed with no failures or warnings.")
    elif not _failures:
        log("**Result: PASS with warnings ⚠**")
        log("")
        log(f"0 failures, {len(_warnings)} warning(s):")
        for w in _warnings:
            log(f"- ⚠ {w}")
    else:
        log("**Result: FAIL ✗**")
        log("")
        log(f"{len(_failures)} failure(s), {len(_warnings)} warning(s):")
        for f in _failures:
            log(f"- ✗ {f}")
        for w in _warnings:
            log(f"- ⚠ {w}")
    log("")

    cur.close()
    conn.close()

    # ── Save report ───────────────────────────────────────────────────────────
    save_log()

    # ── Terminal summary ──────────────────────────────────────────────────────
    sep = "=" * 62
    print("")
    print(sep)
    if not _failures:
        result = "PASS" if not _warnings else "PASS (with warnings)"
        print(f"  RESULT: {result}")
    else:
        print(f"  RESULT: FAIL")
    print(f"  Failures : {len(_failures)}")
    print(f"  Warnings : {len(_warnings)}")
    if _failures:
        print("")
        print("  FAILURES:")
        for f in _failures:
            print(f"    ✗ {f}")
    if _warnings:
        print("")
        print("  WARNINGS:")
        for w in _warnings:
            print(f"    ⚠ {w}")
    print(sep)

    sys.exit(1 if _failures else 0)
