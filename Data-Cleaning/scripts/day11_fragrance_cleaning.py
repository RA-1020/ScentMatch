"""
ScentMatch — Day 11: Fragrance Cleaning & CSV Export
=====================================================
Builds the central fragrances table seed file and back-fills fragrance_id
into the junction CSVs produced by Day 10.

Inputs:
  - DataSet/fra_perfumes.csv         (raw, 70,103 rows — UTF-8, comma)
  - DataSet/fra_cleaned.csv          (structured, 24,063 rows — Latin-1, semicolon)
  - Data-Cleaning/output/brands.csv  (1,748 rows — id, name, slug, country, type)
  - Data-Cleaning/output/fragrance_notes.csv   (683,843 rows — id, url, note_id, layer)
  - Data-Cleaning/output/fragrance_accords.csv (553,207 rows — id, url, accord_id, strength)

Outputs:
  - Data-Cleaning/output/fragrances.csv          (id, brand_id, name, concentration,
                                                   gender, year_released, description,
                                                   avg_rating, rating_count,
                                                   fragrantica_url, image_url)
  - Data-Cleaning/output/fragrance_notes.csv     OVERWRITTEN — url → fragrance_id
  - Data-Cleaning/output/fragrance_accords.csv   OVERWRITTEN — url → fragrance_id
  - Data-Cleaning/logs/day11_fragrance_cleaning.md

Run:
  .venv/bin/python Data-Cleaning/scripts/day11_fragrance_cleaning.py
"""

import re
import uuid
import warnings as _warnings
from pathlib import Path
from urllib.parse import urlparse

import pandas as pd

# ── Paths ─────────────────────────────────────────────────────────────────────
ROOT        = Path(__file__).resolve().parents[2]
DATASET_DIR = ROOT / "DataSet"
OUTPUT_DIR  = ROOT / "Data-Cleaning" / "output"
LOGS_DIR    = ROOT / "Data-Cleaning" / "logs"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
LOGS_DIR.mkdir(parents=True, exist_ok=True)

RAW_CSV               = DATASET_DIR / "fra_perfumes.csv"
CLEANED_CSV           = DATASET_DIR / "fra_cleaned.csv"
BRANDS_CSV            = OUTPUT_DIR  / "brands.csv"
FRAGRANCES_CSV        = OUTPUT_DIR  / "fragrances.csv"
FRAGRANCE_NOTES_CSV   = OUTPUT_DIR  / "fragrance_notes.csv"
FRAGRANCE_ACCORDS_CSV = OUTPUT_DIR  / "fragrance_accords.csv"
LOG_MD                = LOGS_DIR    / "day11_fragrance_cleaning.md"

# ── Concentration patterns (longest-first to prevent false matches) ────────────
# Each tuple: (compiled regex, canonical label)
CONCENTRATION_PATTERNS: list[tuple[re.Pattern, str]] = [
    (re.compile(r"extrait\s+de\s+parfum", re.I),        "Extrait"),
    (re.compile(r"eau\s+de\s+parfum|(?<!\w)edp(?!\w)", re.I), "EDP"),
    (re.compile(r"eau\s+de\s+toilette|(?<!\w)edt(?!\w)", re.I), "EDT"),
    (re.compile(r"eau\s+de\s+cologne|(?<!\w)edc(?!\w)", re.I), "Cologne"),
    (re.compile(r"(?<!\w)extrait(?!\w)", re.I),          "Extrait"),  # after "extrait de parfum"
    (re.compile(r"(?<!\w)parfum(?!\w)", re.I),           "Parfum"),   # after EDP
    (re.compile(r"(?<!\w)cologne(?!\w)", re.I),          "Cologne"),  # after EDC
]

# ── Logger ────────────────────────────────────────────────────────────────────
_lines: list[str] = []


def log(line: str = "") -> None:
    print(line)
    _lines.append(line)


def save_log() -> None:
    with open(LOG_MD, "w", encoding="utf-8") as f:
        f.write("\n".join(_lines) + "\n")
    print(f"\n[saved] {LOG_MD.relative_to(ROOT)}")


