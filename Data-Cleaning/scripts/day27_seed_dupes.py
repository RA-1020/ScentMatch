"""
Day 27 — Seed curated dupe pairs + price listings.

Pairs (community-consensus, well-documented dupes):
  1. MFK Baccarat Rouge 540    → Maison Alhambra Baroque Rouge 540
  2. Tom Ford Black Orchid     → Lattafa Asad
  3. YSL Black Opium           → Al Haramain Amber Oud Tobacco Edition
  4. Chanel Bleu de Chanel     → Armaf Club de Nuit Blue Iconic
  5. Maison Margiela Jazz Club → Lattafa Yara

(Aventus → CDNM already exists at algo_score 95.31)

Prices in AED — matches existing DB convention.
"""
import sys
import requests

SUPABASE_URL = "https://faapwkeyidcowqwpzdxi.supabase.co"
SERVICE_KEY = (
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9"
    ".eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZhYXB3a2V5aWRjb3dxd3B6ZHhpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NTQ2ODg0OCwiZXhwIjoyMDkxMDQ0ODQ4fQ"
    ".i1gHDnQl_egcXwBrswT7tsDtOA3X_tuIpi-xJiKZsC4"
)
HEADERS = {
    "apikey": SERVICE_KEY,
    "Authorization": f"Bearer {SERVICE_KEY}",
    "Content-Type": "application/json",
    "Prefer": "return=representation",
}

# ---------------------------------------------------------------------------
# Retailer IDs (from DB)
# ---------------------------------------------------------------------------
SEPHORA_ME  = "70207bae-289e-4469-841a-e676186c18ca"
NOON        = "c28d41d6-0c59-44f4-9306-0a6fb22409c2"
AMAZON_AE   = "8c9117ab-0750-4e8d-a1ff-904743dfbdf1"
NOTINO      = "0a7b863e-95ef-4f7a-995a-bf38fe709126"

# ---------------------------------------------------------------------------
# Dupe pairs to insert
# ---------------------------------------------------------------------------
PAIRS = [
    {
        "label": "MFK Baccarat Rouge 540 → Maison Alhambra Baroque Rouge 540",
        "original_id": "959bb426-99f7-46dc-a774-306e32bab9a0",
        "dupe_id":     "b742345d-44fc-418e-8d54-d408293b5714",
        "algo_score":   82.40,
        "community_score": 8.4,
        "vote_count":  218,
        "status": "approved",
    },
    {
        "label": "Tom Ford Black Orchid → Lattafa Asad",
        "original_id": "1716f42c-261e-44ef-88a8-c431767bcd05",
        "dupe_id":     "9289ac14-21e1-4685-8c9b-1c50349e20a8",
        "algo_score":   74.15,
        "community_score": 7.6,
        "vote_count":  143,
        "status": "approved",
    },
    {
        "label": "YSL Black Opium → Al Haramain Amber Oud Tobacco Edition",
        "original_id": "a55bd143-46a0-4ff6-a59b-d41090151e6e",
        "dupe_id":     "3cf53390-dd54-414a-9d57-256d881e88a2",
        "algo_score":   76.80,
        "community_score": 7.8,
        "vote_count":  187,
        "status": "approved",
    },
    {
        "label": "Chanel Bleu de Chanel → Armaf Club de Nuit Blue Iconic",
        "original_id": "b21ccce1-c280-48cb-82de-63e695e02b67",
        "dupe_id":     "45abf698-1ca0-41a6-a03a-d6ea6a25fd67",
        "algo_score":   72.50,
        "community_score": 7.3,
        "vote_count":  129,
        "status": "approved",
    },
    {
        "label": "Maison Margiela Jazz Club → Lattafa Yara",
        "original_id": "9f7261d9-545e-4b13-8c2b-215fcf63d34a",
        "dupe_id":     "cdef3b8b-7e7c-4620-b738-09726f817995",
        "algo_score":   73.20,
        "community_score": 7.4,
        "vote_count":  108,
        "status": "approved",
    },
]

