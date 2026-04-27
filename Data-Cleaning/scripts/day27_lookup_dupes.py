"""
Day 27 — Lookup fragrance IDs for manual dupe pairs.
Searches the live DB via Supabase REST + search_fragrances_fuzzy RPC.
"""
import requests
import json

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
}

def search(query: str, limit: int = 5):
    r = requests.post(
        f"{SUPABASE_URL}/rest/v1/rpc/search_fragrances_fuzzy",
        headers=HEADERS,
        json={"search_term": query, "result_limit": limit},
        timeout=10,
    )
    r.raise_for_status()
    return r.json()

# 7 target pairs (original → dupe)
PAIRS = [
    ("Creed Aventus",               "Armaf Club de Nuit Intense Man"),
    ("Baccarat Rouge 540",           "Maison Alhambra Roses Oud"),
    ("Tom Ford Black Orchid",        "Lattafa Asad"),
    ("YSL Black Opium",              "Al Haramain Amber Oud Tobacco"),
    ("Dior Sauvage",                 "Armaf Club de Nuit Man"),
    ("Maison Margiela Jazz Club",    "Lattafa Yara Men"),
    ("Viktor Rolf Spicebomb Extreme","Armaf Tres Nuit"),
]

if __name__ == "__main__":
    for orig_q, dupe_q in PAIRS:
        print(f"\n{'='*60}")
        print(f"ORIGINAL → {orig_q}")
        for row in search(orig_q, 4):
            print(f"  [{row['id']}]  {row['brand_name']} — {row['name']}  ({row.get('concentration') or '—'})")
        print(f"DUPE     → {dupe_q}")
        for row in search(dupe_q, 4):
            print(f"  [{row['id']}]  {row['brand_name']} — {row['name']}  ({row.get('concentration') or '—'})")
