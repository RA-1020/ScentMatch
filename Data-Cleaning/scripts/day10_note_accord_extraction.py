"""
ScentMatch — Day 10: Note & Accord Extraction
==============================================
Extracts notes (with layer) and accords from:
  - DataSet/fra_perfumes.csv  (raw, 70k rows — Description + Main Accords)
  - DataSet/fra_cleaned.csv   (structured, 24k rows — Top/Middle/Base columns)

Priority rule: cleaned-file note data is preferred over raw Description parse
for the 24,063 overlapping URLs.

UUID consistency invariant: within a single run, all note_ids in
fragrance_notes.csv are taken from the SAME in-memory note_uuid_map.
Same for accord_ids and accord_uuid_map.

Outputs:
  - Data-Cleaning/output/notes.csv
  - Data-Cleaning/output/fragrance_notes.csv
  - Data-Cleaning/output/accords.csv
  - Data-Cleaning/output/fragrance_accords.csv
  - Data-Cleaning/output/all_unique_notes_raw.txt   (review file — extend ALIASES then re-run)
  - Data-Cleaning/logs/day10_note_accord_extraction.md

Run:
  .venv/bin/python Data-Cleaning/scripts/day10_note_accord_extraction.py
"""

import ast
import re
import uuid
import warnings as _warnings
from pathlib import Path

import pandas as pd

# ── Paths ─────────────────────────────────────────────────────────────────────
ROOT        = Path(__file__).resolve().parents[2]
DATASET_DIR = ROOT / "DataSet"
OUTPUT_DIR  = ROOT / "Data-Cleaning" / "output"
LOGS_DIR    = ROOT / "Data-Cleaning" / "logs"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
LOGS_DIR.mkdir(parents=True, exist_ok=True)

RAW_CSV              = DATASET_DIR / "fra_perfumes.csv"
CLEANED_CSV          = DATASET_DIR / "fra_cleaned.csv"
NOTES_CSV            = OUTPUT_DIR / "notes.csv"
FRAGRANCE_NOTES_CSV  = OUTPUT_DIR / "fragrance_notes.csv"
ACCORDS_CSV          = OUTPUT_DIR / "accords.csv"
FRAGRANCE_ACCORDS_CSV = OUTPUT_DIR / "fragrance_accords.csv"
ALL_NOTES_TXT        = OUTPUT_DIR / "all_unique_notes_raw.txt"
LOG_MD               = LOGS_DIR  / "day10_note_accord_extraction.md"

