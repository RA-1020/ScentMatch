"""
ScentMatch — Day 11: Output Validation
=======================================
Validates all Day 11 outputs against expected schema and referential integrity.

Checks:
  1. fragrances.csv — row counts, nulls, enum values, range checks, no-dup URL, FK to brands
  2. fragrance_notes.csv — fragrance_id col, no orphans, no dups, valid layer values
  3. fragrance_accords.csv — fragrance_id col, no orphans, no dups, strength 1-5
  4. Cross-check — 5 random fragrances with brand name + first 3 notes
  5. Summary stats table

Run:
  .venv/bin/python Data-Cleaning/scripts/day11_validate.py
"""

import random
from pathlib import Path

import pandas as pd

# ── Paths ─────────────────────────────────────────────────────────────────────
ROOT       = Path(__file__).resolve().parents[2]
OUTPUT_DIR = ROOT / "Data-Cleaning" / "output"

FRAGRANCES_CSV        = OUTPUT_DIR / "fragrances.csv"
FRAGRANCE_NOTES_CSV   = OUTPUT_DIR / "fragrance_notes.csv"
FRAGRANCE_ACCORDS_CSV = OUTPUT_DIR / "fragrance_accords.csv"
BRANDS_CSV            = OUTPUT_DIR / "brands.csv"
NOTES_CSV             = OUTPUT_DIR / "notes.csv"
ACCORDS_CSV           = OUTPUT_DIR / "accords.csv"

# ── Allowed enum values ────────────────────────────────────────────────────────
VALID_GENDERS        = {"male", "female", "unisex"}
VALID_CONCENTRATIONS = {"EDT", "EDP", "Parfum", "Cologne", "Extrait"}
VALID_LAYERS         = {"top", "middle", "base"}

# ── Logger ────────────────────────────────────────────────────────────────────
_lines: list[str] = []
_failures: list[str] = []


def log(line: str = "") -> None:
    print(line)
    _lines.append(line)


def ok(msg: str) -> None:
    log(f"  [OK]   {msg}")


def fail(msg: str) -> None:
    log(f"  [FAIL] {msg}")
    _failures.append(msg)


def warn(msg: str) -> None:
    log(f"  [WARN] {msg}")


# ── Load helper ───────────────────────────────────────────────────────────────
def load(path: Path, sep: str = ",") -> pd.DataFrame:
    df = pd.read_csv(path, sep=sep, dtype=str, encoding="utf-8",
                     na_values=[""], keep_default_na=False)
    log(f"  loaded {path.name}: {len(df):,} rows × {len(df.columns)} cols")
    return df


