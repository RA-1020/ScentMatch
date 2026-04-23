"""
ScentMatch — Day 14b: Recover NULL concentrations from descriptions
====================================================================
Reconnects to Supabase for EVERY page to survive hotspot/pooler drops.
"""

import os
import re
import sys
import random
from pathlib import Path
from collections import defaultdict
from datetime import datetime

import psycopg2
import psycopg2.extras
from dotenv import load_dotenv

# ── Paths ──────────────────────────────────────────────────────────────
ROOT = Path(__file__).resolve().parents[2]
ENV_FILE = ROOT / "Data-Cleaning" / ".env"
LOG_DIR = ROOT / "Data-Cleaning" / "logs"
LOG_FILE = LOG_DIR / "day14b_concentration.log"
LOG_DIR.mkdir(parents=True, exist_ok=True)

# ── Regex patterns (priority order, first match wins) ──────────────────
PATTERNS = [
    (re.compile(r"extrait de parfum", re.IGNORECASE), "Extrait"),
    (re.compile(r"eau de parfum|\bEDP\b", re.IGNORECASE), "EDP"),
    (re.compile(r"eau de toilette|\bEDT\b", re.IGNORECASE), "EDT"),
    (re.compile(r"eau de cologne|\bEDC\b", re.IGNORECASE), "Cologne"),
    (re.compile(r"\bextrait\b", re.IGNORECASE), "Extrait"),
]

# Context patterns for standalone "parfum" / "cologne" — first 150 chars only
CONTEXT_PARFUM = re.compile(
    r"(?:is\s+an?\s+|new\s+|launched\s+(?:as\s+)?(?:an?\s+)?|classified\s+as\s+(?:an?\s+)?)Parfum\b",
    re.IGNORECASE,
)
CONTEXT_COLOGNE = re.compile(
    r"(?:is\s+an?\s+|new\s+|launched\s+(?:as\s+)?(?:an?\s+)?|classified\s+as\s+(?:an?\s+)?)Cologne\b",
    re.IGNORECASE,
)


def classify(description: str) -> str | None:
    """Return concentration ENUM value or None."""
    for pat, value in PATTERNS:
        if pat.search(description):
            return value
    # Context-sensitive standalone matches (first 150 chars only)
    head = description[:150]
    if CONTEXT_PARFUM.search(head):
        return "Parfum"
    if CONTEXT_COLOGNE.search(head):
        return "Cologne"
    return None


def connect(db_url: str):
    """Fresh connection each call."""
    conn = psycopg2.connect(db_url, connect_timeout=10)
    conn.autocommit = False
    cur = conn.cursor()
    cur.execute("SET statement_timeout = '30s'")
    conn.commit()
    return conn, cur