# ── Note alias map ─────────────────────────────────────────────────────────────
# Keys: lowercase raw note name (after strip)
# Values: canonical lowercase name
# Extend this dict after reviewing all_unique_notes_raw.txt, then re-run.
ALIASES: dict[str, str] = {
    # Bergamot family
    "italian bergamot":         "bergamot",
    "calabrian bergamot":       "bergamot",
    "bergamot oil":             "bergamot",
    "amalfi bergamot":          "bergamot",

    # Rose family
    "bulgarian rose":           "rose",
    "turkish rose":             "rose",
    "damask rose":              "rose",
    "rose absolute":            "rose",
    "centifolia rose":          "rose",
    "rose otto":                "rose",
    "rose de mai":              "rose",
    "isparta rose":             "rose",

    # Jasmine (sambac kept distinct — different species)
    "egyptian jasmine":         "jasmine",
    "jasmine absolute":         "jasmine",
    "jasmine grandiflorum":     "jasmine",

    # Cedar family
    "cedarwood":                "cedar",
    "texas cedarwood":          "cedar",
    "virginian cedarwood":      "cedar",
    "atlas cedar":              "cedar",
    "himalayan cedar":          "cedar",
    "atlas cedarwood":          "cedar",
    "virginian cedar":          "cedar",

    # Sandalwood
    "australian sandalwood":    "sandalwood",
    "mysore sandalwood":        "sandalwood",
    "new caledonian sandalwood": "sandalwood",

    # Vetiver
    "haitian vetiver":          "vetiver",
    "bourbon vetiver":          "vetiver",
    "javanese vetiver":         "vetiver",

    # Iris / Orris
    "orris root":               "iris",
    "iris root":                "iris",
    "iris butter":              "iris",
    "orris butter":             "iris",
    "orris":                    "iris",

    # Musk
    "white musk":               "musk",
    "clean musk":               "musk",
    "synthetic musk":           "musk",

    # Vanilla
    "vanilla absolute":         "vanilla",
    "tahitian vanilla":         "vanilla",
    "bourbon vanilla":          "vanilla",
    "vanilla bean":             "vanilla",

    # Lemon
    "sicilian lemon":           "lemon",
    "lemon oil":                "lemon",
    "amalfi lemon":             "lemon",
    "lemon zest":               "lemon",

    # Mandarin
    "mandarin orange":          "mandarin",
    "red mandarin":             "mandarin",
    "green mandarin":           "mandarin",

    # Orange
    "bitter orange":            "orange",
    "sweet orange":             "orange",

    # Grapefruit
    "pink grapefruit":          "grapefruit",
    "ruby grapefruit":          "grapefruit",

    # Patchouli
    "dark patchouli":           "patchouli",
    "indonesian patchouli":     "patchouli",
    "heart of patchouli":       "patchouli",

    # Cinnamon
    "cinnamon bark":            "cinnamon",
    "cinnamon leaf":            "cinnamon",

    # Lily of the valley
    "lily-of-the-valley":       "lily of the valley",
    "muguet":                   "lily of the valley",

    # Ylang ylang
    "ylang-ylang":              "ylang ylang",
    "ylang":                    "ylang ylang",

    # Frankincense / Olibanum
    "olibanum":                 "frankincense",

    # Tonka
    "tonka":                    "tonka bean",

    # Ambergris
    "grey amber":               "ambergris",
    "gray amber":               "ambergris",
    "ambergris accord":         "ambergris",
    "ambrette":                 "ambrette seed",

    # Benzoin
    "benzoin resinoid":         "benzoin",

    # Oakmoss
    "oakmoss absolute":         "oakmoss",

    # Orange blossom
    "orange blossom absolute":  "orange blossom",

    # Labdanum
    "labdanum absolute":        "labdanum",
    "labdanum resinoid":        "labdanum",

    # Amyris
    "amyris wood":              "amyris",

    # Woods (generic)
    "blonde woods":             "woods",
    "white woods":              "woods",
    "warm woods":               "woods",
    "precious woods":           "woods",

    # Pepper — DO NOT collapse: pink ≠ black ≠ white ≠ pepper
    # "pink pepper", "black pepper", "white pepper" stay as-is

    # Miscellaneous well-known synonyms
    "musks":                    "musk",
    "citruses":                 "citrus",
    "aldehyde":                 "aldehydes",
    "woods":                    "woods",
    "spices":                   "spice",
    "resins":                   "resin",
    "flowers":                  "floral notes",
}

# ── Accord color map ──────────────────────────────────────────────────────────
# Lookup key: accord_name.lower().strip()
ACCORD_COLORS: dict[str, str] = {
    "woody":        "#8B4513",
    "citrus":       "#FFD700",
    "floral":       "#FF69B4",
    "fresh":        "#20B2AA",
    "oud":          "#8B6914",
    "aquatic":      "#4169E1",
    "sweet":        "#FF00FF",
    "spicy":        "#DC143C",
    "musky":        "#808080",
    "powdery":      "#E6E6FA",
    "warm spicy":   "#B22222",
    "aromatic":     "#228B22",
    "green":        "#32CD32",
    "fruity":       "#FF6347",
    "leather":      "#654321",
    "amber":        "#FFBF00",
    "smoky":        "#696969",
    "earthy":       "#8B7355",
    "balsamic":     "#CD853F",
    "vanilla":      "#F3E5AB",
    "rose":         "#FF007F",
    "animal":       "#A0522D",
}

