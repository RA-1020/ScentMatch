"""
ScentMatch — Day 8: Dataset Deep Dive
======================================
Profiles both source CSVs before any cleaning begins.

Outputs:
  - Terminal summary (live)
  - Data-Cleaning/logs/day08_data_profile.md  (markdown)
  - Data-Cleaning/logs/parse_errors.md        (only if bad lines found)

Run:
  .venv/bin/python Data-Cleaning/scripts/day8_dataset_deep_dive.py
"""

import ast
import re
from pathlib import Path

import pandas as pd

# ── Paths ─────────────────────────────────────────────────────────────────────
ROOT         = Path(__file__).resolve().parents[2]
DATASET_DIR  = ROOT / "DataSet"
LOGS_DIR     = ROOT / "Data-Cleaning" / "logs"
LOGS_DIR.mkdir(parents=True, exist_ok=True)

RAW_CSV      = DATASET_DIR / "fra_perfumes.csv"
CLEANED_CSV  = DATASET_DIR / "fra_cleaned.csv"
PROFILE_MD   = LOGS_DIR / "day08_data_profile.md"
PARSE_ERR_MD = LOGS_DIR / "parse_errors.md"

# ── Output collector ──────────────────────────────────────────────────────────
_lines: list[str] = []

def log(line: str = "") -> None:
    print(line)
    _lines.append(line)

def save_profile() -> None:
    with open(PROFILE_MD, "w", encoding="utf-8") as f:
        f.write("\n".join(_lines) + "\n")
    print(f"\n[saved] {PROFILE_MD.relative_to(ROOT)}")

# ── CSV loader ────────────────────────────────────────────────────────────────
def load_csv(path: Path, sep: str = ",") -> tuple[pd.DataFrame, str]:
    """
    Load CSV with try/except.
    - On UnicodeDecodeError: retry with latin-1 and log the encoding finding.
    - On other parse errors: retry with on_bad_lines='warn', log bad lines.
    Returns (df, encoding_used).
    """
    import warnings as _warnings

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

    # ── Attempt 1: UTF-8 ──────────────────────────────────────────────────────
    try:
        df = _read("utf-8")
        log(f"  Loaded {len(df):,} rows × {len(df.columns)} cols  [utf-8]  ← {path.name}")
        return df, "utf-8"
    except UnicodeDecodeError as exc:
        log(f"  [WARN] UTF-8 decode failed ({exc})")
        log(f"  Retrying with latin-1 ...")

    # ── Attempt 2: Latin-1 (covers ISO-8859-1, cp1252 subsets) ───────────────
    try:
        df = _read("latin-1")
        log(f"  [NOTE] File is NOT utf-8 — loaded as latin-1  ← {path.name}")
        log(f"  Loaded {len(df):,} rows × {len(df.columns)} cols  [latin-1]")
        with open(PARSE_ERR_MD, "a", encoding="utf-8") as f:
            f.write(f"## {path.name} — encoding\n\n")
            f.write(f"- File is latin-1 (not utf-8). "
                    f"Will need re-encoding to utf-8 before import.\n\n")
        return df, "latin-1"
    except Exception as exc2:
        log(f"  [WARN] latin-1 also failed: {exc2}")
        log(f"  Retrying utf-8 with on_bad_lines='warn' ...")

    # ── Attempt 3: UTF-8 + skip bad lines ─────────────────────────────────────
    captured: list[str] = []
    with _warnings.catch_warnings(record=True) as w_list:
        _warnings.simplefilter("always")
        df = _read("utf-8", on_bad_lines="warn")
        captured = [str(w.message) for w in w_list]
    if captured:
        with open(PARSE_ERR_MD, "a", encoding="utf-8") as f:
            f.write(f"## {path.name} — bad lines\n\n")
            for msg in captured:
                f.write(f"- {msg}\n")
            f.write("\n")
        log(f"  [WARN] {len(captured)} bad-line warnings → {PARSE_ERR_MD.name}")
    log(f"  Loaded {len(df):,} rows × {len(df.columns)} cols (errors skipped)  ← {path.name}")
    return df, "utf-8 (bad lines skipped)"

# ── Formatting helpers ────────────────────────────────────────────────────────
def section(num: int, title: str) -> None:
    log("")
    log(f"## {num}. {title}")
    log("-" * 72)

def null_table(df: pd.DataFrame, label: str) -> None:
    n = len(df)
    log(f"\n### {label} — column null counts ({n:,} rows)")
    log(f"  {'Column':<32} {'Nulls':>8}  {'%':>7}")
    log(f"  {'-'*32}  {'-'*8}  {'-'*7}")
    for col in df.columns:
        nulls = int(df[col].isna().sum())
        pct   = nulls / n * 100
        log(f"  {col:<32} {nulls:>8,}  {pct:>6.1f}%")