# ── Check 1: fragrances.csv ───────────────────────────────────────────────────
def check_fragrances(frags: pd.DataFrame, brands: pd.DataFrame) -> dict:
    log("")
    log("CHECK 1  fragrances.csv")
    log("─" * 56)
    stats: dict = {}

    # Row count
    n = len(frags)
    stats["fragrances_rows"] = n
    if 69_900 <= n <= 70_000:
        ok(f"row count: {n:,}  (expected ~69,946)")
    else:
        fail(f"row count: {n:,}  (expected ~69,946)")

    # Required columns present
    required = ["id", "brand_id", "name", "concentration", "gender",
                "year_released", "description", "avg_rating", "rating_count",
                "fragrantica_url", "image_url"]
    missing_cols = [c for c in required if c not in frags.columns]
    if missing_cols:
        fail(f"missing columns: {missing_cols}")
        return stats
    ok(f"all {len(required)} required columns present")

    # brand_id nulls
    null_brand = frags["brand_id"].isna().sum()
    stats["null_brand_id"] = null_brand
    if null_brand == 0:
        ok("zero NULL brand_id")
    else:
        fail(f"{null_brand:,} NULL brand_id values")

    # name nulls / empty
    null_name = (frags["name"].isna() | (frags["name"].str.strip() == "")).sum()
    stats["null_name"] = null_name
    if null_name == 0:
        ok("zero NULL/empty name")
    else:
        fail(f"{null_name:,} NULL/empty name values")

    # gender nulls
    null_gender = frags["gender"].isna().sum()
    stats["null_gender"] = null_gender
    if null_gender == 0:
        ok("zero NULL gender")
    else:
        fail(f"{null_gender:,} NULL gender values")

    # gender enum
    bad_gender = frags.loc[frags["gender"].notna(), "gender"]
    bad_gender = bad_gender[~bad_gender.isin(VALID_GENDERS)]
    stats["invalid_gender"] = len(bad_gender)
    if bad_gender.empty:
        ok(f"all gender values in {VALID_GENDERS}")
    else:
        fail(f"{len(bad_gender):,} invalid gender values: {bad_gender.value_counts().to_dict()}")

    # concentration enum (nulls are OK)
    conc_notnull = frags.loc[frags["concentration"].notna(), "concentration"]
    bad_conc = conc_notnull[~conc_notnull.isin(VALID_CONCENTRATIONS)]
    stats["invalid_concentration"] = len(bad_conc)
    stats["concentration_dist"] = conc_notnull.value_counts().to_dict()
    if bad_conc.empty:
        ok(f"all non-null concentration values in {VALID_CONCENTRATIONS}")
    else:
        fail(f"{len(bad_conc):,} invalid concentration values: {bad_conc.value_counts().to_dict()}")

    # year_released range (nulls OK)
    yr = pd.to_numeric(frags["year_released"], errors="coerce")
    yr_notnull = yr.dropna()
    out_of_range = ((yr_notnull < 1900) | (yr_notnull > 2030)).sum()
    stats["year_valid"] = len(yr_notnull)
    stats["year_null"]  = yr.isna().sum()
    stats["year_out_of_range"] = int(out_of_range)
    if out_of_range == 0:
        ok(f"all {len(yr_notnull):,} non-null year_released in 1900–2030"
           f"  (range: {int(yr_notnull.min())}–{int(yr_notnull.max())})")
    else:
        fail(f"{out_of_range:,} year_released values outside 1900–2030")

    # avg_rating range (nulls OK)
    avg_r = pd.to_numeric(frags["avg_rating"], errors="coerce")
    avg_notnull = avg_r.dropna()
    bad_rating = ((avg_notnull < 1.0) | (avg_notnull > 5.0)).sum()
    stats["avg_rating_null"]        = avg_r.isna().sum()
    stats["avg_rating_out_of_range"] = int(bad_rating)
    if bad_rating == 0:
        ok(f"all {len(avg_notnull):,} non-null avg_rating in 1.0–5.0")
    else:
        fail(f"{bad_rating:,} avg_rating values outside 1.0–5.0")

    # rating_count non-negative integers (nulls OK)
    cnt = pd.to_numeric(frags["rating_count"], errors="coerce")
    cnt_notnull = cnt.dropna()
    bad_count = (cnt_notnull < 0).sum()
    stats["rating_count_null"]    = cnt.isna().sum()
    stats["rating_count_negative"] = int(bad_count)
    if bad_count == 0:
        ok(f"all {len(cnt_notnull):,} non-null rating_count are non-negative integers")
    else:
        fail(f"{bad_count:,} negative rating_count values")

    # fragrantica_url duplicates (among non-null)
    url_notnull = frags["fragrantica_url"].dropna()
    dup_urls = url_notnull.duplicated().sum()
    stats["dup_fragrantica_url"] = int(dup_urls)
    if dup_urls == 0:
        ok(f"zero duplicate fragrantica_url (among {len(url_notnull):,} non-null)")
    else:
        fail(f"{dup_urls:,} duplicate fragrantica_url values")

    # FK: every brand_id exists in brands.csv
    valid_brand_ids = set(brands["id"].dropna())
    frag_brand_ids  = set(frags["brand_id"].dropna())
    orphan_brands   = frag_brand_ids - valid_brand_ids
    stats["orphan_brand_ids"] = len(orphan_brands)
    if not orphan_brands:
        ok(f"all brand_id values exist in brands.csv  ({len(frag_brand_ids):,} unique)")
    else:
        fail(f"{len(orphan_brands):,} brand_id values not in brands.csv: {list(orphan_brands)[:5]}")

    return stats