# ── Regex for Description note parsing ────────────────────────────────────────
# Three alternation arms capture (top, middle, base) note strings.
# Each group index: top=1, middle=2, base=3.
LAYER_REGEX = re.compile(
    r'(?:top|head)\s+notes?\s+(?:are|is)\s+(.*?)'
    r'(?=\s*[;.]|\s*(?:middle|heart|mid|base|bottom|dry\s+down)\s+notes?|$)'
    r'|'
    r'(?:middle|heart|mid)\s+notes?\s+(?:are|is)\s+(.*?)'
    r'(?=\s*[;.]|\s*(?:base|bottom|dry\s+down)\s+notes?|$)'
    r'|'
    r'(?:base|bottom|dry\s+down)\s+notes?\s+(?:are|is)\s+(.*?)'
    r'(?=\s*[;.]|$)',
    re.IGNORECASE,
)

# ── Output collector ──────────────────────────────────────────────────────────
_lines: list[str] = []


def log(line: str = "") -> None:
    print(line)
    _lines.append(line)


def save_log() -> None:
    with open(LOG_MD, "w", encoding="utf-8") as f:
        f.write("\n".join(_lines) + "\n")
    print(f"\n[saved] {LOG_MD.relative_to(ROOT)}")


# ── CSV loader (copied from day09) ────────────────────────────────────────────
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


# ── Step 1: Load and deduplicate raw CSV ─────────────────────────────────────
def load_and_deduplicate_raw(path: Path) -> pd.DataFrame:
    """Load fra_perfumes.csv, drop malformed URLs, dedup keeping highest Rating Count."""
    log("STEP 1  Load raw CSV + deduplicate")
    df, _ = load_csv(path, sep=",")
    before = len(df)
    log(f"  rows before cleaning: {before:,}")

    # Drop rows with missing URL
    df = df[df["url"].notna()].copy()
    log(f"  rows after dropping null URLs: {len(df):,}")

    # Drop 3 malformed URLs: path segment matching /-NNNN.html
    malformed_mask = df["url"].str.contains(r"/\-\d+\.html", regex=True, na=False)
    n_malformed = malformed_mask.sum()
    df = df[~malformed_mask].copy()
    log(f"  dropped {n_malformed} malformed URLs (/-NNNN.html pattern)")
    log(f"  rows after malformed drop: {len(df):,}")

    # Strip commas from Rating Count and convert to int for comparison
    # Some values may be "N/A" or other non-numeric strings — coerce to 0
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

    # Deduplicate: keep row with highest Rating Count per URL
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
def load_cleaned(path: Path) -> pd.DataFrame:
    log("STEP 2  Load cleaned CSV")
    df, _ = load_csv(path, sep=";")
    return df


# ── Note parsing helpers ──────────────────────────────────────────────────────
def split_note_list(notes_str: str) -> list[str]:
    """Split a raw note string like 'Lemon, Mint and Cedar' into individual names.

    Handles two joining patterns used in Fragrantica descriptions:
      - Comma-separated: "A, B, C and D" → strip leading 'and' from last chunk
      - And-only (no comma): "A and B" → split on ' and '
    """
    notes_str = notes_str.strip().rstrip(".")
    result: list[str] = []
    for part in re.split(r",\s*", notes_str):
        # Strip leading "and " (Oxford-comma lists: "A, B, and C")
        part = re.sub(r"^\s*and\s+", "", part, flags=re.IGNORECASE).strip()
        if not part:
            continue
        # Further split on " and " to handle terminal pairs with no comma:
        # "Absinthe and Amyris" → ["Absinthe", "Amyris"]
        # Safe: legitimate multi-word notes (Cypriol Oil or Nagarmotha) use "or" not "and"
        sub_parts = re.split(r"\s+and\s+", part, flags=re.IGNORECASE)
        result.extend(s.strip() for s in sub_parts if s.strip())
    return result