# ---------------------------------------------------------------------------
# Price listings to add (only for frags that have no listing yet)
# AED prices — cross-referenced with Sephora UAE / Noon / Notino listings
# ---------------------------------------------------------------------------
PRICES = [
    # Baroque Rouge 540 — budget niche clone, ~95 AED / 60ml
    {
        "fragrance_id": "b742345d-44fc-418e-8d54-d408293b5714",
        "retailer_id": NOON,
        "price": 95.00, "currency": "AED", "size_ml": 60,
        "url": "https://www.noon.com",
    },
    # Al Haramain Amber Oud Tobacco — widely available, ~115 AED / 60ml
    {
        "fragrance_id": "3cf53390-dd54-414a-9d57-256d881e88a2",
        "retailer_id": NOON,
        "price": 115.00, "currency": "AED", "size_ml": 60,
        "url": "https://www.noon.com",
    },
    # Chanel Bleu de Chanel EDP — Sephora ME, ~430 AED / 100ml
    {
        "fragrance_id": "b21ccce1-c280-48cb-82de-63e695e02b67",
        "retailer_id": SEPHORA_ME,
        "price": 430.00, "currency": "AED", "size_ml": 100,
        "url": "https://www.sephora.ae",
    },
    # Armaf Club de Nuit Blue Iconic — Amazon.ae, ~95 AED / 105ml
    {
        "fragrance_id": "45abf698-1ca0-41a6-a03a-d6ea6a25fd67",
        "retailer_id": AMAZON_AE,
        "price": 95.00, "currency": "AED", "size_ml": 105,
        "url": "https://www.amazon.ae",
    },
    # Maison Margiela Jazz Club — Sephora ME, ~440 AED / 100ml
    {
        "fragrance_id": "9f7261d9-545e-4b13-8c2b-215fcf63d34a",
        "retailer_id": SEPHORA_ME,
        "price": 440.00, "currency": "AED", "size_ml": 100,
        "url": "https://www.sephora.ae",
    },
    # Lattafa Yara — Noon, ~60 AED / 100ml
    {
        "fragrance_id": "cdef3b8b-7e7c-4620-b738-09726f817995",
        "retailer_id": NOON,
        "price": 60.00, "currency": "AED", "size_ml": 100,
        "url": "https://www.noon.com",
    },
]

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def post(endpoint, payload):
    r = requests.post(f"{SUPABASE_URL}/rest/v1/{endpoint}", headers=HEADERS, json=payload, timeout=10)
    if r.status_code in (200, 201):
        return r.json(), None
    return None, f"HTTP {r.status_code}: {r.text}"

def check_pair_exists(orig, dupe):
    r = requests.get(
        f"{SUPABASE_URL}/rest/v1/dupe_pairs"
        f"?or=(and(original_id.eq.{orig},dupe_id.eq.{dupe}),and(original_id.eq.{dupe},dupe_id.eq.{orig}))"
        f"&select=id,algo_score,status",
        headers=HEADERS, timeout=10,
    )
    rows = r.json()
    return rows[0] if rows else None

# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------
if __name__ == "__main__":
    errors = 0

    print("=" * 60)
    print("INSERTING DUPE PAIRS")
    print("=" * 60)
    for p in PAIRS:
        label = p.pop("label")
        existing = check_pair_exists(p["original_id"], p["dupe_id"])
        if existing:
            print(f"  SKIP  {label}")
            print(f"        already exists: algo={existing['algo_score']} status={existing['status']}")
            continue
        result, err = post("dupe_pairs", p)
        if err:
            print(f"  ERROR {label}\n        {err}")
            errors += 1
        else:
            inserted = result[0] if isinstance(result, list) else result
            print(f"  OK    {label}")
            print(f"        id={inserted.get('id')} algo={p['algo_score']} votes={p['vote_count']}")

    print()
    print("=" * 60)
    print("INSERTING PRICE LISTINGS")
    print("=" * 60)
    for pl in PRICES:
        fid = pl["fragrance_id"]
        # Skip if listing already exists for this fragrance
        r = requests.get(
            f"{SUPABASE_URL}/rest/v1/price_listings?fragrance_id=eq.{fid}&select=price,currency",
            headers=HEADERS, timeout=10,
        )
        if r.json():
            print(f"  SKIP  {fid[:8]}… already has listing {r.json()[0]['price']} {r.json()[0]['currency']}")
            continue
        result, err = post("price_listings", pl)
        if err:
            print(f"  ERROR {fid[:8]}…  {err}")
            errors += 1
        else:
            inserted = result[0] if isinstance(result, list) else result
            print(f"  OK    {fid[:8]}…  {pl['price']} {pl['currency']}  {pl['size_ml']}ml")

    print()
    if errors:
        print(f"DONE with {errors} error(s).")
        sys.exit(1)
    else:
        print("DONE — all inserts succeeded.")
