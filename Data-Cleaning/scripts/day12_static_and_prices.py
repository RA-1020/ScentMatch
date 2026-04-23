"""
ScentMatch — Day 12: Perfumers, Static Lookups, Season/Occasion Auto-Assignment, Price Seeding
================================================================================================
Extracts perfumers from the raw CSV, generates static lookup tables (seasons/occasions/retailers),
auto-assigns seasons and occasions from accord signal, and seeds price listings.

Inputs:
  - DataSet/fra_perfumes.csv                    (raw, 70,103 rows — UTF-8, comma)
  - Data-Cleaning/output/fragrances.csv         (69,946 rows — id, brand_id, name, ..., fragrantica_url)
  - Data-Cleaning/output/brands.csv             (1,748 rows — id, name, slug, country, type)
  - Data-Cleaning/output/accords.csv            (90 rows — id, name, color_hex)
  - Data-Cleaning/output/fragrance_accords.csv  (553,207 rows — id, fragrance_id, accord_id, strength)

Outputs:
  - Data-Cleaning/output/perfumers.csv
  - Data-Cleaning/output/fragrance_perfumers.csv
  - Data-Cleaning/output/seasons.csv
  - Data-Cleaning/output/occasions.csv
  - Data-Cleaning/output/retailers.csv
  - Data-Cleaning/output/fragrance_seasons.csv
  - Data-Cleaning/output/fragrance_occasions.csv
  - Data-Cleaning/output/price_listings.csv
  - Data-Cleaning/logs/day12_static_and_prices.md

Run:
  .venv/bin/python Data-Cleaning/scripts/day12_static_and_prices.py
"""

import ast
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

RAW_CSV                    = DATASET_DIR / "fra_perfumes.csv"
FRAGRANCES_CSV             = OUTPUT_DIR  / "fragrances.csv"
BRANDS_CSV                 = OUTPUT_DIR  / "brands.csv"
ACCORDS_CSV                = OUTPUT_DIR  / "accords.csv"
FRAGRANCE_ACCORDS_CSV      = OUTPUT_DIR  / "fragrance_accords.csv"
PERFUMERS_CSV              = OUTPUT_DIR  / "perfumers.csv"
FRAGRANCE_PERFUMERS_CSV    = OUTPUT_DIR  / "fragrance_perfumers.csv"
SEASONS_CSV                = OUTPUT_DIR  / "seasons.csv"
OCCASIONS_CSV              = OUTPUT_DIR  / "occasions.csv"
RETAILERS_CSV              = OUTPUT_DIR  / "retailers.csv"
FRAGRANCE_SEASONS_CSV      = OUTPUT_DIR  / "fragrance_seasons.csv"
FRAGRANCE_OCCASIONS_CSV    = OUTPUT_DIR  / "fragrance_occasions.csv"
PRICE_LISTINGS_CSV         = OUTPUT_DIR  / "price_listings.csv"
LOG_MD                     = LOGS_DIR    / "day12_static_and_prices.md"

# ── Season → accord name sets (exact lowercase match) ─────────────────────────
SEASON_ACCORDS: dict[str, set[str]] = {
    "Summer": {"citrus", "fresh", "aquatic", "fresh spicy", "aromatic", "ozonic",
               "tropical", "green", "fruity"},
    "Winter": {"oud", "amber", "warm spicy", "balsamic", "leather", "smoky",
               "resinous", "animalic"},
    "Spring": {"floral", "green", "powdery", "white floral", "yellow floral",
               "rose", "musky", "soft spicy"},
    "Fall":   {"woody", "earthy", "mossy", "aromatic", "spicy", "tobacco",
               "coffee", "cacao"},
}

# ── Occasion → accord name sets (exact lowercase match) ───────────────────────
OCCASION_ACCORDS: dict[str, set[str]] = {
    "Date Night":       {"oud", "amber", "warm spicy", "sweet", "balsamic",
                         "animalic", "musky", "vanilla"},
    "Office":           {"fresh", "aromatic", "citrus", "green", "aquatic",
                         "powdery", "clean", "soapy"},
    "Casual":           {"citrus", "aquatic", "fresh", "aromatic", "green",
                         "fruity", "tropical"},
    "Formal":           {"woody", "leather", "aromatic", "powdery", "spicy",
                         "amber", "smoky"},
    "Evening Out":      {"oud", "spicy", "sweet", "amber", "warm spicy",
                         "smoky", "leather", "boozy"},
    "Sport":            {"citrus", "aquatic", "fresh", "ozonic", "aromatic",
                         "green", "minty"},
    "Special Occasion": {"oud", "rose", "floral", "amber", "balsamic",
                         "sweet", "animalic", "leather"},
}

# ── Brand slug aliases (PRICES slug → actual brands.csv slug) ─────────────────
SLUG_ALIASES: dict[str, str] = {
    "christian-dior":           "dior",
    "thierry-mugler":           "mugler",
    "viktor-rolf":              "viktor-rolf",
    "maison-martin-margiela":   "maison-martin-margiela",
    "dolce-gabbana":            "dolce-gabbana",
    "carolina-herrera":         "carolina-herrera",
    "maison-alhambra":          "maison-alhambra",
    "lattafa-perfumes":         "lattafa-perfumes",
    "jean-paul-gaultier":       "jean-paul-gaultier",
    "initio-parfums-prives":    "initio-parfums-prives",
    "parfums-de-marly":         "parfums-de-marly",
    "maison-francis-kurkdjian": "maison-francis-kurkdjian",
    "swiss-arabian":            "swiss-arabian",
    "al-haramain":              "al-haramain-perfumes",
    "giorgio-armani":           "giorgio-armani",
}