def parse_description_notes(desc: str) -> list[tuple[str, str]]:
    """
    Parse note pyramid from a Fragrantica Description string.
    Returns list of (note_name, layer) where layer ∈ {top, middle, base}.
    """
    if not isinstance(desc, str) or not desc.strip():
        return []

    layer_map = {0: "top", 1: "middle", 2: "base"}
    results: list[tuple[str, str]] = []

    for match in LAYER_REGEX.finditer(desc):
        for group_idx, layer_name in layer_map.items():
            raw = match.group(group_idx + 1)  # groups are 1-indexed
            if raw:
                for note in split_note_list(raw):
                    if note:
                        results.append((note, layer_name))
                break  # only one group fires per match

    return results


def parse_cleaned_row(row: pd.Series) -> list[tuple[str, str]]:
    """Extract (note_name, layer) tuples from a cleaned CSV row's Top/Middle/Base columns."""
    results: list[tuple[str, str]] = []
    for col, layer in [("Top", "top"), ("Middle", "middle"), ("Base", "base")]:
        val = row.get(col)
        if not isinstance(val, str) or not val.strip():
            continue
        for note in re.split(r",\s*", val.strip()):
            note = note.strip()
            if note:
                results.append((note, layer))
    return results


# ── Step 3: Collect per-fragrance notes ──────────────────────────────────────
def collect_fragrance_notes(
    raw_df: pd.DataFrame,
    cleaned_df: pd.DataFrame,
) -> dict[str, list[tuple[str, str, str]]]:
    """
    Build {url: [(note_name, layer, source), ...]} for every fragrance.
    source ∈ {"cleaned", "raw"}

    Priority: cleaned > raw for overlapping URLs.
    If a URL is in cleaned but has zero notes extracted, fall back to raw Description.
    """
    log("STEP 3  Collect per-fragrance notes (both sources)")

    cleaned_url_set = set(cleaned_df["url"].dropna())
    raw_url_to_desc: dict[str, str] = {}
    for _, row in raw_df.iterrows():
        url = row.get("url")
        if isinstance(url, str):
            raw_url_to_desc[url] = row.get("Description", "")

    fragrance_notes: dict[str, list[tuple[str, str, str]]] = {}
    n_from_cleaned = 0
    n_fallback = 0
    n_raw_only = 0

    # Process cleaned URLs first
    for _, row in cleaned_df.iterrows():
        url = row.get("url")
        if not isinstance(url, str):
            continue
        notes = parse_cleaned_row(row)
        if notes:
            fragrance_notes[url] = [(n, l, "cleaned") for n, l in notes]
            n_from_cleaned += 1
        else:
            # Fall back to raw description for this URL
            desc = raw_url_to_desc.get(url, "")
            notes = parse_description_notes(desc)
            fragrance_notes[url] = [(n, l, "raw") for n, l in notes]
            n_fallback += 1

    # Process raw-only URLs (not in cleaned)
    for _, row in raw_df.iterrows():
        url = row.get("url")
        if not isinstance(url, str) or url in fragrance_notes:
            continue
        desc = row.get("Description", "")
        notes = parse_description_notes(desc)
        fragrance_notes[url] = [(n, l, "raw") for n, l in notes]
        n_raw_only += 1

    log(f"  fragrances from cleaned file: {n_from_cleaned:,}")
    log(f"  fragrances fell back to raw (cleaned had 0 notes): {n_fallback:,}")
    log(f"  fragrances from raw only (not in cleaned): {n_raw_only:,}")
    log(f"  total fragrances with note data: {len(fragrance_notes):,}")
    return fragrance_notes


# ── Note normalization ────────────────────────────────────────────────────────
def normalize_note_name(name: str) -> str:
    """Lowercase + strip → alias lookup → return canonical name."""
    key = name.lower().strip()
    return ALIASES.get(key, key)