def list_parse_audit(series: pd.Series, col_name: str, total_n: int) -> None:
    """Audit a column that should hold Python list strings."""
    nan_count  = int(series.isna().sum())
    non_null   = series.dropna()
    empty_list = int((non_null.str.strip() == "[]").sum())

    valid = 0
    malformed_examples: list[str] = []

    for val in non_null:
        stripped = val.strip()
        if stripped == "[]":
            continue
        try:
            parsed = ast.literal_eval(stripped)
            if isinstance(parsed, list):
                valid += 1
            else:
                if len(malformed_examples) < 5:
                    malformed_examples.append(repr(stripped[:120]))
        except (ValueError, SyntaxError):
            if len(malformed_examples) < 5:
                malformed_examples.append(repr(stripped[:120]))

    malformed_total = len(non_null) - empty_list - valid

    log(f"\n### {col_name} — list parsing audit")
    log(f"  NaN (missing)        : {nan_count:>8,}  ({nan_count/total_n*100:>5.1f}%)")
    log(f"  Empty list '[]'      : {empty_list:>8,}  ({empty_list/total_n*100:>5.1f}%)")
    log(f"  Valid Python list    : {valid:>8,}  ({valid/total_n*100:>5.1f}%)")
    log(f"  Malformed / non-list : {malformed_total:>8,}  ({malformed_total/total_n*100:>5.1f}%)")
    if malformed_examples:
        log(f"  Malformed examples (up to 5):")
        for ex in malformed_examples:
            log(f"    {ex}")