# ── CSV loader (same pattern as day09/day10) ──────────────────────────────────
def load_csv(path: Path, sep: str = ",") -> tuple[pd.DataFrame, str]:
    """Load CSV with UTF-8 → latin-1 → UTF-8+bad-lines fallback."""
    def _read(enc: str, **extra) -> pd.DataFrame:
        return pd.read_csv(
            path,
            sep=sep,
            dtype=str,
            encoding=enc,
            na_values=[""],
            keep_default_na=False,
            **extra,
        )

    try:
        df = _read("utf-8")
        log(f"  Loaded {len(df):,} rows × {len(df.columns)} cols  [utf-8]  ← {path.name}")
        return df, "utf-8"
    except UnicodeDecodeError as exc:
        log(f"  [WARN] UTF-8 decode failed ({exc})")
        log("  Retrying with latin-1 ...")

    try:
        df = _read("latin-1")
        log(f"  [NOTE] File is NOT utf-8 — loaded as latin-1  ← {path.name}")
        log(f"  Loaded {len(df):,} rows × {len(df.columns)} cols  [latin-1]")
        return df, "latin-1"
    except Exception as exc2:
        log(f"  [WARN] latin-1 also failed: {exc2}")
        log("  Retrying utf-8 with on_bad_lines='warn' ...")

    captured: list[str] = []
    with _warnings.catch_warnings(record=True) as w_list:
        _warnings.simplefilter("always")
        df = _read("utf-8", on_bad_lines="warn")
        captured = [str(w.message) for w in w_list]
    if captured:
        log(f"  [WARN] {len(captured)} bad-line warnings encountered")
    log(f"  Loaded {len(df):,} rows × {len(df.columns)} cols (errors skipped)  ← {path.name}")
    return df, "utf-8 (bad lines skipped)"


# ── Step 1: Load raw CSV + deduplicate ────────────────────────────────────────
def step1_load_raw() -> pd.DataFrame:
    log("STEP 1  Load raw CSV + deduplicate")
    df, _ = load_csv(RAW_CSV, sep=",")
    before = len(df)
    log(f"  rows before cleaning: {before:,}")

    # Drop rows with missing URL
    df = df[df["url"].notna()].copy()
    log(f"  rows after dropping null URLs: {len(df):,}")

    # Drop malformed URLs matching /-NNNN.html (no name slug)
    malformed_mask = df["url"].str.contains(r"/-\d+\.html", regex=True, na=False)
    n_malformed = malformed_mask.sum()
    df = df[~malformed_mask].copy()
    log(f"  dropped {n_malformed} malformed URLs (/-NNNN.html pattern)")
    log(f"  rows after malformed drop: {len(df):,}")

    # Strip commas from Rating Count, convert to int for comparison
    df["_rating_count_int"] = (
        pd.to_numeric(
            df["Rating Count"]
            .fillna("0")
            .str.replace(",", "", regex=False)
            .str.strip()
            .replace("", "0"),
            errors="coerce",
        )
        .fillna(0)
        .astype(int)
    )

    # Deduplicate on url: keep row with highest Rating Count
    before_dedup = len(df)
    df = (
        df.sort_values("_rating_count_int", ascending=False)
        .drop_duplicates(subset="url", keep="first")
        .drop(columns=["_rating_count_int"])
        .reset_index(drop=True)
    )
    log(f"  duplicates removed: {before_dedup - len(df):,}")
    log(f"  rows after dedup: {len(df):,}")
    return df


# ── Step 2: Load cleaned CSV ──────────────────────────────────────────────────
def step2_load_cleaned() -> pd.DataFrame:
    log("STEP 2  Load cleaned CSV")
    df, _ = load_csv(CLEANED_CSV, sep=";")
    return df