def main():
    load_dotenv(ENV_FILE)
    db_url = os.environ["SUPABASE_DB_URL"]

    output_lines = []

    def log(msg=""):
        print(msg)
        output_lines.append(msg)

    log(f"ScentMatch — Day 14b: Concentration recovery")
    log(f"Run at: {datetime.now().isoformat(timespec='seconds')}")
    log("=" * 60)

    # ── Get baseline counts ────────────────────────────────────────────
    conn, cur = connect(db_url)
    cur.execute("SELECT COUNT(*) FROM fragrances")
    total = cur.fetchone()[0]
    cur.execute("SELECT COUNT(*) FROM fragrances WHERE concentration IS NULL")
    null_before = cur.fetchone()[0]
    conn.close()

    log(f"\nTotal fragrances : {total:,}")
    log(f"NULL concentration: {null_before:,}  ({null_before / total * 100:.1f}%)")

    # ── Paginated fetch + classify ─────────────────────────────────────
    log("\nFetching + classifying NULL-concentration rows…")
    PAGE = 2000
    updates: list[tuple[str, str]] = []  # (concentration_value, id)
    counts: dict[str, int] = defaultdict(int)
    updated_ids: list[str] = []
    fetched = 0
    offset = 0

    while True:
        # Fresh connection EVERY page
        try:
            conn, cur = connect(db_url)
            cur.execute(
                """
                SELECT id, description
                FROM fragrances
                WHERE concentration IS NULL AND description IS NOT NULL
                ORDER BY id
                LIMIT %s OFFSET %s
                """,
                (PAGE, offset),
            )
            page_rows = cur.fetchall()
            conn.close()
        except Exception as e:
            log(f"  [WARN] Connection error at offset {offset}: {e}")
            log("  Retrying in 3s…")
            import time
            time.sleep(3)
            try:
                conn, cur = connect(db_url)
                cur.execute(
                    """
                    SELECT id, description
                    FROM fragrances
                    WHERE concentration IS NULL AND description IS NOT NULL
                    ORDER BY id
                    LIMIT %s OFFSET %s
                    """,
                    (PAGE, offset),
                )
                page_rows = cur.fetchall()
                conn.close()
            except Exception as e2:
                log(f"  [ERROR] Retry also failed: {e2}")
                log("  Proceeding with what we have so far.")
                break

        if not page_rows:
            break

        for row_id, description in page_rows:
            fetched += 1
            value = classify(description)
            if value is not None:
                updates.append((value, str(row_id)))
                counts[value] += 1
                updated_ids.append(str(row_id))

        offset += PAGE
        log(f"  … {fetched:,} rows processed, {len(updates):,} matched so far")

    log(f"\nClassified {len(updates):,} / {fetched:,} rows")
    log("\nBreakdown by concentration type:")
    for label in ["EDP", "EDT", "Extrait", "Parfum", "Cologne"]:
        n = counts.get(label, 0)
        log(f"  {label:>8}: {n:,}")

    if not updates:
        log("\nNo updates to apply. Done.")
        LOG_FILE.write_text("\n".join(output_lines), encoding="utf-8")
        return

    # ── Batch UPDATE ───────────────────────────────────────────────────
    log(f"\nApplying {len(updates):,} updates in batches of 500…")
    UPDATE_SQL = """
        UPDATE fragrances
        SET concentration = %s::concentration_type
        WHERE id = %s::uuid AND concentration IS NULL
    """
    batch_size = 500
    for i in range(0, len(updates), batch_size):
        batch = updates[i : i + batch_size]
        try:
            conn, cur = connect(db_url)
            psycopg2.extras.execute_batch(cur, UPDATE_SQL, batch, page_size=100)
            conn.commit()
            conn.close()
            log(f"  … updated {min(i + batch_size, len(updates)):,} / {len(updates):,}")
        except Exception as e:
            log(f"  [ERROR] Update batch at {i} failed: {e}")
            log("  Retrying…")
            import time
            time.sleep(3)
            try:
                conn, cur = connect(db_url)
                psycopg2.extras.execute_batch(cur, UPDATE_SQL, batch, page_size=100)
                conn.commit()
                conn.close()
                log(f"  … updated {min(i + batch_size, len(updates)):,} / {len(updates):,} (retry)")
            except Exception as e2:
                log(f"  [ERROR] Retry failed: {e2}. Skipping batch.")

    # ── Post-update stats ──────────────────────────────────────────────
    conn, cur = connect(db_url)
    cur.execute("SELECT COUNT(*) FROM fragrances WHERE concentration IS NULL")
    null_after = cur.fetchone()[0]
    conn.close()

    recovered = null_before - null_after
    log(f"\n{'=' * 60}")
    log(f"NULL before: {null_before:,}  ({null_before / total * 100:.1f}%)")
    log(f"NULL after : {null_after:,}  ({null_after / total * 100:.1f}%)")
    log(f"Recovered  : {recovered:,}  (new fill rate: {(total - null_after) / total * 100:.1f}%)")

    # ── 20 random samples ─────────────────────────────────────────────
    log(f"\n{'=' * 60}")
    log("20 random samples of newly-set concentrations:\n")
    sample_ids = random.sample(updated_ids, min(20, len(updated_ids)))
    conn, cur = connect(db_url)
    cur.execute(
        """
        SELECT name, concentration, LEFT(description, 120) AS desc_snippet
        FROM fragrances
        WHERE id = ANY(%s::uuid[])
        """,
        (sample_ids,),
    )
    samples = cur.fetchall()
    conn.close()

    for name, conc, snippet in samples:
        log(f"  [{conc:>8}] {name}")
        log(f"            {snippet}…")
        log()

    # ── Save log ───────────────────────────────────────────────────────
    LOG_FILE.write_text("\n".join(output_lines), encoding="utf-8")
    log(f"Log saved to: {LOG_FILE}")


if __name__ == "__main__":
    main()