# ── Main ──────────────────────────────────────────────────────────────────────
def main() -> None:
    log("# ScentMatch — Day 8: Dataset Deep Dive")
    log(f"Generated: {pd.Timestamp.now().strftime('%Y-%m-%d %H:%M:%S')}")

    # ─── Section 0: Load both CSVs ────────────────────────────────────────────
    section(0, "Loading Datasets")
    raw, raw_enc = load_csv(RAW_CSV,     sep=",")
    cln, cln_enc = load_csv(CLEANED_CSV, sep=";")
    log(f"  Encodings: fra_perfumes={raw_enc!r}, fra_cleaned={cln_enc!r}")

    # ─── Section 1: Basic Profile — Both Files ────────────────────────────────
    section(1, "Basic Profile")

    for df, label in [(raw, "fra_perfumes.csv (raw)"), (cln, "fra_cleaned.csv")]:
        log(f"\n### {label}")
        log(f"  Shape   : {df.shape[0]:,} rows × {df.shape[1]} cols")
        log(f"  Columns : {list(df.columns)}")
        null_table(df, label)

    # ─── Section 2: Missing Value Taxonomy ────────────────────────────────────
    section(2, "Missing Value Taxonomy — Main Accords & Perfumers (raw)")

    for col in ["Main Accords", "Perfumers"]:
        if col not in raw.columns:
            log(f"  [SKIP] Column '{col}' not found")
            continue
        n          = len(raw)
        nan_count  = int(raw[col].isna().sum())
        non_null   = raw[col].dropna()
        # With na_values=[''], truly empty cells are already NaN; check for
        # whitespace-only strings that slipped through
        empty_str  = int((non_null.str.strip() == "").sum())
        empty_list = int((non_null.str.strip() == "[]").sum())
        has_content = len(non_null) - empty_str - empty_list

        log(f"\n### {col}  (total rows: {n:,})")
        log(f"  NaN (truly missing)  : {nan_count:>8,}  ({nan_count/n*100:>5.1f}%)")
        log(f"  Empty string ''      : {empty_str:>8,}  ({empty_str/n*100:>5.1f}%)")
        log(f"  Empty list '[]'      : {empty_list:>8,}  ({empty_list/n*100:>5.1f}%)")
        log(f"  Has content          : {has_content:>8,}  ({has_content/n*100:>5.1f}%)")

    # ─── Section 3: Description Field ─────────────────────────────────────────
    section(3, "Description Field — 'Top notes are' Pattern")

    desc    = raw["Description"].fillna("")
    n       = len(raw)
    pattern = re.compile(r"top notes?\s+are", re.IGNORECASE)
    matched = desc.str.contains(pattern, regex=True)
    match_n = int(matched.sum())

    log(f"  Rows with 'Top notes are' : {match_n:,} / {n:,}  ({match_n/n*100:.1f}%)")
    log(f"  Rows WITHOUT pattern      : {n - match_n:,}  ({(n - match_n)/n*100:.1f}%)")
    log(f"\n  10 non-matching examples (non-null, truncated to 80 chars):")

    non_match_vals = desc[(~matched) & (desc != "")]
    for i, val in enumerate(non_match_vals.head(10)):
        log(f"    [{i+1:02d}] {val[:80]!r}")

    # ─── Section 4: Main Accords — List Parsing Audit ─────────────────────────
    section(4, "Main Accords — List Parsing Audit")
    if "Main Accords" in raw.columns:
        list_parse_audit(raw["Main Accords"], "Main Accords", len(raw))

    # ─── Section 5: Perfumers — List Parsing Audit ────────────────────────────
    section(5, "Perfumers — List Parsing Audit")
    if "Perfumers" in raw.columns:
        list_parse_audit(raw["Perfumers"], "Perfumers", len(raw))

    # ─── Section 6: URL Format Audit ──────────────────────────────────────────
    section(6, "URL Format Audit")
    # Actual URLs are absolute: https://www.fragrantica.com/perfume/Brand/Name-ID.html
    url_re    = re.compile(
        r"^https?://[^/]+/perfume/[^/]+/[^/]+-\d+\.html$"
    )
    urls      = raw["url"].fillna("")
    n         = len(raw)
    null_urls = int(raw["url"].isna().sum())
    valid_n   = int(urls.str.match(url_re).sum())
    bad_n     = n - null_urls - valid_n

    log(f"  Total rows     : {n:,}")
    log(f"  Null URL       : {null_urls:,}  ({null_urls/n*100:.1f}%)")
    log(f"  Valid format   : {valid_n:,}  ({valid_n/n*100:.1f}%)")
    log(f"  Malformed      : {bad_n:,}  ({bad_n/n*100:.1f}%)")

    bad_mask   = (~urls.str.match(url_re)) & (urls != "")
    bad_sample = urls[bad_mask].head(5)
    if len(bad_sample) > 0:
        log(f"\n  Malformed URL examples (up to 5):")
        for u in bad_sample:
            log(f"    {u!r}")

    # ─── Section 7: Rating Analysis ───────────────────────────────────────────
    section(7, "Rating Analysis")

    n        = len(raw)
    rv_null  = int(raw["Rating Value"].isna().sum())
    rv_num   = pd.to_numeric(raw["Rating Value"], errors="coerce")
    rv_zero  = int((rv_num == 0.0).sum())
    rv_valid = rv_num.dropna()

    rc_comma = 0
    if "Rating Count" in raw.columns:
        rc_comma = int(raw["Rating Count"].str.contains(",", na=False).sum())

    log(f"  Rating Value — null/missing : {rv_null:,}  ({rv_null/n*100:.1f}%)")
    log(f"  Rating Value — zero         : {rv_zero:,}")
    log(f"  Rating Count — comma format : {rc_comma:,}  (e.g. '1,234' — needs stripping)")

    if len(rv_valid) > 0:
        log(f"\n  Rating Value distribution ({len(rv_valid):,} non-null rows):")
        log(f"    Min    : {rv_valid.min():.4f}")
        log(f"    Max    : {rv_valid.max():.4f}")
        log(f"    Mean   : {rv_valid.mean():.4f}")
        log(f"    Median : {rv_valid.median():.4f}")
        log(f"    Std    : {rv_valid.std():.4f}")

        buckets = [(0, 2), (2, 3), (3, 4), (4, 4.5), (4.5, 5.01)]
        labels  = ["0–2", "2–3", "3–4", "4–4.5", "4.5–5"]
        log(f"\n  Bucket distribution:")
        for (lo, hi), lbl in zip(buckets, labels):
            cnt = int(((rv_valid >= lo) & (rv_valid < hi)).sum())
            log(f"    {lbl:>8} : {cnt:>8,}  ({cnt/len(rv_valid)*100:>5.1f}%)")

    # ─── Section 8: Cross-File Join on URL ────────────────────────────────────
    section(8, "Cross-File Join on URL")

    from urllib.parse import urlparse as _urlparse

    raw_j = raw.copy()
    cln_j = cln.copy()
    raw_j["_url_key"] = raw_j["url"].str.strip().str.lower().fillna("")
    cln_j["_url_key"] = cln_j["url"].str.strip().str.lower().fillna("")

    # Unique key sets for accurate unmatched counts (avoids join-inflation from dupes)
    raw_keys = set(raw_j["_url_key"].unique())
    cln_keys = set(cln_j["_url_key"].unique())
    matched_keys = raw_keys & cln_keys
    raw_only_keys = raw_keys - cln_keys
    cln_only_keys = cln_keys - raw_keys

    merged = raw_j.merge(cln_j, on="_url_key", how="inner", suffixes=("_raw", "_clean"))

    log(f"  fra_perfumes.csv rows    : {len(raw_j):,}  ({len(raw_keys):,} unique URLs)")
    log(f"  fra_cleaned.csv rows     : {len(cln_j):,}  ({len(cln_keys):,} unique URLs)")
    log(f"  Matched URLs             : {len(matched_keys):,}")
    log(f"  Merged rows (inner join) : {len(merged):,}  "
        f"({'>' + str(len(matched_keys)) if len(merged) > len(matched_keys) else 'clean'}"
        f" — duplicates inflate if > matched)")
    log(f"  Unmatched in raw only    : {len(raw_only_keys):,}")
    log(f"  Unmatched in clean only  : {len(cln_only_keys):,}")

    if len(merged) > 0:
        # Gender agreement
        g_raw_col   = "Gender_raw"   if "Gender_raw"   in merged.columns else "Gender"
        g_clean_col = "Gender_clean" if "Gender_clean" in merged.columns else None
        if g_clean_col and g_raw_col in merged.columns:
            agree = int((
                merged[g_raw_col].str.strip().str.lower() ==
                merged[g_clean_col].str.strip().str.lower()
            ).sum())
            log(f"\n  Gender agreement         : {agree:,} / {len(merged):,}  ({agree/len(merged)*100:.1f}%)")
            disagree = len(merged) - agree
            log(f"  Gender disagreement      : {disagree:,}  ({disagree/len(merged)*100:.1f}%)")

        # Rating Value comparison
        rv_raw_col   = "Rating Value_raw"   if "Rating Value_raw"   in merged.columns else None
        rv_clean_col = "Rating Value_clean" if "Rating Value_clean" in merged.columns else None
        if rv_raw_col and rv_clean_col:
            rv_r = pd.to_numeric(merged[rv_raw_col],   errors="coerce")
            rv_c = pd.to_numeric(merged[rv_clean_col], errors="coerce")
            both = rv_r.notna() & rv_c.notna()
            if both.sum() > 0:
                diff = float((rv_r[both] - rv_c[both]).abs().mean())
                log(f"  Rating Value mean |diff| : {diff:.4f}  (over {both.sum():,} rows)")

        # 5-row brand comparison sample
        log(f"\n  5-row sample — Brand (cleaned) vs URL-brand vs Name (raw):")
        log(f"  {'Brand (cleaned)':<28}  {'URL-brand':<28}  Name (raw, truncated to 35 chars)")
        log(f"  {'-'*28}  {'-'*28}  {'-'*35}")

        for _, row in merged.head(5).iterrows():
            brand_cln = str(row.get("Brand", "N/A"))[:28]
            url_val   = str(row.get("_url_key", ""))
            # Extract brand from URL path: /perfume/<brand>/<name-id>.html
            try:
                path_parts = _urlparse(url_val).path.split("/")
                # path_parts = ['', 'perfume', '<brand>', '<name-id>.html']
                url_brand = path_parts[2] if len(path_parts) > 2 else "?"
            except Exception:
                url_brand = "?"
            name_raw  = str(row.get("Name", "N/A"))[:35]
            log(f"  {brand_cln:<28}  {url_brand:<28}  {name_raw}")

    # ─── Section 9: Encoding Audit — Mojibake Detection ───────────────────────
    section(9, "Encoding Audit — Mojibake Detection")
    log("  (non-ASCII is expected; this looks for corruption patterns only)")

    # Sequences produced when UTF-8 bytes are mis-decoded as Latin-1 / cp1252
    MOJIBAKE_SEQS = [
        "Ã©", "Ã¨", "Ã ", "Ã¢", "Ãª", "Ã®", "Ã´", "Ã»",   # vowels with accents
        "Ã§",                                                   # ç
        "â€™", "â€œ", "â€", "â€˜",                            # smart quotes / apostrophes
        "Â£", "Â°", "Â·", "Â©", "Â®",                         # £, °, ·, ©, ®
        "\ufffd",                                               # Unicode replacement char
    ]

    mojibake_re = re.compile(
        "|".join(re.escape(s) for s in MOJIBAKE_SEQS),
        re.UNICODE,
    )

    for df, label in [(raw, "fra_perfumes.csv"), (cln, "fra_cleaned.csv")]:
        log(f"\n### {label}")

        # Build a single string per row from all string-valued cells
        all_text = df.apply(
            lambda row: " ".join(str(v) for v in row if isinstance(v, str) and pd.notna(v)),
            axis=1,
        )

        affected_mask = all_text.str.contains(mojibake_re, regex=True, na=False)
        count = int(affected_mask.sum())
        log(f"  Mojibake-affected rows : {count:,} / {len(df):,}  ({count/len(df)*100:.1f}%)")

        if count > 0:
            log(f"  Examples (up to 5, truncated to 100 chars):")
            for _, row in df[affected_mask].head(5).iterrows():
                snippet = " ".join(str(v) for v in row if isinstance(v, str) and pd.notna(v))[:100]
                log(f"    {snippet!r}")
        else:
            log(f"  No mojibake detected.")

    # ─── Save ─────────────────────────────────────────────────────────────────
    save_profile()


if __name__ == "__main__":
    main()