# ── Step 3: Load brands.csv ───────────────────────────────────────────────────
def step3_load_brands() -> tuple[dict[str, str], dict[str, str]]:
    """Returns (slug_to_brand_id, slug_to_display_name)."""
    log("STEP 3  Load brands.csv")
    df, _ = load_csv(BRANDS_CSV, sep=",")
    slug_to_brand_id: dict[str, str] = {}
    slug_to_display_name: dict[str, str] = {}
    for _, row in df.iterrows():
        slug = str(row["slug"]).strip().lower() if pd.notna(row["slug"]) else ""
        if slug:
            slug_to_brand_id[slug] = str(row["id"])
            slug_to_display_name[slug] = str(row["name"]) if pd.notna(row["name"]) else ""
    log(f"  slug_to_brand_id entries: {len(slug_to_brand_id):,}")
    return slug_to_brand_id, slug_to_display_name


# ── Step 4: Extract brand slug from URL + assign brand_id ─────────────────────
def step4_assign_brands(
    df: pd.DataFrame,
    slug_to_brand_id: dict[str, str],
) -> pd.DataFrame:
    """Extract brand slug from URL path segment[1], map to brand_id. Drop unmatched rows."""
    log("STEP 4  Extract brand slug from URL + assign brand_id")

    def _extract_slug(url: str) -> str:
        # URL format: https://www.fragrantica.com/perfume/BRAND/name.html
        # path after strip: perfume/BRAND/name.html → parts[1] = BRAND
        try:
            path  = urlparse(url).path          # "/perfume/Mugler/Alien-707.html"
            parts = path.strip("/").split("/")  # ["perfume", "Mugler", "Alien-707.html"]
            return parts[1].lower() if len(parts) > 1 else ""
        except Exception:
            return ""

    df = df.copy()
    df["_brand_slug"] = df["url"].apply(_extract_slug)
    df["brand_id"]    = df["_brand_slug"].map(slug_to_brand_id)

    missing_mask = df["brand_id"].isna()
    n_missing = missing_mask.sum()
    if n_missing:
        log(f"  [WARN] {n_missing:,} rows dropped — brand slug not found in brands.csv:")
        for url in df.loc[missing_mask, "url"].head(20):
            log(f"    {url}")
        if n_missing > 20:
            log(f"    ... and {n_missing - 20} more")
    else:
        log("  brand_id lookup: 0 failures (all slugs matched)")

    df = df[~missing_mask].copy()
    log(f"  rows after brand_id assignment: {len(df):,}")
    return df


# ── Step 5: Clean fragrance names ─────────────────────────────────────────────
def step5_clean_names(
    df: pd.DataFrame,
    cleaned_df: pd.DataFrame,
    slug_to_display_name: dict[str, str],
) -> pd.Series:
    """
    Overlap rows  → use cleaned_df['Perfume']
    Raw-only rows → strip gender suffix first, THEN strip brand display name from end
                    (brand is jammed directly before gender suffix: "Armaffor men")
    """
    log("STEP 5  Clean fragrance names")

    # Build lookup: lowercase url → Perfume from cleaned file
    # fra_cleaned.csv uses lowercase brand path; fra_perfumes.csv uses mixed-case.
    # Normalize both to lowercase for matching.
    cleaned_url_to_name: dict[str, str] = {}
    for _, row in cleaned_df.iterrows():
        url = str(row["url"]).strip().lower() if pd.notna(row["url"]) else ""
        perfume = str(row["Perfume"]).strip() if pd.notna(row["Perfume"]) else ""
        if url and perfume:
            cleaned_url_to_name[url] = perfume

    n_overlap = 0
    n_raw_only = 0
    n_fallback = 0
    names: list[str] = []

    gender_suffixes = ["for women and men", "for women", "for men"]

    for _, row in df.iterrows():
        url        = str(row["url"]).strip() if pd.notna(row["url"]) else ""
        brand_slug = str(row["_brand_slug"]).strip() if pd.notna(row.get("_brand_slug")) else ""

        if url.lower() in cleaned_url_to_name:
            # Overlap row — use cleaned file name directly
            names.append(cleaned_url_to_name[url.lower()])
            n_overlap += 1
        else:
            # Raw-only row — best-effort extraction from Name column
            n_raw_only += 1
            raw_name = str(row["Name"]).strip() if pd.notna(row["Name"]) else ""

            # Step 1: Strip gender suffix FIRST (longest first)
            # Brand is jammed directly before gender suffix: "Armaffor men"
            for suffix in gender_suffixes:
                raw_name = re.sub(
                    rf"\s*{re.escape(suffix)}\s*$", "", raw_name, flags=re.I
                ).strip()

            # Step 2: Strip brand display name from end
            brand_display = slug_to_display_name.get(brand_slug, "")
            if brand_display:
                pattern = re.compile(re.escape(brand_display) + r"\s*$", re.I)
                raw_name = pattern.sub("", raw_name).strip()

            # Fallback 1: raw Name column as-is (handles cases where brand/gender strip
            # removed too much)
            if not raw_name:
                raw_name = str(row["Name"]).strip() if pd.notna(row["Name"]) else ""
                n_fallback += 1

            # Fallback 2: derive from URL slug when Name column is also NULL
            # e.g. ".../Calvin-Klein/CK-One-Essence-94985.html" → "CK One Essence"
            if not raw_name and url:
                slug = urlparse(url).path.split("/")[-1]   # "CK-One-Essence-94985.html"
                slug = slug.replace(".html", "")            # "CK-One-Essence-94985"
                slug = re.sub(r"-\d+$", "", slug)           # "CK-One-Essence"
                raw_name = slug.replace("-", " ")           # "CK One Essence"
                if raw_name:
                    log(f"  [NOTE] URL-slug fallback used for: {url}")

            names.append(raw_name)

    log(f"  overlap rows (cleaned name used): {n_overlap:,}")
    log(f"  raw-only rows (name extracted):   {n_raw_only:,}")
    log(f"  fallbacks to raw Name column:     {n_fallback:,}")
    return pd.Series(names, index=df.index)