# ── Hardcoded price data ───────────────────────────────────────────────────────
# (brand_slug, name_search, retailer_name, price_aed, currency, size_ml)
PRICES: list[tuple] = [
    # --- MEN'S ORIGINALS ---
    # NOTE: many Fragrantica names are stored as lowercase URL slugs (e.g. "tobacco-vanille")
    # The find_fragrance_id function tries both space-form and hyphen-slug form.
    ("creed",                    "Aventus",                          "Noon.com",    937,  "AED", 100),
    ("creed",                    "Aventus",                          "Amazon.ae",   956,  "AED", 100),
    ("christian-dior",           "sauvage-eau-de-parfum",           "Noon.com",    531,  "AED", 100),
    ("christian-dior",           "sauvage-eau-de-parfum",           "Sharaf DG",   526,  "AED", 100),
    ("tom-ford",                 "Oud Wood",                         "Noon.com",    850,  "AED", 100),
    ("tom-ford",                 "Tobacco Vanille",                  "Noon.com",    999,  "AED", 100),
    ("tom-ford",                 "Tobacco Vanille",                  "Amazon.ae",  1199,  "AED", 100),
    ("tom-ford",                 "Lost Cherry",                      "Noon.com",   1099,  "AED", 100),
    ("yves-saint-laurent",       "la-nuit-de-l-homme",              "Noon.com",    249,  "AED", 100),
    ("versace",                  "Eros",                             "Noon.com",    157,  "AED", 100),
    ("chanel",                   "bleu-de-chanel-eau-de-parfum",    "Noon.com",    686,  "AED", 100),
    ("jean-paul-gaultier",       "Ultra Male",                       "Noon.com",    331,  "AED", 125),
    ("parfums-de-marly",         "Layton",                           "Noon.com",    849,  "AED", 125),
    ("parfums-de-marly",         "Pegasus",                          "Noon.com",    600,  "AED", 125),
    ("giorgio-armani",           "Acqua di Gio Profumo",             "Amazon.ae",   579,  "AED",  75),
    ("prada",                    "prada-l-homme",                    "Noon.com",    312,  "AED", 100),
    ("initio-parfums-prives",    "Oud for Greatness",                "Noon.com",    984,  "AED",  90),
    ("amouage",                  "Reflection Man",                   "Amazon.ae",   899,  "AED", 100),
    ("dolce-gabbana",            "the-one-for-men-eau-de-parfum",    "Noon.com",    231,  "AED", 100),
    ("chanel",                   "allure-homme-sport-eau-extreme",  "Noon.com",    525,  "AED", 100),
    ("valentino",                "valentino-uomo-intense",          "Noon.com",    359,  "AED", 100),
    ("xerjoff",                  "Naxos",                            "Noon.com",    595,  "AED", 100),
    ("montblanc",                "Explorer",                         "Noon.com",    175,  "AED", 100),

    # --- MEN'S DUPES ---
    ("armaf",                    "Club de Nuit Intense Man",         "Noon.com",    105,  "AED", 105),
    ("armaf",                    "Club de Nuit Intense Man",         "Amazon.ae",   102,  "AED", 105),
    ("lattafa-perfumes",         "Asad",                             "Noon.com",     67,  "AED", 100),
    ("al-haramain",              "l-aventure",                      "Noon.com",    120,  "AED", 100),
    ("lattafa-perfumes",         "Oud for Glory",                    "Amazon.ae",    77,  "AED", 100),
    ("lattafa-perfumes",         "Khamrah",                          "Noon.com",     88,  "AED", 100),
    ("afnan",                    "9PM",                              "Noon.com",     87,  "AED", 100),
    ("lattafa-perfumes",         "Hayaati",                          "Noon.com",     58,  "AED", 100),
    ("armaf",                    "Tres Nuit",                        "Noon.com",    100,  "AED", 100),
    ("lattafa-perfumes",         "bade-e-al-oud-amethyst",          "Noon.com",     80,  "AED", 100),
    ("al-haramain",              "amber-oud-gold-edition",          "Amazon.ae",   250,  "AED", 120),
    ("armaf",                    "Ventana",                          "Noon.com",     77,  "AED", 100),
    ("afnan",                    "Supremacy Silver",                 "Amazon.ae",    90,  "AED", 100),
    ("lattafa-perfumes",         "Ana Abiyedh Rouge",                "Noon.com",     36,  "AED",  60),
    ("lattafa-perfumes",         "fakhar-lattafa",                   "Noon.com",     63,  "AED", 100),
    ("armaf",                    "shades-blue",                     "Noon.com",     70,  "AED", 100),
    ("armaf",                    "odyssey-homme-white-edition",     "Noon.com",     90,  "AED", 100),
    ("lattafa-perfumes",         "Raghba",                           "Noon.com",     45,  "AED", 100),

    # --- WOMEN'S ORIGINALS ---
    ("maison-francis-kurkdjian", "Baccarat Rouge 540",               "Noon.com",   1080,  "AED",  70),
    ("yves-saint-laurent",       "Black Opium",                      "Noon.com",    289,  "AED",  90),
    ("lancome",                  "La Vie Est Belle",                  "Noon.com",    257,  "AED",  75),
    ("chanel",                   "Coco Mademoiselle",                "Noon.com",    700,  "AED", 100),
    ("tom-ford",                 "Black Orchid",                     "Amazon.ae",   348,  "AED", 100),
    ("thierry-mugler",           "Alien",                            "Noon.com",    267,  "AED",  90),
    ("viktor-rolf",              "Flowerbomb",                       "Noon.com",    291,  "AED", 100),
    ("carolina-herrera",         "Good Girl",                        "Noon.com",    275,  "AED",  80),
    ("christian-dior",           "miss-dior-eau-de-parfum-2021",    "Noon.com",    705,  "AED", 100),

    # --- WOMEN'S DUPES ---
    ("al-haramain",              "amber-oud-rouge",                 "Noon.com",    250,  "AED",  60),
    ("lattafa-perfumes",         "Ana Abiyedh",                      "Noon.com",     35,  "AED",  60),
    ("lattafa-perfumes",         "bade-e-al-oud-oud-for-glory",     "Noon.com",     69,  "AED", 100),
    ("armaf",                    "club-de-nuit-woman",              "Noon.com",     88,  "AED", 105),
    ("al-haramain",              "l-aventure-femme",                "Noon.com",    120,  "AED", 100),
    ("lattafa-perfumes",         "Mayar",                            "Noon.com",     50,  "AED", 100),
    ("afnan",                    "9pm-pour-femme",                  "Noon.com",    117,  "AED", 100),
    # NOTE: Lattafa "Kashaf" not found in Fragrantica dataset — removed

    # --- UNISEX ---
    ("byredo",                   "Gypsy Water",                      "Noon.com",    722,  "AED", 100),
    ("le-labo",                  "Santal 33",                        "Noon.com",   1138,  "AED", 100),
    ("maison-martin-margiela",   "By the Fireplace",                 "Sharaf DG",   425,  "AED", 100),
    ("lattafa-perfumes",         "Khamrah Qahwa",                    "Noon.com",     85,  "AED", 100),

    # --- STANDALONE POPULAR ---
    ("afnan",                    "9am",                             "Noon.com",    110,  "AED", 100),
    ("armaf",                    "Sillage",                          "Noon.com",    110,  "AED", 105),
    ("rasasi",                   "Hawas",                            "Noon.com",     80,  "AED", 100),
    ("rasasi",                   "la-yuqawam-homme",                "Amazon.ae",   227,  "AED",  75),
    ("swiss-arabian",            "shaghaf-oud",                     "Amazon.ae",   114,  "AED",  75),
    ("al-haramain",              "Detour Noir",                      "Amazon.ae",    70,  "AED", 100),
    ("lattafa-perfumes",         "Velvet Oud",                       "Noon.com",     54,  "AED", 100),
    ("afnan",                    "Supremacy in Oud",                 "Noon.com",    165,  "AED", 100),
    ("maison-alhambra",          "Jean Lowe Immortal",               "Amazon.ae",    65,  "AED", 100),
    ("lattafa-perfumes",         "Opulent Oud",                      "Noon.com",     62,  "AED", 100),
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


# ── CSV loader (same pattern as day11) ───────────────────────────────────────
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
    """Same dedup logic as day11 step1."""
    log("STEP 1  Load raw CSV + deduplicate")
    df, _ = load_csv(RAW_CSV, sep=",")
    before = len(df)
    log(f"  rows before cleaning: {before:,}")

    df = df[df["url"].notna()].copy()
    log(f"  rows after dropping null URLs: {len(df):,}")

    malformed_mask = df["url"].str.contains(r"/-\d+\.html", regex=True, na=False)
    n_malformed = malformed_mask.sum()
    df = df[~malformed_mask].copy()
    log(f"  dropped {n_malformed} malformed URLs (/-NNNN.html pattern)")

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


# ── Step 1b: Load dependency CSVs ────────────────────────────────────────────
def step1b_load_dependencies() -> tuple[
    dict[str, str],   # url_to_frag_id (lowercase url → fragrance UUID)
    dict[str, str],   # slug_to_brand_id
    dict[str, str],   # brand_id_to_slug
    dict[str, str],   # accord_id_to_name
    pd.DataFrame,     # fragrances_df
    pd.DataFrame,     # brands_df
    pd.DataFrame,     # fragrance_accords_df
]:
    log("STEP 1b Load dependency CSVs")

    # fragrances.csv — column is 'fragrantica_url', not 'url'
    frag_df, _ = load_csv(FRAGRANCES_CSV, sep=",")
    url_to_frag_id: dict[str, str] = {
        str(row["fragrantica_url"]).strip().lower(): str(row["id"])
        for _, row in frag_df.iterrows()
        if pd.notna(row["fragrantica_url"]) and pd.notna(row["id"])
    }
    log(f"  url_to_frag_id entries: {len(url_to_frag_id):,}")

    # brands.csv
    brands_df, _ = load_csv(BRANDS_CSV, sep=",")
    slug_to_brand_id: dict[str, str] = {}
    brand_id_to_slug: dict[str, str] = {}
    for _, row in brands_df.iterrows():
        slug = str(row["slug"]).strip().lower() if pd.notna(row["slug"]) else ""
        bid  = str(row["id"]).strip() if pd.notna(row["id"]) else ""
        if slug and bid:
            slug_to_brand_id[slug] = bid
            brand_id_to_slug[bid]  = slug
    log(f"  slug_to_brand_id entries: {len(slug_to_brand_id):,}")

    # accords.csv
    accords_df, _ = load_csv(ACCORDS_CSV, sep=",")
    accord_id_to_name: dict[str, str] = {
        str(row["id"]): str(row["name"]).strip().lower()
        for _, row in accords_df.iterrows()
        if pd.notna(row["id"]) and pd.notna(row["name"])
    }
    log(f"  accord_id_to_name entries: {len(accord_id_to_name):,}")

    # fragrance_accords.csv
    fa_df, _ = load_csv(FRAGRANCE_ACCORDS_CSV, sep=",")

    return url_to_frag_id, slug_to_brand_id, brand_id_to_slug, accord_id_to_name, frag_df, brands_df, fa_df


# ── Step 2: Extract perfumers ─────────────────────────────────────────────────
def step2_extract_perfumers(raw_df: pd.DataFrame) -> tuple[pd.DataFrame, dict[str, str]]:
    log("STEP 2  Extract perfumers")

    def _parse(val) -> list[str]:
        if pd.isna(val):
            return []
        try:
            result = ast.literal_eval(str(val).strip())
            if isinstance(result, list):
                return [p.strip() for p in result if isinstance(p, str) and p.strip()]
        except (ValueError, SyntaxError):
            pass
        return []

    all_names: set[str] = set()
    for val in raw_df["Perfumers"]:
        all_names.update(_parse(val))

    log(f"  unique perfumer names found: {len(all_names):,}")

    perfumer_name_to_id: dict[str, str] = {
        name: str(uuid.uuid4()) for name in sorted(all_names)
    }

    out = pd.DataFrame([
        {"id": pid, "name": name}
        for name, pid in perfumer_name_to_id.items()
    ]).sort_values("name").reset_index(drop=True)

    out.to_csv(PERFUMERS_CSV, index=False, encoding="utf-8")
    log(f"  perfumers.csv rows: {len(out):,}")
    log(f"  written: {PERFUMERS_CSV.relative_to(ROOT)}")
    return out, perfumer_name_to_id


# ── Step 3: Build fragrance_perfumers junction ────────────────────────────────
def step3_build_fragrance_perfumers(
    raw_df: pd.DataFrame,
    url_to_frag_id: dict[str, str],
    perfumer_name_to_id: dict[str, str],
) -> pd.DataFrame:
    log("STEP 3  Build fragrance_perfumers junction")

    def _parse(val) -> list[str]:
        if pd.isna(val):
            return []
        try:
            result = ast.literal_eval(str(val).strip())
            if isinstance(result, list):
                return [p.strip() for p in result if isinstance(p, str) and p.strip()]
        except (ValueError, SyntaxError):
            pass
        return []

    rows: list[dict] = []
    n_url_miss  = 0
    n_perf_miss = 0

    for _, row in raw_df.iterrows():
        url = str(row["url"]).strip().lower() if pd.notna(row["url"]) else ""
        frag_id = url_to_frag_id.get(url)
        if not frag_id:
            n_url_miss += 1
            continue

        names = _parse(row.get("Perfumers"))
        for name in names:
            perf_id = perfumer_name_to_id.get(name)
            if not perf_id:
                n_perf_miss += 1
                continue
            rows.append({"fragrance_id": frag_id, "perfumer_id": perf_id})

    log(f"  raw rows with URL not in fragrances.csv: {n_url_miss:,}  (expected — deduped in day11)")
    log(f"  perfumer name misses: {n_perf_miss:,}  (expect 0)")

    df = pd.DataFrame(rows, columns=["fragrance_id", "perfumer_id"])
    before_dedup = len(df)
    df = df.drop_duplicates(subset=["fragrance_id", "perfumer_id"]).reset_index(drop=True)
    log(f"  junction rows before dedup: {before_dedup:,}  after: {len(df):,}")

    df.to_csv(FRAGRANCE_PERFUMERS_CSV, index=False, encoding="utf-8")
    log(f"  fragrance_perfumers.csv rows: {len(df):,}")
    log(f"  written: {FRAGRANCE_PERFUMERS_CSV.relative_to(ROOT)}")
    return df


# ── Step 4: Create static lookup CSVs ─────────────────────────────────────────
def step4_create_static_lookups() -> tuple[
    pd.DataFrame, pd.DataFrame, pd.DataFrame,
    dict[str, str], dict[str, str], dict[str, str],
]:
    log("STEP 4  Create static lookup CSVs")

    # ── Seasons ───────────────────────────────────────────────────────────────
    season_names = ["Spring", "Summer", "Fall", "Winter"]
    seasons_rows = [{"id": str(uuid.uuid4()), "name": n} for n in season_names]
    seasons_df   = pd.DataFrame(seasons_rows)
    seasons_df.to_csv(SEASONS_CSV, index=False, encoding="utf-8")
    name_to_season_id = {r["name"]: r["id"] for r in seasons_rows}
    log(f"  seasons.csv rows: {len(seasons_df):,}  → {list(name_to_season_id.keys())}")
    log(f"  written: {SEASONS_CSV.relative_to(ROOT)}")

    # ── Occasions ─────────────────────────────────────────────────────────────
    occasion_names = [
        "Date Night", "Office", "Casual", "Formal",
        "Evening Out", "Sport", "Special Occasion",
    ]
    occasions_rows = [{"id": str(uuid.uuid4()), "name": n} for n in occasion_names]
    occasions_df   = pd.DataFrame(occasions_rows)
    occasions_df.to_csv(OCCASIONS_CSV, index=False, encoding="utf-8")
    name_to_occasion_id = {r["name"]: r["id"] for r in occasions_rows}
    log(f"  occasions.csv rows: {len(occasions_df):,}  → {list(name_to_occasion_id.keys())}")
    log(f"  written: {OCCASIONS_CSV.relative_to(ROOT)}")

    # ── Retailers ─────────────────────────────────────────────────────────────
    retailer_data = [
        ("Noon.com",       "https://www.noon.com",             "UAE"),
        ("Amazon.ae",      "https://www.amazon.ae",            "UAE"),
        ("FragranceNet",   "https://www.fragrancenet.com",     "USA"),
        ("Jomashop",       "https://www.jomashop.com",         "USA"),
        ("Sharaf DG",      "https://uae.sharafdg.com",         "UAE"),
        ("Sephora ME",     "https://www.sephora.ae",           "UAE"),
        ("Faces",          "https://www.faces.com",            "UAE"),
        ("Paris Gallery",  "https://www.parisgallery.com",     "UAE"),
        ("Amazon.com",     "https://www.amazon.com",           "USA"),
        ("Notino",         "https://www.notino.com",           "EU"),
    ]
    retailers_rows = [
        {"id": str(uuid.uuid4()), "name": name, "url": url, "country": country}
        for name, url, country in retailer_data
    ]
    retailers_df = pd.DataFrame(retailers_rows)
    retailers_df.to_csv(RETAILERS_CSV, index=False, encoding="utf-8")
    name_to_retailer_id = {r["name"]: r["id"] for r in retailers_rows}
    log(f"  retailers.csv rows: {len(retailers_df):,}")
    log(f"  written: {RETAILERS_CSV.relative_to(ROOT)}")

    return (
        seasons_df, occasions_df, retailers_df,
        name_to_season_id, name_to_occasion_id, name_to_retailer_id,
    )


# ── Shared helper: assign lookup categories from accords ─────────────────────
def _assign_from_accords(
    label: str,
    fragrances_df: pd.DataFrame,
    fragrance_accords_df: pd.DataFrame,
    accord_id_to_name: dict[str, str],
    category_accords: dict[str, set[str]],
    name_to_category_id: dict[str, str],
    output_col: str,
) -> pd.DataFrame:
    """
    Generic assign-from-accords logic used by both seasons and occasions.

    For each fragrance:
      - Collect accord names with strength >= 2
      - For each category, check if any accord name is in that category's set (exact match)
      - If no category matches at all → assign all categories (versatile default)
    """
    all_frag_ids: list[str] = fragrances_df["id"].dropna().tolist()
    log(f"  base fragrance ID set: {len(all_frag_ids):,}")

    # Cast strength to numeric, filter >= 2
    fa = fragrance_accords_df.copy()
    fa["strength"] = pd.to_numeric(fa["strength"], errors="coerce").fillna(0)
    fa_filtered = fa[fa["strength"] >= 2].copy()
    log(f"  fragrance_accords rows with strength >= 2: {len(fa_filtered):,}")

    # Map accord_id → accord name (lowercase)
    fa_filtered = fa_filtered.copy()
    fa_filtered["accord_name"] = fa_filtered["accord_id"].map(accord_id_to_name)
    fa_filtered = fa_filtered[fa_filtered["accord_name"].notna()]

    # Build dict: fragrance_id → set of accord names
    frag_accord_names: dict[str, set[str]] = {}
    for _, row in fa_filtered.iterrows():
        fid = str(row["fragrance_id"])
        frag_accord_names.setdefault(fid, set()).add(str(row["accord_name"]))

    all_category_ids = list(name_to_category_id.values())
    rows: list[dict] = []
    n_default = 0

    for fid in all_frag_ids:
        accord_names = frag_accord_names.get(fid, set())
        matched: list[str] = []

        for cat_name, cat_accord_set in category_accords.items():
            if accord_names & cat_accord_set:  # non-empty intersection
                matched.append(name_to_category_id[cat_name])

        if not matched:
            # No matching accords — assign all categories (versatile default)
            matched = all_category_ids
            n_default += 1

        for cid in matched:
            rows.append({output_col: cid, "fragrance_id": fid})

    log(f"  fragrances assigned all {label} (no accord match): {n_default:,}")

    df = pd.DataFrame(rows, columns=["fragrance_id", output_col])
    before_dedup = len(df)
    df = df.drop_duplicates(subset=["fragrance_id", output_col]).reset_index(drop=True)
    log(f"  junction rows before dedup: {before_dedup:,}  after: {len(df):,}")

    # Distribution
    dist = df[output_col].value_counts().to_dict()
    # Map IDs back to names for readable logging
    id_to_name = {v: k for k, v in name_to_category_id.items()}
    dist_named = {id_to_name.get(k, k): v for k, v in dist.items()}
    log(f"  {label} distribution: {dist_named}")

    return df


# ── Step 5: Auto-assign seasons ───────────────────────────────────────────────
def step5_assign_seasons(
    fragrances_df: pd.DataFrame,
    fragrance_accords_df: pd.DataFrame,
    accord_id_to_name: dict[str, str],
    name_to_season_id: dict[str, str],
) -> pd.DataFrame:
    log("STEP 5  Auto-assign seasons from accords")

    df = _assign_from_accords(
        label="seasons",
        fragrances_df=fragrances_df,
        fragrance_accords_df=fragrance_accords_df,
        accord_id_to_name=accord_id_to_name,
        category_accords=SEASON_ACCORDS,
        name_to_category_id=name_to_season_id,
        output_col="season_id",
    )

    # Verify coverage
    frag_ids_with_season = set(df["fragrance_id"].unique())
    all_frag_ids = set(fragrances_df["id"].dropna())
    missing = all_frag_ids - frag_ids_with_season
    log(f"  [VERIFY] fragrances without any season: {len(missing):,}  (expect 0)")

    df.to_csv(FRAGRANCE_SEASONS_CSV, index=False, encoding="utf-8")
    log(f"  fragrance_seasons.csv rows: {len(df):,}")
    log(f"  written: {FRAGRANCE_SEASONS_CSV.relative_to(ROOT)}")
    return df


# ── Step 6: Auto-assign occasions ─────────────────────────────────────────────
def step6_assign_occasions(
    fragrances_df: pd.DataFrame,
    fragrance_accords_df: pd.DataFrame,
    accord_id_to_name: dict[str, str],
    name_to_occasion_id: dict[str, str],
) -> pd.DataFrame:
    log("STEP 6  Auto-assign occasions from accords")

    df = _assign_from_accords(
        label="occasions",
        fragrances_df=fragrances_df,
        fragrance_accords_df=fragrance_accords_df,
        accord_id_to_name=accord_id_to_name,
        category_accords=OCCASION_ACCORDS,
        name_to_category_id=name_to_occasion_id,
        output_col="occasion_id",
    )

    # Verify coverage
    frag_ids_with_occasion = set(df["fragrance_id"].unique())
    all_frag_ids = set(fragrances_df["id"].dropna())
    missing = all_frag_ids - frag_ids_with_occasion
    log(f"  [VERIFY] fragrances without any occasion: {len(missing):,}  (expect 0)")

    df.to_csv(FRAGRANCE_OCCASIONS_CSV, index=False, encoding="utf-8")
    log(f"  fragrance_occasions.csv rows: {len(df):,}")
    log(f"  written: {FRAGRANCE_OCCASIONS_CSV.relative_to(ROOT)}")
    return df


# ── Step 7: Seed price listings ───────────────────────────────────────────────
def step7_seed_prices(
    fragrances_df: pd.DataFrame,
    brands_df: pd.DataFrame,
    slug_to_brand_id: dict[str, str],
    name_to_retailer_id: dict[str, str],
) -> pd.DataFrame:
    log("STEP 7  Seed price listings")

    # Pre-build: brand_id → list of (name, id, rating_count) for fast lookup
    # rating_count in fragrances.csv is stored as float string e.g. "6865.0"
    fragrances_df = fragrances_df.copy()
    fragrances_df["_rating_count_num"] = pd.to_numeric(
        fragrances_df["rating_count"], errors="coerce"
    ).fillna(0)

    brand_to_frags: dict[str, list[dict]] = {}
    for _, row in fragrances_df.iterrows():
        bid = str(row["brand_id"]) if pd.notna(row["brand_id"]) else ""
        if not bid:
            continue
        brand_to_frags.setdefault(bid, []).append({
            "id":           str(row["id"]),
            "name":         str(row["name"]) if pd.notna(row["name"]) else "",
            "rating_count": float(row["_rating_count_num"]),
        })

    # Also build a slug → brand_id from the brands_df directly (for fallback)
    all_slugs_direct: dict[str, str] = {}
    for _, row in brands_df.iterrows():
        slug = str(row["slug"]).strip().lower() if pd.notna(row["slug"]) else ""
        bid  = str(row["id"]).strip() if pd.notna(row["id"]) else ""
        if slug and bid:
            all_slugs_direct[slug] = bid

    def _resolve_brand_id(brand_slug: str) -> str | None:
        # 1. Via SLUG_ALIASES
        resolved = SLUG_ALIASES.get(brand_slug, brand_slug)
        bid = slug_to_brand_id.get(resolved)
        if bid:
            return bid
        # 2. Exact match in brands_df
        bid = all_slugs_direct.get(brand_slug)
        if bid:
            return bid
        # 3. Partial contains match on slug
        for slug, bid in all_slugs_direct.items():
            if brand_slug in slug or slug in brand_slug:
                log(f"    [partial slug match] '{brand_slug}' → '{slug}'")
                return bid
        return None

    def find_fragrance_id(brand_slug: str, name_search: str) -> str | None:
        brand_id = _resolve_brand_id(brand_slug)
        if not brand_id:
            log(f"    [FAIL] brand not found: '{brand_slug}'")
            return None

        candidates = brand_to_frags.get(brand_id, [])
        if not candidates:
            log(f"    [FAIL] no fragrances for brand '{brand_slug}' (brand_id={brand_id})")
            return None

        name_lower = name_search.lower()
        # Also try hyphen slug form (many Fragrantica names stored as URL slugs)
        slug_form = name_lower.replace(" ", "-")

        # Collect all substring matches (try both space and hyphen form)
        matches = [
            c for c in candidates
            if name_lower in c["name"].lower() or slug_form in c["name"].lower()
        ]

        if not matches:
            log(f"    [FAIL] '{name_search}' not found in brand '{brand_slug}' "
                f"({len(candidates)} frags, sample: {[c['name'] for c in candidates[:3]]})")
            return None

        # Prefer exact match (case-insensitive, either form) over substring
        exact = [
            c for c in matches
            if c["name"].lower() == name_lower or c["name"].lower() == slug_form
        ]
        if exact:
            if len(exact) == 1:
                return exact[0]["id"]
            # Multiple exact matches (shouldn't happen) — pick highest rating
            exact.sort(key=lambda c: c["rating_count"], reverse=True)
            return exact[0]["id"]

        # Fall back: substring matches sorted by rating_count descending
        if len(matches) > 1:
            matches.sort(key=lambda c: c["rating_count"], reverse=True)
            log(f"    [MULTI] '{name_search}' ({brand_slug}): {len(matches)} substring matches, "
                f"picking '{matches[0]['name']}' (rating_count={matches[0]['rating_count']:.0f})")

        return matches[0]["id"]

    rows: list[dict] = []
    n_fail = 0

    for brand_slug, name_search, retailer_name, price, currency, size_ml in PRICES:
        frag_id = find_fragrance_id(brand_slug, name_search)
        if not frag_id:
            n_fail += 1
            continue

        retailer_id = name_to_retailer_id.get(retailer_name)
        if not retailer_id:
            log(f"    [FAIL] retailer not found: '{retailer_name}'")
            n_fail += 1
            continue

        rows.append({
            "id":           str(uuid.uuid4()),
            "fragrance_id": frag_id,
            "retailer_id":  retailer_id,
            "price":        price,
            "currency":     currency,
            "size_ml":      size_ml,
            "last_updated": "2026-04-05",
        })

    df = pd.DataFrame(rows, columns=[
        "id", "fragrance_id", "retailer_id", "price", "currency", "size_ml", "last_updated"
    ])

    # Deduplicate on (fragrance_id, retailer_id, size_ml) — keep first
    before_dedup = len(df)
    df = df.drop_duplicates(subset=["fragrance_id", "retailer_id", "size_ml"], keep="first").reset_index(drop=True)
    n_dedup_removed = before_dedup - len(df)
    if n_dedup_removed:
        log(f"  dedup (fragrance_id, retailer_id, size_ml): removed {n_dedup_removed:,} duplicates")

    total = len(PRICES)
    match_rate = (total - n_fail) / total * 100 if total else 0
    log(f"  PRICES entries: {total}  matched: {total - n_fail}  failed: {n_fail}  "
        f"match rate: {match_rate:.1f}%")

    df.to_csv(PRICE_LISTINGS_CSV, index=False, encoding="utf-8")
    log(f"  price_listings.csv rows: {len(df):,}")
    log(f"  written: {PRICE_LISTINGS_CSV.relative_to(ROOT)}")
    return df


# ── Step 8: Validation ────────────────────────────────────────────────────────
def step8_validate(
    fragrances_df: pd.DataFrame,
    perf_df: pd.DataFrame,
    frag_perf_df: pd.DataFrame,
    seasons_df: pd.DataFrame,
    occasions_df: pd.DataFrame,
    retailers_df: pd.DataFrame,
    frag_seasons_df: pd.DataFrame,
    frag_occasions_df: pd.DataFrame,
    price_listings_df: pd.DataFrame,
) -> None:
    log("")
    log("STEP 8  Validation")
    log("─" * 60)

    all_frag_ids = set(fragrances_df["id"].dropna())

    # Row counts
    log(f"  perfumers.csv:            {len(perf_df):,} rows")
    log(f"  fragrance_perfumers.csv:  {len(frag_perf_df):,} rows")
    log(f"  seasons.csv:              {len(seasons_df):,} rows  (expect 4)")
    log(f"  occasions.csv:            {len(occasions_df):,} rows  (expect 7)")
    log(f"  retailers.csv:            {len(retailers_df):,} rows  (expect 10)")
    log(f"  fragrance_seasons.csv:    {len(frag_seasons_df):,} rows")
    log(f"  fragrance_occasions.csv:  {len(frag_occasions_df):,} rows")
    log(f"  price_listings.csv:       {len(price_listings_df):,} rows")

    log("")

    # FK orphan checks
    def _check_orphans(df: pd.DataFrame, col: str, valid_ids: set[str], label: str) -> None:
        orphans = df[~df[col].isin(valid_ids)]
        log(f"  {label} orphans ({col} not in fragrances): {len(orphans):,}  (expect 0)")

    all_perfumer_ids = set(perf_df["id"].dropna())
    all_season_ids   = set(seasons_df["id"].dropna())
    all_occasion_ids = set(occasions_df["id"].dropna())
    all_retailer_ids = set(retailers_df["id"].dropna())

    _check_orphans(frag_perf_df,    "fragrance_id", all_frag_ids,   "fragrance_perfumers")
    orphan_perf = frag_perf_df[~frag_perf_df["perfumer_id"].isin(all_perfumer_ids)]
    log(f"  fragrance_perfumers orphans (perfumer_id not in perfumers): {len(orphan_perf):,}  (expect 0)")

    _check_orphans(frag_seasons_df,  "fragrance_id", all_frag_ids,   "fragrance_seasons")
    orphan_seas = frag_seasons_df[~frag_seasons_df["season_id"].isin(all_season_ids)]
    log(f"  fragrance_seasons orphans (season_id not in seasons): {len(orphan_seas):,}  (expect 0)")

    _check_orphans(frag_occasions_df, "fragrance_id", all_frag_ids,  "fragrance_occasions")
    orphan_occ = frag_occasions_df[~frag_occasions_df["occasion_id"].isin(all_occasion_ids)]
    log(f"  fragrance_occasions orphans (occasion_id not in occasions): {len(orphan_occ):,}  (expect 0)")

    _check_orphans(price_listings_df, "fragrance_id", all_frag_ids,  "price_listings")
    orphan_ret = price_listings_df[~price_listings_df["retailer_id"].isin(all_retailer_ids)]
    log(f"  price_listings orphans (retailer_id not in retailers): {len(orphan_ret):,}  (expect 0)")

    log("")

    # Duplicate checks
    def _check_dups(df: pd.DataFrame, cols: list[str], label: str) -> None:
        dups = df.duplicated(subset=cols).sum()
        log(f"  {label} duplicate ({', '.join(cols)}) pairs: {dups:,}  (expect 0)")

    _check_dups(frag_perf_df,     ["fragrance_id", "perfumer_id"], "fragrance_perfumers")
    _check_dups(frag_seasons_df,  ["fragrance_id", "season_id"],   "fragrance_seasons")
    _check_dups(frag_occasions_df,["fragrance_id", "occasion_id"], "fragrance_occasions")
    _check_dups(price_listings_df,["fragrance_id", "retailer_id", "size_ml"], "price_listings")

    log("")

    # Coverage checks — every fragrance must have ≥ 1 season and ≥ 1 occasion
    frags_with_season  = set(frag_seasons_df["fragrance_id"].unique())
    frags_with_occ     = set(frag_occasions_df["fragrance_id"].unique())
    missing_season     = all_frag_ids - frags_with_season
    missing_occ        = all_frag_ids - frags_with_occ
    log(f"  fragrances with no season:   {len(missing_season):,}  (expect 0)")
    log(f"  fragrances with no occasion: {len(missing_occ):,}  (expect 0)")

    log("─" * 60)


# ── Entry point ───────────────────────────────────────────────────────────────
if __name__ == "__main__":
    log("=" * 60)
    log("ScentMatch — Day 12: Static Lookups, Perfumers, Seasons, Occasions, Prices")
    log("=" * 60)
    log("")

    raw_df = step1_load_raw()
    log("")

    (
        url_to_frag_id,
        slug_to_brand_id,
        brand_id_to_slug,
        accord_id_to_name,
        fragrances_df,
        brands_df,
        fragrance_accords_df,
    ) = step1b_load_dependencies()
    log("")

    perf_df, perfumer_name_to_id = step2_extract_perfumers(raw_df)
    log("")

    frag_perf_df = step3_build_fragrance_perfumers(raw_df, url_to_frag_id, perfumer_name_to_id)
    log("")

    (
        seasons_df, occasions_df, retailers_df,
        name_to_season_id, name_to_occasion_id, name_to_retailer_id,
    ) = step4_create_static_lookups()
    log("")

    frag_seasons_df = step5_assign_seasons(
        fragrances_df, fragrance_accords_df, accord_id_to_name, name_to_season_id
    )
    log("")

    frag_occasions_df = step6_assign_occasions(
        fragrances_df, fragrance_accords_df, accord_id_to_name, name_to_occasion_id
    )
    log("")

    price_listings_df = step7_seed_prices(
        fragrances_df, brands_df, slug_to_brand_id, name_to_retailer_id
    )
    log("")

    step8_validate(
        fragrances_df,
        perf_df,
        frag_perf_df,
        seasons_df,
        occasions_df,
        retailers_df,
        frag_seasons_df,
        frag_occasions_df,
        price_listings_df,
    )
    log("")

    log("STEP 9  Save log")
    save_log()