# ── Check 2: fragrance_notes.csv ──────────────────────────────────────────────
def check_notes(fn: pd.DataFrame, frags: pd.DataFrame, notes: pd.DataFrame) -> dict:
    log("")
    log("CHECK 2  fragrance_notes.csv")
    log("─" * 56)
    stats: dict = {}

    stats["notes_rows"] = len(fn)

    # fragrance_id column exists (not url)
    if "fragrance_id" in fn.columns and "url" not in fn.columns:
        ok("column is 'fragrance_id' (not 'url')")
    elif "url" in fn.columns:
        fail("column 'url' still present — step12 did not replace it")
    else:
        fail("'fragrance_id' column missing")

    # orphan fragrance_ids
    valid_frag_ids = set(frags["id"].dropna())
    fn_frag_ids    = set(fn["fragrance_id"].dropna())
    orphan_frags   = fn_frag_ids - valid_frag_ids
    stats["notes_orphan_fragrance_ids"] = len(orphan_frags)
    if not orphan_frags:
        ok(f"zero orphan fragrance_id  ({len(fn_frag_ids):,} unique)")
    else:
        fail(f"{len(orphan_frags):,} orphan fragrance_id values not in fragrances.csv")

    # orphan note_ids
    valid_note_ids = set(notes["id"].dropna())
    fn_note_ids    = set(fn["note_id"].dropna())
    orphan_notes   = fn_note_ids - valid_note_ids
    stats["notes_orphan_note_ids"] = len(orphan_notes)
    if not orphan_notes:
        ok(f"zero orphan note_id  ({len(fn_note_ids):,} unique)")
    else:
        fail(f"{len(orphan_notes):,} orphan note_id values not in notes.csv")

    # duplicate (fragrance_id, note_id) pairs
    dup_pairs = fn.duplicated(subset=["fragrance_id", "note_id"]).sum()
    stats["notes_dup_pairs"] = int(dup_pairs)
    if dup_pairs == 0:
        ok("zero duplicate (fragrance_id, note_id) pairs")
    else:
        fail(f"{dup_pairs:,} duplicate (fragrance_id, note_id) pairs")

    # layer enum (nulls OK)
    layer_notnull = fn.loc[fn["layer"].notna(), "layer"]
    bad_layer = layer_notnull[~layer_notnull.isin(VALID_LAYERS)]
    stats["notes_layer_dist"]    = layer_notnull.value_counts().to_dict()
    stats["notes_null_layer"]    = fn["layer"].isna().sum()
    stats["notes_invalid_layer"] = len(bad_layer)
    if bad_layer.empty:
        ok(f"all non-null layer values in {VALID_LAYERS}")
        log(f"    layer distribution: {layer_notnull.value_counts().to_dict()}")
    else:
        fail(f"{len(bad_layer):,} invalid layer values: {bad_layer.value_counts().to_dict()}")

    return stats


# ── Check 3: fragrance_accords.csv ───────────────────────────────────────────
def check_accords(fa: pd.DataFrame, frags: pd.DataFrame, accords: pd.DataFrame) -> dict:
    log("")
    log("CHECK 3  fragrance_accords.csv")
    log("─" * 56)
    stats: dict = {}

    stats["accords_rows"] = len(fa)

    # fragrance_id column exists (not url)
    if "fragrance_id" in fa.columns and "url" not in fa.columns:
        ok("column is 'fragrance_id' (not 'url')")
    elif "url" in fa.columns:
        fail("column 'url' still present — step12 did not replace it")
    else:
        fail("'fragrance_id' column missing")

    # orphan fragrance_ids
    valid_frag_ids  = set(frags["id"].dropna())
    fa_frag_ids     = set(fa["fragrance_id"].dropna())
    orphan_frags    = fa_frag_ids - valid_frag_ids
    stats["accords_orphan_fragrance_ids"] = len(orphan_frags)
    if not orphan_frags:
        ok(f"zero orphan fragrance_id  ({len(fa_frag_ids):,} unique)")
    else:
        fail(f"{len(orphan_frags):,} orphan fragrance_id values not in fragrances.csv")

    # orphan accord_ids
    valid_accord_ids = set(accords["id"].dropna())
    fa_accord_ids    = set(fa["accord_id"].dropna())
    orphan_accords   = fa_accord_ids - valid_accord_ids
    stats["accords_orphan_accord_ids"] = len(orphan_accords)
    if not orphan_accords:
        ok(f"zero orphan accord_id  ({len(fa_accord_ids):,} unique)")
    else:
        fail(f"{len(orphan_accords):,} orphan accord_id values not in accords.csv")

    # duplicate (fragrance_id, accord_id) pairs
    dup_pairs = fa.duplicated(subset=["fragrance_id", "accord_id"]).sum()
    stats["accords_dup_pairs"] = int(dup_pairs)
    if dup_pairs == 0:
        ok("zero duplicate (fragrance_id, accord_id) pairs")
    else:
        fail(f"{dup_pairs:,} duplicate (fragrance_id, accord_id) pairs")

    # strength values must be integers 1-5 (no nulls allowed per day10 logic)
    strength = pd.to_numeric(fa["strength"], errors="coerce")
    null_strength = strength.isna().sum()
    bad_strength  = ((strength < 1) | (strength > 5)).sum()
    stats["accords_null_strength"]    = int(null_strength)
    stats["accords_invalid_strength"] = int(bad_strength)
    if null_strength == 0 and bad_strength == 0:
        ok(f"all {len(strength):,} strength values are integers 1–5")
        log(f"    strength distribution: {fa['strength'].value_counts().sort_index().to_dict()}")
    else:
        if null_strength:
            fail(f"{null_strength:,} NULL strength values")
        if bad_strength:
            fail(f"{bad_strength:,} strength values outside 1–5")

    return stats