# ── Step 6: Parse concentration from name ────────────────────────────────────
def step6_parse_concentration(names: pd.Series) -> pd.Series:
    """Vectorized: check each name against CONCENTRATION_PATTERNS (ordered longest-first)."""
    log("STEP 6  Parse concentration from name")

    def _detect(name: str) -> str | None:
        if not name or not isinstance(name, str):
            return None
        for pattern, label in CONCENTRATION_PATTERNS:
            if pattern.search(name):
                return label
        return None

    result = names.apply(_detect)
    dist = result.value_counts(dropna=False).to_dict()
    log(f"  concentration distribution: {dist}")
    return result


# ── Step 7: Standardize gender ────────────────────────────────────────────────
def step7_standardize_gender(df: pd.DataFrame) -> pd.Series:
    """Map raw Gender col to: female, male, unisex. NaN → unisex."""
    log("STEP 7  Standardize gender")

    gender_map = {
        "for women and men": "unisex",
        "for women":         "female",
        "for men":           "male",
    }

    def _map(val) -> str:
        if pd.isna(val) or str(val).strip() == "":
            return "unisex"
        return gender_map.get(str(val).strip().lower(), "unisex")

    result = df["Gender"].apply(_map)
    log(f"  gender distribution: {result.value_counts().to_dict()}")
    return result


# ── Step 8: Clean year_released ───────────────────────────────────────────────
def step8_clean_year(
    df: pd.DataFrame,
    cleaned_df: pd.DataFrame,
) -> pd.Series:
    """Overlap rows: pull Year from cleaned_df. Validate 1900–2030. Raw-only: None."""
    log("STEP 8  Clean year_released")

    # Build lowercase url → Year from cleaned file (same case-normalization as step5)
    cleaned_url_to_year: dict[str, str] = {}
    for _, row in cleaned_df.iterrows():
        url  = str(row["url"]).strip().lower() if pd.notna(row["url"]) else ""
        year = str(row["Year"]).strip() if pd.notna(row.get("Year")) else ""
        if url and year:
            cleaned_url_to_year[url] = year

    years: list[int | None] = []
    n_valid = 0
    n_null  = 0

    for _, row in df.iterrows():
        url = str(row["url"]).strip().lower() if pd.notna(row["url"]) else ""
        raw_year = cleaned_url_to_year.get(url)
        if raw_year:
            try:
                y = int(float(raw_year))
                if 1900 <= y <= 2030:
                    years.append(y)
                    n_valid += 1
                else:
                    years.append(None)
                    n_null += 1
            except (ValueError, TypeError):
                years.append(None)
                n_null += 1
        else:
            years.append(None)
            n_null += 1

    valid_years = [y for y in years if y is not None]
    log(f"  year_released: {n_valid:,} valid, {n_null:,} NULL")
    if valid_years:
        log(f"  year range: {min(valid_years)}–{max(valid_years)}")
    return pd.Series(years, index=df.index)