# ── Step 4-7: Build notes table ──────────────────────────────────────────────
def build_and_write_notes(
    fragrance_notes: dict[str, list[tuple[str, str, str]]],
) -> dict[str, str]:
    """
    Steps 4-7:
      4. Collect all unique raw note strings
      5. Write all_unique_notes_raw.txt
      6. Apply alias mapping
      7. Build note_uuid_map, write notes.csv

    Returns note_uuid_map: {canonical_name: uuid_str}
    """
    log("STEP 4  Collect all unique raw note strings")
    all_notes_raw: set[str] = set()
    for notes in fragrance_notes.values():
        for note_name, _layer, _src in notes:
            all_notes_raw.add(note_name.strip())

    log(f"  unique raw note strings: {len(all_notes_raw):,}")

    log("STEP 5  Write all_unique_notes_raw.txt")
    sorted_notes = sorted(all_notes_raw, key=str.lower)
    with open(ALL_NOTES_TXT, "w", encoding="utf-8") as f:
        f.write("\n".join(sorted_notes) + "\n")
    log(f"  written: {ALL_NOTES_TXT.relative_to(ROOT)}")

    log("STEP 6  Apply alias mapping → canonical note names")
    canonical_set: set[str] = set()
    for raw in all_notes_raw:
        canonical_set.add(normalize_note_name(raw))
    log(f"  unique canonical notes after alias collapse: {len(canonical_set):,}")
    n_collapsed = len(all_notes_raw) - len(canonical_set)
    log(f"  aliases collapsed {n_collapsed:,} raw names")

    log("STEP 7  Generate note_uuid_map + write notes.csv")
    note_uuid_map: dict[str, str] = {
        canonical: str(uuid.uuid4()) for canonical in sorted(canonical_set)
    }

    rows = [
        {
            "id": note_uuid_map[canonical],
            "name": canonical.title(),
            "canonical_name": canonical,
        }
        for canonical in sorted(canonical_set)
    ]
    pd.DataFrame(rows).to_csv(NOTES_CSV, index=False, encoding="utf-8")
    log(f"  notes.csv rows: {len(rows):,}")
    log(f"  written: {NOTES_CSV.relative_to(ROOT)}")
    return note_uuid_map


# ── Step 8: Write fragrance_notes.csv ────────────────────────────────────────
def write_fragrance_notes(
    fragrance_notes: dict[str, list[tuple[str, str, str]]],
    note_uuid_map: dict[str, str],
) -> None:
    """
    Build fragrance_notes.csv with dedup rule:
      - (url, note_id) must be unique
      - Prefer non-NULL layer over NULL
      - If both non-NULL, prefer "cleaned" source over "raw"
      - If same source, keep first encountered
    """
    log("STEP 8  Write fragrance_notes.csv")

    # source priority: lower number = higher priority
    SOURCE_PRIORITY = {"cleaned": 0, "raw": 1}
    LAYER_PRIORITY = {None: 1, "top": 0, "middle": 0, "base": 0}

    # {(url, note_id): {id, url, note_id, layer, _layer_pri, _src_pri}}
    seen: dict[tuple[str, str], dict] = {}
    n_skipped_unknown = 0

    for url, notes in fragrance_notes.items():
        for note_name, layer, source in notes:
            canonical = normalize_note_name(note_name.strip())
            note_id = note_uuid_map.get(canonical)
            if note_id is None:
                n_skipped_unknown += 1
                continue

            key = (url, note_id)
            layer_val = layer if layer in ("top", "middle", "base") else None
            layer_pri = LAYER_PRIORITY[layer_val]
            src_pri = SOURCE_PRIORITY.get(source, 99)

            if key not in seen:
                seen[key] = {
                    "id": str(uuid.uuid4()),
                    "url": url,
                    "note_id": note_id,
                    "layer": layer_val,
                    "_layer_pri": layer_pri,
                    "_src_pri": src_pri,
                }
            else:
                existing = seen[key]
                # Replace if current is better: non-NULL layer wins, then cleaned source
                if (layer_pri, src_pri) < (existing["_layer_pri"], existing["_src_pri"]):
                    seen[key] = {
                        "id": existing["id"],  # keep original row UUID
                        "url": url,
                        "note_id": note_id,
                        "layer": layer_val,
                        "_layer_pri": layer_pri,
                        "_src_pri": src_pri,
                    }

    if n_skipped_unknown:
        log(f"  [WARN] {n_skipped_unknown:,} (note_name, url) pairs skipped — note_id not found in map")

    rows = [
        {"id": v["id"], "url": v["url"], "note_id": v["note_id"], "layer": v["layer"]}
        for v in seen.values()
    ]
    pd.DataFrame(rows).to_csv(FRAGRANCE_NOTES_CSV, index=False, encoding="utf-8")
    log(f"  fragrance_notes.csv rows: {len(rows):,}")
    log(f"  written: {FRAGRANCE_NOTES_CSV.relative_to(ROOT)}")