# ── Check 4: Cross-check sample ───────────────────────────────────────────────
def cross_check_sample(
    frags: pd.DataFrame,
    brands: pd.DataFrame,
    fn: pd.DataFrame,
    notes: pd.DataFrame,
) -> None:
    log("")
    log("CHECK 4  Cross-check: 5 random fragrances")
    log("─" * 56)

    # Build lookup dicts
    brand_id_to_name: dict[str, str] = dict(zip(brands["id"], brands["name"]))
    note_id_to_name:  dict[str, str] = dict(zip(notes["id"], notes["name"]))

    random.seed(42)
    sample = frags.dropna(subset=["brand_id"]).sample(5, random_state=42)

    for _, row in sample.iterrows():
        frag_id    = row["id"]
        frag_name  = row["name"]
        brand_name = brand_id_to_name.get(row["brand_id"], "UNKNOWN")
        gender     = row["gender"]
        year       = row["year_released"] if pd.notna(row["year_released"]) else "?"
        conc       = row["concentration"] if pd.notna(row["concentration"]) else "?"

        # First 3 notes for this fragrance
        frag_notes = fn[fn["fragrance_id"] == frag_id].head(3)
        note_strs: list[str] = []
        for _, nr in frag_notes.iterrows():
            note_name  = note_id_to_name.get(nr["note_id"], "?")
            layer      = nr["layer"] if pd.notna(nr["layer"]) else "?"
            note_strs.append(f"{note_name} ({layer})")

        notes_display = ", ".join(note_strs) if note_strs else "(no notes)"
        log(f"  [{brand_name}] {frag_name}  |  {gender}  |  {conc}  |  {year}")
        log(f"    notes: {notes_display}")


# ── Check 5: Summary stats table ─────────────────────────────────────────────
def print_summary(all_stats: dict, failures: list[str]) -> None:
    log("")
    log("CHECK 5  Summary")
    log("═" * 56)
    rows = [
        ("fragrances.csv rows",          all_stats.get("fragrances_rows", "?")),
        ("null brand_id",                 all_stats.get("null_brand_id", "?")),
        ("null/empty name",               all_stats.get("null_name", "?")),
        ("null gender",                   all_stats.get("null_gender", "?")),
        ("invalid gender values",         all_stats.get("invalid_gender", "?")),
        ("invalid concentration values",  all_stats.get("invalid_concentration", "?")),
        ("year out of range",             all_stats.get("year_out_of_range", "?")),
        ("avg_rating out of range",       all_stats.get("avg_rating_out_of_range", "?")),
        ("rating_count negative",         all_stats.get("rating_count_negative", "?")),
        ("duplicate fragrantica_url",     all_stats.get("dup_fragrantica_url", "?")),
        ("orphan brand_ids",              all_stats.get("orphan_brand_ids", "?")),
        ("fragrance_notes.csv rows",      all_stats.get("notes_rows", "?")),
        ("notes orphan fragrance_ids",    all_stats.get("notes_orphan_fragrance_ids", "?")),
        ("notes orphan note_ids",         all_stats.get("notes_orphan_note_ids", "?")),
        ("notes duplicate pairs",         all_stats.get("notes_dup_pairs", "?")),
        ("notes invalid layer values",    all_stats.get("notes_invalid_layer", "?")),
        ("fragrance_accords.csv rows",    all_stats.get("accords_rows", "?")),
        ("accords orphan fragrance_ids",  all_stats.get("accords_orphan_fragrance_ids", "?")),
        ("accords orphan accord_ids",     all_stats.get("accords_orphan_accord_ids", "?")),
        ("accords duplicate pairs",       all_stats.get("accords_dup_pairs", "?")),
        ("accords invalid strength",      all_stats.get("accords_invalid_strength", "?")),
    ]
    col_w = max(len(r[0]) for r in rows) + 2
    for label, val in rows:
        log(f"  {label:<{col_w}} {val:>10,}" if isinstance(val, int) else f"  {label:<{col_w}} {val!s:>10}")

    log("")
    if failures:
        log(f"  RESULT: {len(failures)} FAILURE(S)")
        for f in failures:
            log(f"    ✗ {f}")
    else:
        log("  RESULT: ALL CHECKS PASSED")
    log("═" * 56)


# ── Entry point ───────────────────────────────────────────────────────────────
if __name__ == "__main__":
    log("=" * 56)
    log("ScentMatch — Day 11: Output Validation")
    log("=" * 56)

    log("")
    log("Loading reference files ...")
    brands  = load(BRANDS_CSV)
    notes   = load(NOTES_CSV)
    accords = load(ACCORDS_CSV)

    log("")
    log("Loading Day 11 outputs ...")
    frags = load(FRAGRANCES_CSV)
    fn    = load(FRAGRANCE_NOTES_CSV)
    fa    = load(FRAGRANCE_ACCORDS_CSV)

    all_stats: dict = {}

    s1 = check_fragrances(frags, brands)
    all_stats.update(s1)

    s2 = check_notes(fn, frags, notes)
    all_stats.update(s2)

    s3 = check_accords(fa, frags, accords)
    all_stats.update(s3)

    cross_check_sample(frags, brands, fn, notes)

    print_summary(all_stats, _failures)