# ── Step 9: Clean ratings ─────────────────────────────────────────────────────
def step9_clean_ratings(df: pd.DataFrame) -> tuple[pd.Series, pd.Series]:
    """avg_rating: float 1.0–5.0 or None. rating_count: int ≥0 or None."""
    log("STEP 9  Clean ratings")

    avg_ratings: list[float | None] = []
    rating_counts: list[int | None] = []

    for _, row in df.iterrows():
        # avg_rating
        raw_r = row.get("Rating Value")
        if pd.notna(raw_r) and str(raw_r).strip():
            try:
                r = float(str(raw_r).strip().replace(",", "."))
                avg_ratings.append(r if 1.0 <= r <= 5.0 else None)
            except (ValueError, TypeError):
                avg_ratings.append(None)
        else:
            avg_ratings.append(None)

        # rating_count
        raw_c = row.get("Rating Count")
        if pd.notna(raw_c) and str(raw_c).strip():
            try:
                c = int(str(raw_c).strip().replace(",", ""))
                rating_counts.append(c if c >= 0 else None)
            except (ValueError, TypeError):
                rating_counts.append(None)
        else:
            rating_counts.append(None)

    n_rating_null = sum(1 for x in avg_ratings if x is None)
    n_count_null  = sum(1 for x in rating_counts if x is None)
    log(f"  avg_rating NULL count:   {n_rating_null:,}")
    log(f"  rating_count NULL count: {n_count_null:,}")
    return pd.Series(avg_ratings, index=df.index), pd.Series(rating_counts, index=df.index)


# ── Step 10: Generate UUIDs + url→fragrance_id dict ──────────────────────────
def step10_generate_uuids(df: pd.DataFrame) -> tuple[pd.Series, dict[str, str]]:
    """Generate UUID4 per row. Returns (id_series, url_to_fragrance_id dict)."""
    log("STEP 10 Generate UUIDs")
    ids = [str(uuid.uuid4()) for _ in range(len(df))]
    url_to_fragrance_id: dict[str, str] = {
        str(row["url"]): ids[i]
        for i, (_, row) in enumerate(df.iterrows())
        if pd.notna(row["url"])
    }
    log(f"  generated {len(ids):,} UUIDs")
    log(f"  url_to_fragrance_id entries: {len(url_to_fragrance_id):,}")
    return pd.Series(ids, index=df.index), url_to_fragrance_id


# ── Step 11: Export fragrances.csv ────────────────────────────────────────────
def step11_export_fragrances(df: pd.DataFrame) -> None:
    """Build final columns and write fragrances.csv."""
    log("STEP 11 Export fragrances.csv")

    out = pd.DataFrame({
        "id":              df["id"],
        "brand_id":        df["brand_id"],
        "name":            df["name"],
        "concentration":   df["concentration"],
        "gender":          df["gender"],
        "year_released":   df["year_released"],
        "description":     df["Description"].where(df["Description"].notna(), other=None),
        "avg_rating":      df["avg_rating"],
        "rating_count":    df["rating_count"],
        "fragrantica_url": df["url"],
        "image_url":       None,  # NULL for all rows
    })

    # Sort for deterministic output
    out = out.sort_values(["brand_id", "name"], na_position="last").reset_index(drop=True)

    # Write NULLs as empty string (consistent with brands.csv pattern)
    out.to_csv(FRAGRANCES_CSV, index=False, encoding="utf-8")
    log(f"  fragrances.csv rows: {len(out):,}")
    log(f"  written: {FRAGRANCES_CSV.relative_to(ROOT)}")