# ── Part B: Accords ───────────────────────────────────────────────────────────

def parse_accords(accords_str: object) -> list[str]:
    """Safely parse Main Accords list string. Returns [] on NaN or malformed."""
    if pd.isna(accords_str) or not isinstance(accords_str, str):
        return []
    s = accords_str.strip()
    if not s or s in ("[]", "['']"):
        return []
    try:
        result = ast.literal_eval(s)
        if isinstance(result, list):
            return [str(x).strip() for x in result if str(x).strip()]
        return []
    except (ValueError, SyntaxError):
        return []


# ── Step 9: Collect accords per fragrance ────────────────────────────────────
def collect_fragrance_accords(raw_df: pd.DataFrame) -> dict[str, list[str]]:
    """Returns {url: [accord_name_in_order, ...]}."""
    log("STEP 9  Parse accords from raw CSV")
    fragrance_accords: dict[str, list[str]] = {}
    n_malformed = 0
    n_empty = 0

    for _, row in raw_df.iterrows():
        url = row.get("url")
        if not isinstance(url, str):
            continue
        accords_str = row.get("Main Accords", "")
        accords = parse_accords(accords_str)
        if accords_str and not pd.isna(accords_str) and isinstance(accords_str, str):
            s = accords_str.strip()
            if s and s not in ("[]", "['']"):
                # Validate we could parse it
                try:
                    ast.literal_eval(s)
                except (ValueError, SyntaxError):
                    n_malformed += 1
        if not accords:
            n_empty += 1
        fragrance_accords[url] = accords

    log(f"  fragrances with accord data: {sum(1 for v in fragrance_accords.values() if v):,}")
    log(f"  fragrances with empty/null accords: {n_empty:,}")
    if n_malformed:
        log(f"  [WARN] malformed accord strings (skipped): {n_malformed:,}")
    return fragrance_accords


# ── Steps 10-11: Build accords table ─────────────────────────────────────────
def build_and_write_accords(
    fragrance_accords: dict[str, list[str]],
) -> dict[str, str]:
    """
    Steps 10-11:
      10. Collect unique accord names
      11. Build accord_uuid_map, write accords.csv

    Returns accord_uuid_map: {accord_name: uuid_str}
    """
    log("STEP 10 Collect unique accord names")
    all_accord_names: set[str] = set()
    for accords in fragrance_accords.values():
        for name in accords:
            if name:
                all_accord_names.add(name)
    log(f"  unique accord names: {len(all_accord_names):,}")

    log("STEP 11 Generate accord_uuid_map + write accords.csv")
    accord_uuid_map: dict[str, str] = {
        name: str(uuid.uuid4()) for name in sorted(all_accord_names)
    }

    rows = [
        {
            "id": accord_uuid_map[name],
            "name": name,
            "color_hex": ACCORD_COLORS.get(name.lower().strip(), "#808080"),
        }
        for name in sorted(all_accord_names)
    ]
    pd.DataFrame(rows).to_csv(ACCORDS_CSV, index=False, encoding="utf-8")
    log(f"  accords.csv rows: {len(rows):,}")
    log(f"  written: {ACCORDS_CSV.relative_to(ROOT)}")
    return accord_uuid_map


