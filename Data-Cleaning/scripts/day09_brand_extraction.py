"""
ScentMatch — Day 9: Brand Extraction
======================================
Extracts unique brands from fra_perfumes.csv URL path segments,
joins with fra_cleaned.csv for canonical slugs, generates UUID4 PKs,
and exports brands.csv — the first table seeded in the import order.

Outputs:
  - Data-Cleaning/output/brands.csv          (brands table seed)
  - Data-Cleaning/logs/day09_brand_extraction.md  (run log)

Run:
  .venv/bin/python Data-Cleaning/scripts/day09_brand_extraction.py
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

RAW_CSV     = DATASET_DIR / "fra_perfumes.csv"
CLEANED_CSV = DATASET_DIR / "fra_cleaned.csv"
OUTPUT_CSV  = OUTPUT_DIR / "brands.csv"
LOG_MD      = LOGS_DIR / "day09_brand_extraction.md"

# ── Brand metadata dicts (fill in via follow-up prompts) ──────────────────────
# Keys are lowercase URL slugs, e.g. "tom-ford", "al-haramain"
BRAND_TYPES: dict[str, str] = {
    # ── Clone houses ─────────────────────────────────────────────────────────
    # Brands known primarily for inspired-by / dupe fragrances
    "afnan":                    "clone_house",
    "ajyad":                    "clone_house",
    "al-aneeq":                 "clone_house",
    "al-haramain-perfumes":     "clone_house",
    "al-jazeera-perfumes":      "clone_house",
    "al-majed-oud":             "clone_house",
    "al-rehab":                 "clone_house",
    "al-wataniah":              "clone_house",
    "adyan":                    "clone_house",
    "alt-fragrances":           "clone_house",
    "anfas":                    "clone_house",
    "anfasic-dokhoon":          "clone_house",
    "arabiyat":                 "clone_house",
    "ard-al-zaafaran":          "clone_house",
    "armaf":                    "clone_house",
    "asdaaf":                   "clone_house",
    "axis":                     "clone_house",
    "bharara":                  "clone_house",
    "bi-es":                    "clone_house",
    "cuba-paris":               "clone_house",
    "deraah-private":           "clone_house",
    "dossier":                  "clone_house",
    "el-nabil":                 "clone_house",
    "emper":                    "clone_house",
    "estiara":                  "clone_house",
    "fragrance-world":          "clone_house",
    "hamidi":                   "clone_house",
    "hamidi-oud-perfumes":      "clone_house",
    "khalis":                   "clone_house",
    "killer-oud":               "clone_house",
    "la-rive":                  "clone_house",
    "lattafa-perfumes":         "clone_house",
    "laurelle-london":          "clone_house",
    "lomani":                   "clone_house",
    "louis-cardin":             "clone_house",
    "maison-alhambra":          "clone_house",
    "my-perfumes":              "clone_house",
    "my-perfumes-select":       "clone_house",
    "nabeel":                   "clone_house",
    "naseem":                   "clone_house",
    "new-brand-parfums":        "clone_house",
    "oakcha":                   "clone_house",
    "omerta":                   "clone_house",
    "orientica":                "clone_house",
    "orientica-premium":        "clone_house",
    "oud-elite":                "clone_house",
    "paris-corner":             "clone_house",
    "paris-elysees":            "clone_house",
    "rasasi":                   "clone_house",
    "raydan":                   "clone_house",
    "reehat-al-atoor":          "clone_house",
    "reyane-tradition":         "clone_house",
    "sawalef":                  "clone_house",
    "swiss-arabian":            "clone_house",
    "the-dua-brand":            "clone_house",
    "trend-perfumes":           "clone_house",
    "yas-perfumes":             "clone_house",
    "zimaya":                   "clone_house",

    # ── Niche ─────────────────────────────────────────────────────────────────
    # Artisanal, independent, luxury-niche, heritage houses
    "a-lab-on-fire":                    "niche",
    "a-n-other":                        "niche",
    "acca-kappa":                       "niche",
    "acqua-dell-elba":                  "niche",
    "acqua-delle-langhe":               "niche",
    "acqua-di-parma":                   "niche",
    "aedes-de-venustas":                "niche",
    "aether-arts-perfume":              "niche",
    "affinessence":                     "niche",
    "aftelier":                         "niche",
    "agonist":                          "niche",
    "alghabra-parfums":                 "niche",
    "alkemia-perfumes":                 "niche",
    "almah-parfums-1948":               "niche",
    "amouage":                          "niche",
    "amouroud":                         "niche",
    "anatole-lebreton":                 "niche",
    "andrea-maack":                     "niche",
    "antinomie":                        "niche",
    "april-aromatics":                  "niche",
    "aquaflor-firenze":                 "niche",
    "aqaba":                            "niche",
    "arcana-craves":                    "niche",
    "arcana-wildcraft":                 "niche",
    "areej-le-dore":                    "niche",
    "argentum":                         "niche",
    "aroma-m":                          "niche",
    "arquiste":                         "niche",
    "arte-profumi":                     "niche",
    "arteolfatto":                      "niche",
    "astier-de-villatte":               "niche",
    "astrophil-stella":                 "niche",
    "atelier-cologne":                  "niche",
    "atelier-des-ors":                  "niche",
    "atelier-oblique":                  "niche",
    "attar-collection":                 "niche",
    "atkinsons":                        "niche",
    "ayala-moriel":                     "niche",
    "azalea-parfums":                   "niche",
    "beaufort-london":                  "niche",
    "bdk-parfums":                      "niche",
    "biehl-parfumkunstwerke":           "niche",
    "bjork-and-berries":                "niche",
    "black-phoenix-alchemy-lab":        "niche",
    "blackbird":                        "niche",
    "blackcliff-parfums":               "niche",
    "blend-oud":                        "niche",
    "blood-concept":                    "niche",
    "bogue":                            "niche",
    "bois-1920":                        "niche",
    "bon-parfumeur":                    "niche",
    "bond-no-9":                        "niche",
    "borntostandout":                   "niche",
    "bortnikoff":                       "niche",
    "bravanariz":                       "niche",
    "bruichladdich":                    "niche",
    "buly-1803":                        "niche",
    "by-kilian":                        "niche",
    "byredo":                           "niche",
    "bybozo":                           "niche",
    "byron-parfums":                    "niche",
    "cale-fragranze-d-autore":          "niche",
    "caron":                            "niche",
    "carner-barcelona":                 "niche",
    "carthusia":                        "niche",
    "castle-forbes":                    "niche",
    "cerchi-nell-acqua":                "niche",
    "chabaud-maison-de-parfum":         "niche",
    "clive-christian":                  "niche",
    "cloon-keen-atelier":               "niche",
    "comme-des-garcons":                "niche",
    "coquillete":                       "niche",
    "coqui-coqui":                      "niche",
    "cranford":                         "niche",
    "creed":                            "niche",
    "czech-speake":                     "niche",
    "curionoir":                        "niche",
    "d-orsay":                          "niche",
    "d-r-harris":                       "niche",
    "d-s-durga":                        "niche",
    "diptyque":                         "niche",
    "dries-van-noten":                  "niche",
    "ds-durga":                         "niche",
    "electimuss":                       "niche",
    "ensar-oud":                        "niche",
    "epc-experimental-perfume-club":    "niche",
    "escentric-molecules":              "niche",
    "etat-libre-d-orange":              "niche",
    "ex-nihilo":                        "niche",
    "farmacia-ss-annunziata":           "niche",
    "ffern":                            "niche",
    "filippo-sorcinelli":               "niche",
    "floraiku":                         "niche",
    "floris":                           "niche",
    "fragrance-du-bois":                "niche",
    "francesca-bianchi":                "niche",
    "franck-boclet":                    "niche",
    "frapin":                           "niche",
    "frederic-malle":                   "niche",
    "fueguia-1833":                     "niche",
    "gandini-1896":                     "niche",
    "geo-f-trumper":                    "niche",
    "giardini-di-toscana":              "niche",
    "goldfield-banks-australia":        "niche",
    "goutal":                           "niche",
    "grossmith":                        "niche",
    "haeckels":                         "niche",
    "henry-jacques":                    "niche",
    "heretic-parfums":                  "niche",
    "hilde-soliani":                    "niche",
    "hiram-green":                      "niche",
    "histoires-de-parfums":             "niche",
    "houbigant":                        "niche",
    "house-of-matriarch":               "niche",
    "house-of-sillage":                 "niche",
    "il-profvmo":                       "niche",
    "imaginary-authors":                "niche",
    "initio-parfums-prives":            "niche",
    "jo-loves":                         "niche",
    "jo-malone-london":                 "niche",
    "jorum-studio":                     "niche",
    "jousset-parfums":                  "niche",
    "jovoy-paris":                      "niche",
    "jul-et-mad-paris":                 "niche",
    "juliette-has-a-gun":               "niche",
    "kajal":                            "niche",
    "keiko-mecheri":                    "niche",
    "kerosene":                         "niche",
    "krigler":                          "niche",
    "l-artisan-parfumeur":              "niche",
    "laboratorio-olfattivo":            "niche",
    "laurent-mazzone-parfums":          "niche",
    "le-labo":                          "niche",
    "les-liquides-imaginaires":         "niche",
    "lorenzo-villoresi":                "niche",
    "lubin":                            "niche",
    "mad-et-len":                       "niche",
    "maison-crivelli":                  "niche",
    "maison-francis-kurkdjian":         "niche",
    "maison-martin-margiela":           "niche",
    "mancera":                          "niche",
    "marc-antoine-barrois":             "niche",
    "maria-candida-gentile":            "niche",
    "masque-milano":                    "niche",
    "mdci-parfums":                     "niche",
    "memo-paris":                       "niche",
    "mendittorosa":                     "niche",
    "miller-harris":                    "niche",
    "mizensir":                         "niche",
    "molinard":                         "niche",
    "mona-di-orio":                     "niche",
    "monsillage":                       "niche",
    "montale":                          "niche",
    "moresque":                         "niche",
    "navitus-parfums":                  "niche",
    "nasomatto":                        "niche",
    "neil-morris":                      "niche",
    "nishane":                          "niche",
    "nobile-1942":                      "niche",
    "olfactive-studio":                 "niche",
    "olympic-orchids-artisan-perfumes": "niche",
    "ormonde-jayne":                    "niche",
    "oriza-l-legrand":                  "niche",
    "orlov-paris":                      "niche",
    "orto-parisi":                      "niche",
    "parfum-d-empire":                  "niche",
    "parfums-de-marly":                 "niche",
    "penhaligon-s":                     "niche",
    "perris-monte-carlo":               "niche",
    "phaedon":                          "niche",
    "pierre-guillaume-paris":           "niche",
    "pineward-perfumes":                "niche",
    "profumum-roma":                    "niche",
    "profumi-del-forte":                "niche",
    "rania-j":                          "niche",
    "ramon-monegal":                    "niche",
    "regime-des-fleurs":                "niche",
    "roja-dove":                        "niche",
    "rogue-perfumery":                  "niche",
    "rosendo-mateu-olfactive-expressions": "niche",
    "royal-crown":                      "niche",
    "santa-maria-novella":              "niche",
    "santi-burgas":                     "niche",
    "serge-lutens":                     "niche",
    "sixteen92":                        "niche",
    "slumberhouse":                     "niche",
    "soivohle":                         "niche",
    "sospiro-perfumes":                 "niche",
    "stephane-humbert-lucas-777":       "niche",
    "strange-invisible-perfumes":       "niche",
    "strangers-parfumerie":             "niche",
    "sultan-pasha-attars":              "niche",
    "tauer-perfumes":                   "niche",
    "teo-cabanel":                      "niche",
    "thameen":                          "niche",
    "the-different-company":            "niche",
    "theodoros-kalotinis":              "niche",
    "tiziana-terenzi":                  "niche",
    "tom-ford":                         "niche",
    "v-canto":                          "niche",
    "vilhelm-parfumerie":               "niche",
    "widian":                           "niche",
    "xerjoff":                          "niche",
    "zarkoperfume":                     "niche",
    "zoologist-perfumes":               "niche",
}
# Valid values: "designer" | "niche" | "clone_house"

BRAND_COUNTRIES: dict[str, str] = {
    # ── Clone houses ──────────────────────────────────────────────────────────
    "afnan":                    "United Arab Emirates",
    "adyan":                    "United Arab Emirates",
    "al-aneeq":                 "United Arab Emirates",
    "al-haramain-perfumes":     "Saudi Arabia",
    "al-jazeera-perfumes":      "United Arab Emirates",
    "al-majed-oud":             "Saudi Arabia",
    "al-rehab":                 "Saudi Arabia",
    "al-wataniah":              "United Arab Emirates",
    "alt-fragrances":           "United States",
    "anfas":                    "United Arab Emirates",
    "anfasic-dokhoon":          "United Arab Emirates",
    "arabiyat":                 "United Arab Emirates",
    "ard-al-zaafaran":          "United Arab Emirates",
    "armaf":                    "United Arab Emirates",
    "asdaaf":                   "United Arab Emirates",
    "axis":                     "Argentina",
    "bharara":                  "United States",
    "bi-es":                    "Poland",
    "cuba-paris":               "France",
    "deraah-private":           "Saudi Arabia",
    "dossier":                  "United States",
    "el-nabil":                 "France",
    "emper":                    "United Arab Emirates",
    "estiara":                  "United Arab Emirates",
    "fragrance-world":          "United Arab Emirates",
    "hamidi":                   "United Arab Emirates",
    "hamidi-oud-perfumes":      "United Arab Emirates",
    "khalis":                   "United Arab Emirates",
    "killer-oud":               "United Arab Emirates",
    "la-rive":                  "Poland",
    "lattafa-perfumes":         "United Arab Emirates",
    "laurelle-london":          "United Kingdom",
    "lomani":                   "France",
    "louis-cardin":             "United Arab Emirates",
    "maison-alhambra":          "United Arab Emirates",
    "my-perfumes":              "United Arab Emirates",
    "my-perfumes-select":       "United Arab Emirates",
    "nabeel":                   "United Arab Emirates",
    "naseem":                   "Saudi Arabia",
    "new-brand-parfums":        "France",
    "oakcha":                   "United States",
    "omerta":                   "Poland",
    "orientica":                "United Arab Emirates",
    "orientica-premium":        "United Arab Emirates",
    "oud-elite":                "United Arab Emirates",
    "paris-corner":             "United Arab Emirates",
    "paris-elysees":            "Brazil",
    "rasasi":                   "United Arab Emirates",
    "raydan":                   "Saudi Arabia",
    "reehat-al-atoor":          "United Arab Emirates",
    "reyane-tradition":         "France",
    "sawalef":                  "Saudi Arabia",
    "swiss-arabian":            "United Arab Emirates",
    "the-dua-brand":            "United States",
    "trend-perfumes":           "United Arab Emirates",
    "yas-perfumes":             "United Arab Emirates",
    "zimaya":                   "United Arab Emirates",

    # ── Niche ─────────────────────────────────────────────────────────────────
    "a-lab-on-fire":                    "South Africa",
    "a-n-other":                        "United Kingdom",
    "acca-kappa":                       "Italy",
    "acqua-dell-elba":                  "Italy",
    "acqua-delle-langhe":               "Italy",
    "acqua-di-parma":                   "Italy",
    "aedes-de-venustas":                "United States",
    "aether-arts-perfume":              "United States",
    "affinessence":                     "France",
    "aftelier":                         "United States",
    "agonist":                          "Sweden",
    "alghabra-parfums":                 "United Kingdom",
    "alkemia-perfumes":                 "United States",
    "almah-parfums-1948":               "Brazil",
    "amouage":                          "Oman",
    "amouroud":                         "United States",
    "anatole-lebreton":                 "France",
    "andrea-maack":                     "Iceland",
    "antinomie":                        "France",
    "april-aromatics":                  "Germany",
    "aquaflor-firenze":                 "Italy",
    "aqaba":                            "Jordan",
    "arcana-craves":                    "United States",
    "arcana-wildcraft":                 "United States",
    "areej-le-dore":                    "Russia",
    "argentum":                         "United Kingdom",
    "aroma-m":                          "United States",
    "arquiste":                         "United States",
    "arte-profumi":                     "Italy",
    "arteolfatto":                      "Italy",
    "astier-de-villatte":               "France",
    "astrophil-stella":                 "Belgium",
    "atelier-cologne":                  "France",
    "atelier-des-ors":                  "France",
    "atelier-oblique":                  "Denmark",
    "attar-collection":                 "Qatar",
    "atkinsons":                        "United Kingdom",
    "ayala-moriel":                     "United States",
    "azalea-parfums":                   "France",
    "beaufort-london":                  "United Kingdom",
    "bdk-parfums":                      "France",
    "biehl-parfumkunstwerke":           "Germany",
    "bjork-and-berries":                "Sweden",
    "black-phoenix-alchemy-lab":        "United States",
    "blackbird":                        "United States",
    "blackcliff-parfums":               "United Arab Emirates",
    "blend-oud":                        "France",
    "blood-concept":                    "Italy",
    "bogue":                            "Italy",
    "bois-1920":                        "Italy",
    "bon-parfumeur":                    "France",
    "bond-no-9":                        "United States",
    "borntostandout":                   "Netherlands",
    "bortnikoff":                       "Russia",
    "bravanariz":                       "Spain",
    "buly-1803":                        "France",
    "by-kilian":                        "France",
    "bybozo":                           "Turkey",
    "byredo":                           "Sweden",
    "byron-parfums":                    "Australia",
    "cale-fragranze-d-autore":          "Italy",
    "caron":                            "France",
    "carner-barcelona":                 "Spain",
    "carthusia":                        "Italy",
    "castle-forbes":                    "United Kingdom",
    "cerchi-nell-acqua":                "Italy",
    "chabaud-maison-de-parfum":         "France",
    "clive-christian":                  "United Kingdom",
    "cloon-keen-atelier":               "Ireland",
    "comme-des-garcons":                "Japan",
    "coquillete":                       "France",
    "coqui-coqui":                      "Mexico",
    "cranford":                         "United Kingdom",
    "creed":                            "France",
    "czech-speake":                     "United Kingdom",
    "curionoir":                        "New Zealand",
    "d-orsay":                          "France",
    "d-r-harris":                       "United Kingdom",
    "d-s-durga":                        "United States",
    "diptyque":                         "France",
    "dries-van-noten":                  "Belgium",
    "ds-durga":                         "United States",
    "electimuss":                       "United Kingdom",
    "ensar-oud":                        "Turkey",
    "epc-experimental-perfume-club":    "United Kingdom",
    "escentric-molecules":              "United Kingdom",
    "etat-libre-d-orange":              "France",
    "ex-nihilo":                        "France",
    "farmacia-ss-annunziata":           "Italy",
    "ffern":                            "United Kingdom",
    "filippo-sorcinelli":               "Italy",
    "floraiku":                         "France",
    "floris":                           "United Kingdom",
    "fragrance-du-bois":                "Singapore",
    "francesca-bianchi":                "Italy",
    "franck-boclet":                    "France",
    "frapin":                           "France",
    "frederic-malle":                   "France",
    "fueguia-1833":                     "Argentina",
    "gandini-1896":                     "Italy",
    "geo-f-trumper":                    "United Kingdom",
    "giardini-di-toscana":              "Italy",
    "goldfield-banks-australia":        "Australia",
    "goutal":                           "France",
    "grossmith":                        "United Kingdom",
    "haeckels":                         "United Kingdom",
    "henry-jacques":                    "France",
    "heretic-parfums":                  "United States",
    "hilde-soliani":                    "Italy",
    "hiram-green":                      "Netherlands",
    "histoires-de-parfums":             "France",
    "houbigant":                        "France",
    "house-of-matriarch":               "United States",
    "house-of-sillage":                 "United States",
    "il-profvmo":                       "Italy",
    "imaginary-authors":                "United States",
    "initio-parfums-prives":            "France",
    "jo-loves":                         "United Kingdom",
    "jo-malone-london":                 "United Kingdom",
    "jorum-studio":                     "United Kingdom",
    "jousset-parfums":                  "France",
    "jovoy-paris":                      "France",
    "jul-et-mad-paris":                 "France",
    "juliette-has-a-gun":               "France",
    "kajal":                            "France",
    "keiko-mecheri":                    "France",
    "kerosene":                         "United States",
    "krigler":                          "France",
    "l-artisan-parfumeur":              "France",
    "laboratorio-olfattivo":            "Italy",
    "laurent-mazzone-parfums":          "Switzerland",
    "le-labo":                          "United States",
    "les-liquides-imaginaires":         "France",
    "lorenzo-villoresi":                "Italy",
    "lubin":                            "France",
    "mad-et-len":                       "France",
    "maison-crivelli":                  "France",
    "maison-francis-kurkdjian":         "France",
    "maison-martin-margiela":           "France",
    "mancera":                          "France",
    "marc-antoine-barrois":             "France",
    "maria-candida-gentile":            "Italy",
    "masque-milano":                    "Italy",
    "mdci-parfums":                     "France",
    "memo-paris":                       "France",
    "mendittorosa":                     "Italy",
    "miller-harris":                    "United Kingdom",
    "mizensir":                         "Switzerland",
    "molinard":                         "France",
    "mona-di-orio":                     "France",
    "monsillage":                       "Canada",
    "montale":                          "France",
    "moresque":                         "Italy",
    "navitus-parfums":                  "United Arab Emirates",
    "nasomatto":                        "Netherlands",
    "neil-morris":                      "United States",
    "nishane":                          "Turkey",
    "nobile-1942":                      "Italy",
    "olfactive-studio":                 "France",
    "olympic-orchids-artisan-perfumes": "United States",
    "ormonde-jayne":                    "United Kingdom",
    "oriza-l-legrand":                  "France",
    "orlov-paris":                      "France",
    "orto-parisi":                      "Italy",
    "parfum-d-empire":                  "France",
    "parfums-de-marly":                 "France",
    "penhaligon-s":                     "United Kingdom",
    "perris-monte-carlo":               "Monaco",
    "phaedon":                          "France",
    "pierre-guillaume-paris":           "France",
    "pineward-perfumes":                "Finland",
    "profumum-roma":                    "Italy",
    "profumi-del-forte":                "Italy",
    "rania-j":                          "France",
    "ramon-monegal":                    "Spain",
    "regime-des-fleurs":                "United States",
    "roja-dove":                        "United Kingdom",
    "rogue-perfumery":                  "United States",
    "rosendo-mateu-olfactive-expressions": "Spain",
    "royal-crown":                      "Italy",
    "santa-maria-novella":              "Italy",
    "santi-burgas":                     "Spain",
    "serge-lutens":                     "France",
    "sixteen92":                        "United States",
    "slumberhouse":                     "United States",
    "soivohle":                         "United States",
    "sospiro-perfumes":                 "Italy",
    "stephane-humbert-lucas-777":       "France",
    "strange-invisible-perfumes":       "United States",
    "strangers-parfumerie":             "Australia",
    "sultan-pasha-attars":              "United Arab Emirates",
    "tauer-perfumes":                   "Switzerland",
    "teo-cabanel":                      "France",
    "thameen":                          "United Kingdom",
    "the-different-company":            "France",
    "theodoros-kalotinis":              "Greece",
    "tiziana-terenzi":                  "Italy",
    "tom-ford":                         "United States",
    "v-canto":                          "Italy",
    "vilhelm-parfumerie":               "Sweden",
    "widian":                           "United Arab Emirates",
    "xerjoff":                          "Italy",
    "zarkoperfume":                     "Denmark",
    "zoologist-perfumes":               "Canada",

    # ── Top designer brands ────────────────────────────────────────────────────
    # French
    "azzaro":               "France",
    "balenciaga":           "France",
    "boucheron":            "France",
    "cacharel":             "France",
    "carven":               "France",
    "cartier":              "France",
    "cerruti":              "France",
    "chanel":               "France",
    "chloe":                "France",
    "christian-lacroix":    "France",
    "courreges":            "France",
    "dior":                 "France",
    "givenchy":             "France",
    "guerlain":             "France",
    "guy-laroche":          "France",
    "hermes":               "France",
    "jean-paul-gaultier":   "France",
    "kenzo":                "France",
    "l-occitane-en-provence": "France",
    "lacoste-fragrances":   "France",
    "lalique":              "France",
    "lancome":              "France",
    "lanvin":               "France",
    "le-couvent-maison-de-parfum": "France",
    "mugler":               "France",
    "nina-ricci":           "France",
    "paco-rabanne":         "France",
    "pierre-balmain":       "France",
    "pierre-cardin":        "France",
    "rochas":               "France",
    "roger-gallet":         "France",
    "s-t-dupont":           "France",
    "ted-lapidus":          "France",
    "van-cleef-arpels":     "France",
    "yves-saint-laurent":   "France",
    "yves-rocher":          "France",
    # Italian
    "benetton":             "Italy",
    "bottega-veneta":       "Italy",
    "bvlgari":              "Italy",
    "diesel":               "Italy",
    "dolce-gabbana":        "Italy",
    "ermenegildo-zegna":    "Italy",
    "fendi":                "Italy",
    "ferrari":              "Italy",
    "gianfranco-ferre":     "Italy",
    "giorgio-armani":       "Italy",
    "gucci":                "Italy",
    "krizia":               "Italy",
    "moschino":             "Italy",
    "prada":                "Italy",
    "replay":               "Italy",
    "roberto-cavalli":      "Italy",
    "salvatore-ferragamo":  "Italy",
    "trussardi":            "Italy",
    "valentino":            "Italy",
    "versace":              "Italy",
    "automobili-lamborghini": "Italy",
    "moncler":              "Italy",
    # British
    "alfred-dunhill":       "United Kingdom",
    "bentley":              "United Kingdom",
    "burberry":             "United Kingdom",
    "david-beckham":        "United Kingdom",
    "jimmy-choo":           "United Kingdom",
    "marks-spencer":        "United Kingdom",
    "paul-smith":           "United Kingdom",
    "stella-mccartney":     "United Kingdom",
    "ted-baker":            "United Kingdom",
    "alexander-mcqueen":    "United Kingdom",
    # American
    "abercrombie-fitch":    "United States",
    "aeropostale":          "United States",
    "american-eagle":       "United States",
    "anna-sui":             "United States",
    "ariana-grande":        "United States",
    "avon":                 "United States",
    "banana-republic":      "United States",
    "bath-body-works":      "United States",
    "beyonce":              "United States",
    "bill-blass":           "United States",
    "britney-spears":       "United States",
    "calvin-klein":         "United States",
    "carolina-herrera":     "United States",
    "coach":                "United States",
    "derek-lam-10-crosby":  "United States",
    "donna-karan":          "United States",
    "elizabeth-arden":      "United States",
    "elizabeth-taylor":     "United States",
    "ellen-tracy":          "United States",
    "estee-lauder":         "United States",
    "fossil":               "United States",
    "fred-hayman":          "United States",
    "fred-segal":           "United States",
    "gap":                  "United States",
    "guess":                "United States",
    "halston":              "United States",
    "jennifer-lopez":       "United States",
    "john-varvatos":        "United States",
    "juicy-couture":        "United States",
    "kate-spade":           "United States",
    "kenneth-cole":         "United States",
    "kkw-fragrance":        "United States",
    "la-mer":               "United States",
    "liz-claiborne":        "United States",
    "marc-jacobs":          "United States",
    "mary-kay":             "United States",
    "michael-kors":         "United States",
    "mustang":              "United States",
    "narciso-rodriguez":    "United States",
    "nautica":              "United States",
    "nicki-minaj":          "United States",
    "nine-west":            "United States",
    "oscar-de-la-renta":    "United States",
    "paris-hilton":         "United States",
    "perry-ellis":          "United States",
    "ralph-lauren":         "United States",
    "selena-gomez":         "United States",
    "sarah-jessica-parker": "United States",
    "tommy-bahama":         "United States",
    "tommy-hilfiger":       "United States",
    "tory-burch":           "United States",
    "trump":                "United States",
    "usher":                "United States",
    "vera-wang":            "United States",
    "vince-camuto":         "United States",
    "victoria-s-secret":    "United States",
    # German
    "adidas":               "Germany",
    "baldessarini":         "Germany",
    "bogner":               "Germany",
    "bugatti-fashion":      "Germany",
    "escada":               "Germany",
    "hugo-boss":            "Germany",
    "joop":                 "Germany",
    "montblanc":            "Germany",
    "puma":                 "Germany",
    # Spanish
    "adolfo-dominguez":     "Spain",
    "antonio-banderas":     "Spain",
    "antonio-puig":         "Spain",
    "desigual":             "Spain",
    "loewe":                "Spain",
    "mango":                "Spain",
    "massimo-dutti":        "Spain",
    "tous":                 "Spain",
    "zara":                 "Spain",
    # Swiss
    "chopard":              "Switzerland",
    "davidoff":             "Switzerland",
    # Swedish
    "h-m":                  "Sweden",
    # Japanese
    "issey-miyake":         "Japan",
    "shiseido":             "Japan",
    "yohji-yamamoto":       "Japan",
    # Dutch
    "viktor-rolf":          "Netherlands",
    # Canadian
    "dsquared2":            "Canada",
    "mac":                  "Canada",
    # Lebanese
    "elie-saab":            "Lebanon",
    # Brazilian
    "o-boticario":          "Brazil",
    # Australian
    "aesop":                "Australia",
    # Middle Eastern (non-clone)
    "ajmal":                "United Arab Emirates",
    "al-battash-classic":   "United Arab Emirates",
    "al-battash-concepts":  "United Arab Emirates",
    "al-battash-luxury":    "United Arab Emirates",
    "al-hunaidi":           "Kuwait",
    "al-shareef-oudh":      "Saudi Arabia",
    "arabian-oud":          "Saudi Arabia",
    "asgharali":            "Bahrain",
    "attar-al-has":         "United Arab Emirates",
    "banafa-for-oud":       "Saudi Arabia",
    "by-shaik":             "United Arab Emirates",
    "dkhoon-emirates":      "United Arab Emirates",
    "diwan":                "Saudi Arabia",
    "ghawali":              "Saudi Arabia",
    "hind-al-oud":          "United Arab Emirates",
    "maison-asrar":         "Saudi Arabia",
    "sahar-al-sharq-perfumes": "Saudi Arabia",
    "the-spirit-of-dubai":  "United Arab Emirates",
    "the-house-of-oud":     "Italy",
}
# Values: country name string, e.g. "France", "United States"

DEFAULT_TYPE = "designer"

# ── Output collector ──────────────────────────────────────────────────────────
_lines: list[str] = []

def log(line: str = "") -> None:
    print(line)
    _lines.append(line)

def save_log() -> None:
    with open(LOG_MD, "w", encoding="utf-8") as f:
        f.write("\n".join(_lines) + "\n")
    print(f"\n[saved] {LOG_MD.relative_to(ROOT)}")

# ── CSV loader (same pattern as Day 8) ────────────────────────────────────────
def load_csv(path: Path, sep: str = ",") -> tuple[pd.DataFrame, str]:
    """
    Load CSV with try/except.
    - On UnicodeDecodeError: retry with latin-1 and log the encoding finding.
    - On other parse errors: retry with on_bad_lines='warn', log bad lines.
    Returns (df, encoding_used).
    """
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

    # ── Attempt 2: Latin-1 ────────────────────────────────────────────────────
    try:
        df = _read("latin-1")
        log(f"  [NOTE] File is NOT utf-8 — loaded as latin-1  ← {path.name}")
        log(f"  Loaded {len(df):,} rows × {len(df.columns)} cols  [latin-1]")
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
        log(f"  [WARN] {len(captured)} bad-line warnings encountered")
    log(f"  Loaded {len(df):,} rows × {len(df.columns)} cols (errors skipped)  ← {path.name}")
    return df, "utf-8 (bad lines skipped)"

# ── URL helpers ───────────────────────────────────────────────────────────────
# Malformed name slug pattern: starts with hyphen then digits then .html
# e.g. "/-8801.html" → name segment is "-8801.html"
_MALFORMED_NAME_RE = re.compile(r"^-\d+\.html$")


def extract_brand_slug(url: str) -> str | None:
    """
    Parse brand slug from Fragrantica URL path segment.
    Expected format: /perfume/<brand-slug>/<name-slug>-<id>.html

    Returns lowercase slug, or None if URL is malformed.
    """
    if not isinstance(url, str):
        return None
    try:
        path = urlparse(url).path          # e.g. /perfume/Afnan/9am-70706.html
        parts = path.strip("/").split("/") # ['perfume', 'Afnan', '9am-70706.html']
    except Exception:
        return None

    # Expect exactly: ['perfume', '<brand>', '<name-id>.html']
    if len(parts) != 3:
        return None

    brand_part = parts[1]
    name_part  = parts[2]

    if not brand_part:
        return None

    # Drop rows where name segment is the malformed "/-NNNN.html" pattern
    if _MALFORMED_NAME_RE.match(name_part):
        return None

    return brand_part.lower()


def slug_to_display(slug: str) -> str:
    """Convert URL slug to Title Case display name. e.g. 'tom-ford' → 'Tom Ford'"""
    return slug.replace("-", " ").title()


# ── Main ──────────────────────────────────────────────────────────────────────
def main() -> None:
    log("# Day 9: Brand Extraction")
    log("=" * 72)

    # ── Step 1: Load files ────────────────────────────────────────────────────
    log("\n## Step 1 — Load source files")
    raw_df, _   = load_csv(RAW_CSV, sep=",")
    clean_df, _ = load_csv(CLEANED_CSV, sep=";")

    raw_start = len(raw_df)
    log(f"  raw rows:     {raw_start:,}")
    log(f"  cleaned rows: {len(clean_df):,}")

    # ── Step 2: Extract slugs + filter malformed URLs ─────────────────────────
    log("\n## Step 2 — Extract brand slugs, drop malformed URLs")

    raw_df["brand_slug"] = raw_df["url"].apply(extract_brand_slug)

    malformed_mask = raw_df["brand_slug"].isna()
    malformed_df   = raw_df[malformed_mask]
    n_malformed    = len(malformed_df)

    if n_malformed:
        log(f"  Malformed URLs dropped: {n_malformed}")
        log("  Samples:")
        for url in malformed_df["url"].head(10).tolist():
            log(f"    {url}")
    else:
        log("  No malformed URLs found.")

    raw_df = raw_df[~malformed_mask].copy()
    log(f"  Rows after drop: {len(raw_df):,}  (was {raw_start:,})")

    # ── Step 3: Build slug → display name map from cleaned file ───────────────
    log("\n## Step 3 — Build display name map from cleaned file")

    # cleaned Brand column has lowercase slugs (e.g. "xerjoff", "jean-paul-gaultier")
    clean_brands = clean_df["Brand"].dropna().str.strip().str.lower().unique()
    clean_map: dict[str, str] = {slug: slug_to_display(slug) for slug in clean_brands}
    log(f"  Unique brands in cleaned file: {len(clean_map):,}")

    # ── Step 4: Deduplicate slugs ─────────────────────────────────────────────
    log("\n## Step 4 — Deduplicate brand slugs")

    unique_slugs = sorted(raw_df["brand_slug"].dropna().unique())
    log(f"  Unique brand slugs: {len(unique_slugs):,}")

    # ── Step 5: Resolve display names ─────────────────────────────────────────
    log("\n## Step 5 — Resolve display names")

    names: list[str] = []
    from_clean = 0
    from_fallback = 0

    for slug in unique_slugs:
        if slug in clean_map:
            names.append(clean_map[slug])
            from_clean += 1
        else:
            names.append(slug_to_display(slug))
            from_fallback += 1

    log(f"  From cleaned file map: {from_clean:,}")
    log(f"  Slug fallback (Title Case): {from_fallback:,}")

    # ── Step 6: Apply type + country dicts ────────────────────────────────────
    log("\n## Step 6 — Apply BRAND_TYPES and BRAND_COUNTRIES")

    types     = [BRAND_TYPES.get(slug, DEFAULT_TYPE) for slug in unique_slugs]
    countries = [BRAND_COUNTRIES.get(slug) for slug in unique_slugs]

    typed_counts: dict[str, int] = {}
    for t in types:
        typed_counts[t] = typed_counts.get(t, 0) + 1
    for label, count in sorted(typed_counts.items()):
        log(f"  {label}: {count:,}")

    n_with_country = sum(1 for c in countries if c is not None)
    log(f"  Brands with country data: {n_with_country:,}")

    # ── Step 7: Generate UUIDs ────────────────────────────────────────────────
    log("\n## Step 7 — Generate UUID4 primary keys")

    ids = [str(uuid.uuid4()) for _ in unique_slugs]
    log(f"  Generated {len(ids):,} UUIDs")

    # ── Step 8: Build output DataFrame ────────────────────────────────────────
    log("\n## Step 8 — Build output DataFrame")

    brands_df = pd.DataFrame({
        "id":      ids,
        "name":    names,
        "slug":    unique_slugs,   # join key for Day 11 fragrance import
        "country": countries,
        "type":    types,
    })

    log(f"  Shape: {brands_df.shape[0]:,} rows × {brands_df.shape[1]} cols")
    log(f"  Columns: {list(brands_df.columns)}")

    # ── Step 9: Export ────────────────────────────────────────────────────────
    log("\n## Step 9 — Export")

    brands_df.to_csv(OUTPUT_CSV, index=False, encoding="utf-8")
    log(f"  Written: {OUTPUT_CSV.relative_to(ROOT)}")

    # ── Step 10: Summary ──────────────────────────────────────────────────────
    log("\n" + "=" * 72)
    log("## Summary")
    log(f"  Raw rows loaded:           {raw_start:,}")
    log(f"  Malformed URLs dropped:    {n_malformed}")
    log(f"  Unique brands extracted:   {len(unique_slugs):,}")
    log(f"    From cleaned file map:   {from_clean:,}")
    log(f"    Slug fallback:           {from_fallback:,}")
    log(f"  Type distribution:")
    for label, count in sorted(typed_counts.items()):
        log(f"    {label}: {count:,}")
    log(f"  Brands with country data:  {n_with_country:,}")
    log(f"  Output: {OUTPUT_CSV.relative_to(ROOT)}")
    log("=" * 72)

    save_log()


if __name__ == "__main__":
    main()