# ── Step 12: Post-process junction CSVs ──────────────────────────────────────
def step12_postprocess_junctions(url_to_fragrance_id: dict[str, str]) -> None:
    """
    Load fragrance_notes and fragrance_accords, replace url with fragrance_id, overwrite.

    URL normalization: lowercase both the lookup keys and the junction csv url column
    before mapping, so Day 10's cleaned-file rows (stored under lowercase URLs) also
    get resolved — not dropped as orphans.

    After mapping, deduplicate same-fragrance same-note/accord rows that arose because
    the same fragrance appeared under both a mixed-case (raw) and lowercase (cleaned) URL:
      - fragrance_notes:   keep row with non-NULL layer (cleaned data is higher quality)
      - fragrance_accords: keep row with higher strength value
    """
    log("STEP 12 Post-process junction CSVs")

    # Build a lowercase-keyed copy of the lookup dict
    lower_url_to_frag_id: dict[str, str] = {
        k.lower(): v for k, v in url_to_fragrance_id.items()
    }

    # ── fragrance_notes ───────────────────────────────────────────────────────
    log("  processing fragrance_notes.csv ...")
    ndf, _ = load_csv(FRAGRANCE_NOTES_CSV, sep=",")
    n_before = len(ndf)

    ndf["fragrance_id"] = ndf["url"].str.lower().map(lower_url_to_frag_id)
    n_orphan = ndf["fragrance_id"].isna().sum()
    ndf = ndf[ndf["fragrance_id"].notna()].copy()
    log(f"    mapped: {len(ndf):,} rows  (orphans dropped: {n_orphan:,})")

    # Deduplicate (fragrance_id, note_id): keep row with non-NULL layer first, then any
    # Sort: non-null layer first (layer IS NULL sorts last), then stable by original order
    ndf["_has_layer"] = ndf["layer"].notna().astype(int)
    ndf = (
        ndf.sort_values(["fragrance_id", "note_id", "_has_layer"], ascending=[True, True, False])
        .drop_duplicates(subset=["fragrance_id", "note_id"], keep="first")
        .drop(columns=["_has_layer"])
    )
    n_dedup_notes = len(ndf)
    log(f"    after dedup (fragrance_id, note_id): {n_dedup_notes:,} rows  "
        f"(removed {n_before - n_orphan - n_dedup_notes:,} duplicates)")

    ndf = ndf[["id", "fragrance_id", "note_id", "layer"]]
    ndf.to_csv(FRAGRANCE_NOTES_CSV, index=False, encoding="utf-8")
    log(f"    fragrance_notes.csv: {n_before:,} → {n_dedup_notes:,} rows")
    log(f"    written: {FRAGRANCE_NOTES_CSV.relative_to(ROOT)}")

    # ── fragrance_accords ─────────────────────────────────────────────────────
    log("  processing fragrance_accords.csv ...")
    adf, _ = load_csv(FRAGRANCE_ACCORDS_CSV, sep=",")
    a_before = len(adf)

    adf["fragrance_id"] = adf["url"].str.lower().map(lower_url_to_frag_id)
    a_orphan = adf["fragrance_id"].isna().sum()
    adf = adf[adf["fragrance_id"].notna()].copy()
    log(f"    mapped: {len(adf):,} rows  (orphans dropped: {a_orphan:,})")

    # Deduplicate (fragrance_id, accord_id): keep row with higher strength
    adf["strength"] = pd.to_numeric(adf["strength"], errors="coerce").fillna(0).astype(int)
    adf = (
        adf.sort_values(["fragrance_id", "accord_id", "strength"], ascending=[True, True, False])
        .drop_duplicates(subset=["fragrance_id", "accord_id"], keep="first")
    )
    a_dedup = len(adf)
    log(f"    after dedup (fragrance_id, accord_id): {a_dedup:,} rows  "
        f"(removed {a_before - a_orphan - a_dedup:,} duplicates)")

    adf = adf[["id", "fragrance_id", "accord_id", "strength"]]
    adf.to_csv(FRAGRANCE_ACCORDS_CSV, index=False, encoding="utf-8")
    log(f"    fragrance_accords.csv: {a_before:,} → {a_dedup:,} rows")
    log(f"    written: {FRAGRANCE_ACCORDS_CSV.relative_to(ROOT)}")