# ── Step 12: Write fragrance_accords.csv ─────────────────────────────────────
def write_fragrance_accords(
    fragrance_accords: dict[str, list[str]],
    accord_uuid_map: dict[str, str],
) -> None:
    """
    Strength: position 0 → 5, 1 → 4, 2 → 3, 3 → 2, 4+ → 1.
    Dedup (url, accord_id): keep highest strength.
    """
    log("STEP 12 Write fragrance_accords.csv")

    # {(url, accord_id): {id, url, accord_id, strength}}
    seen: dict[tuple[str, str], dict] = {}
    n_skipped = 0

    for url, accords in fragrance_accords.items():
        for pos, accord_name in enumerate(accords):
            accord_id = accord_uuid_map.get(accord_name)
            if accord_id is None:
                n_skipped += 1
                continue
            strength = max(1, 5 - pos)
            key = (url, accord_id)
            if key not in seen or strength > seen[key]["strength"]:
                seen[key] = {
                    "id": seen.get(key, {}).get("id", str(uuid.uuid4())),
                    "url": url,
                    "accord_id": accord_id,
                    "strength": strength,
                }

    if n_skipped:
        log(f"  [WARN] {n_skipped:,} accord entries skipped — accord_id not in map")

    rows = [
        {"id": v["id"], "url": v["url"], "accord_id": v["accord_id"], "strength": v["strength"]}
        for v in seen.values()
    ]
    pd.DataFrame(rows).to_csv(FRAGRANCE_ACCORDS_CSV, index=False, encoding="utf-8")
    log(f"  fragrance_accords.csv rows: {len(rows):,}")
    log(f"  written: {FRAGRANCE_ACCORDS_CSV.relative_to(ROOT)}")


# ── Coverage stats ────────────────────────────────────────────────────────────
def log_coverage_stats(
    raw_df: pd.DataFrame,
    fragrance_notes: dict[str, list[tuple[str, str, str]]],
    fragrance_accords: dict[str, list[str]],
) -> None:
    total_raw = len(raw_df)
    total_urls = len(fragrance_notes)
    with_notes = sum(1 for v in fragrance_notes.values() if v)
    with_accords = sum(1 for v in fragrance_accords.values() if v)
    log("")
    log("── Coverage Summary ────────────────────────────────────")
    log(f"  Total fragrances in raw (after dedup):   {total_raw:,}")
    log(f"  Total unique URLs across both sources:   {total_urls:,}")
    log(f"  Fragrances with ≥1 note:  {with_notes:,}  ({with_notes/total_urls*100:.1f}% of all URLs)")
    log(f"  Fragrances with ≥1 accord: {with_accords:,}  ({with_accords/total_raw*100:.1f}% of raw)")
    log("────────────────────────────────────────────────────────")


# ── Entry point ───────────────────────────────────────────────────────────────
if __name__ == "__main__":
    log("=" * 60)
    log("ScentMatch — Day 10: Note & Accord Extraction")
    log("=" * 60)
    log("")

    # Part A — Notes
    raw_df = load_and_deduplicate_raw(RAW_CSV)
    log("")
    cleaned_df = load_cleaned(CLEANED_CSV)
    log("")
    fragrance_notes = collect_fragrance_notes(raw_df, cleaned_df)
    log("")
    note_uuid_map = build_and_write_notes(fragrance_notes)
    log("")
    write_fragrance_notes(fragrance_notes, note_uuid_map)
    log("")

    # Part B — Accords
    fragrance_accords = collect_fragrance_accords(raw_df)
    log("")
    accord_uuid_map = build_and_write_accords(fragrance_accords)
    log("")
    write_fragrance_accords(fragrance_accords, accord_uuid_map)
    log("")

    # Summary
    log_coverage_stats(raw_df, fragrance_notes, fragrance_accords)
    log("")
    log("STEP 13 Save log")

    save_log()