# ── Step 13: Validation ───────────────────────────────────────────────────────
def step13_validate(df: pd.DataFrame) -> None:
    """Run all validation checks on fragrances + junction CSVs."""
    log("")
    log("STEP 13 Validation")
    log("── fragrances.csv ───────────────────────────────────")

    # Row count
    log(f"  row count: {len(df):,}  (expect ~69,946)")

    # Brand coverage
    n_unique_brands_in_frags = df["brand_id"].nunique()
    brands_df, _ = load_csv(BRANDS_CSV)
    total_brands = len(brands_df)
    log(f"  unique brand_ids in fragrances: {n_unique_brands_in_frags:,} / {total_brands:,} total brands")

    # Null checks
    n_null_brand = df["brand_id"].isna().sum()
    log(f"  brand_id NULL count: {n_null_brand:,}  (expect 0)")

    n_empty_name = (df["name"].isna() | (df["name"].str.strip() == "")).sum()
    log(f"  name empty/null count: {n_empty_name:,}  (expect 0)")

    # Gender distribution
    log(f"  gender distribution: {df['gender'].value_counts().to_dict()}")

    # Concentration distribution
    conc_dist = df["concentration"].value_counts(dropna=False).to_dict()
    log(f"  concentration distribution: {conc_dist}")

    # Year
    n_year_null = df["year_released"].isna().sum()
    valid_years = df["year_released"].dropna().astype(int)
    year_range = f"{valid_years.min()}–{valid_years.max()}" if len(valid_years) else "N/A"
    log(f"  year_released NULL count: {n_year_null:,}  range: {year_range}")

    # Ratings
    log(f"  avg_rating NULL count:   {df['avg_rating'].isna().sum():,}")
    log(f"  rating_count NULL count: {df['rating_count'].isna().sum():,}")

    # Junction CSVs
    log("── junction CSVs ────────────────────────────────────")
    frag_id_set = set(df["id"].dropna())

    for path, pair_cols in [
        (FRAGRANCE_NOTES_CSV,   ("fragrance_id", "note_id")),
        (FRAGRANCE_ACCORDS_CSV, ("fragrance_id", "accord_id")),
    ]:
        jdf, _ = load_csv(path, sep=",")
        log(f"  {path.name}: {len(jdf):,} rows")

        # Orphan check
        orphans = jdf[~jdf["fragrance_id"].isin(frag_id_set)]
        log(f"  {path.name} orphans (fragrance_id not in fragrances): {len(orphans):,}  (expect 0)")

        # Duplicate check
        dup_count = jdf.duplicated(subset=list(pair_cols)).sum()
        log(f"  {path.name} duplicate ({pair_cols[0]}, {pair_cols[1]}) pairs: {dup_count:,}  (expect 0)")

    log("─────────────────────────────────────────────────────")


# ── Entry point ───────────────────────────────────────────────────────────────
if __name__ == "__main__":
    log("=" * 60)
    log("ScentMatch — Day 11: Fragrance Cleaning & CSV Export")
    log("=" * 60)
    log("")

    raw_df = step1_load_raw()
    log("")

    cleaned_df = step2_load_cleaned()
    log("")

    slug_to_brand_id, slug_to_display_name = step3_load_brands()
    log("")

    raw_df = step4_assign_brands(raw_df, slug_to_brand_id)
    log("")

    raw_df["name"]          = step5_clean_names(raw_df, cleaned_df, slug_to_display_name)
    log("")

    raw_df["concentration"] = step6_parse_concentration(raw_df["name"])
    log("")

    raw_df["gender"]        = step7_standardize_gender(raw_df)
    log("")

    raw_df["year_released"] = step8_clean_year(raw_df, cleaned_df)
    log("")

    raw_df["avg_rating"], raw_df["rating_count"] = step9_clean_ratings(raw_df)
    log("")

    raw_df["id"], url_to_fragrance_id = step10_generate_uuids(raw_df)
    log("")

    step11_export_fragrances(raw_df)
    log("")

    step12_postprocess_junctions(url_to_fragrance_id)
    log("")

    step13_validate(raw_df)
    log("")

    log("STEP 14 Save log")
    save_log()
