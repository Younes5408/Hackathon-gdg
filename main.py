from __future__ import annotations

import json
import math
import re
import sqlite3
import sys
import unicodedata
import urllib.parse
import urllib.request
from difflib import SequenceMatcher
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "morocco_products.db"

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

# Coordinates (lat, lon) for all 30 Moroccan market zones in the database
LOCATION_COORDS: dict[str, tuple[float, float]] = {
    "Casablanca - Derb Omar": (33.5919, -7.6105),
    "Casablanca - Old Medina": (33.5992, -7.6177),
    "Casablanca - Habous": (33.5786, -7.6061),
    "Casablanca - Maarif": (33.5809, -7.6384),
    "Casablanca - Ain Diab / Anfa": (33.5928, -7.6746),
    "Marrakech - Bab Doukkala": (31.6331, -7.9977),
    "Marrakech - Ensemble Artisanal": (31.6285, -7.9963),
    "Marrakech - Jemaa el-Fna / Medina Souks": (31.6258, -7.9891),
    "Marrakech - Gueliz": (31.6346, -8.0104),
    "Marrakech - Palmeraie / Hivernage": (31.6195, -8.0135),
    "Fes - Ain Nokbi Artisan Quarter": (34.0630, -4.9590),
    "Fes - Fes el-Bali Medina": (34.0645, -4.9742),
    "Fes - Ville Nouvelle": (34.0331, -5.0003),
    "Rabat - Old Medina (Rue Souika)": (34.0256, -6.8358),
    "Rabat - Agdal": (33.9981, -6.8475),
    "Rabat - Hay Riad": (33.9615, -6.8695),
    "Sale - Oulja Pottery Complex": (34.0355, -6.7945),
    "Tangier - Grand Socco / Medina": (35.7836, -5.8128),
    "Tangier - Marshan / Malabata": (35.7865, -5.8240),
    "Safi - Colline des Potiers": (32.2994, -9.2372),
    "Essaouira - Medina Souk": (31.5125, -9.7700),
    "Chefchaouen - Medina": (35.1688, -5.2636),
    "Agadir - Souk El Had": (30.4126, -9.5855),
    "Agadir - Marina / Tourist Zone": (30.4256, -9.6114),
    "Taroudant - Souk": (30.4703, -8.8769),
    "Tiznit - Silver Souk": (29.6974, -9.7316),
    "Ouarzazate / Taznakht - Cooperative": (30.9189, -6.8934),
    "Meknes - Lahdim Medina": (33.8935, -5.5647),
    "Tetouan - Medina": (35.5711, -5.3676),
    "Oujda - Medina Souk": (34.6814, -1.9086),
}

CITY_ALIASES = {
    "marrakesh": "marrakech",
    "fez": "fes",
    "tangiers": "tangier",
    "tanger": "tangier",
    "dar el beida": "casablanca",
    "casa": "casablanca",
    "sale": "sale",
}


ARABIZI_MAP = {"9": "q", "7": "h", "3": "a"}


def normalize(text: str) -> str:
    """Lowercase, strip accents, convert Arabizi (9->q, 7->h, 3->a), and normalize city aliases."""
    nfkd = unicodedata.normalize("NFKD", text)
    ascii_text = "".join(ch for ch in nfkd if not unicodedata.combining(ch))
    cleaned = re.sub(r"[^a-z0-9\s]", " ", ascii_text.lower()).strip()
    cleaned = re.sub(
        r"(?<=[a-z])[973]|[973](?=[a-z])",
        lambda m: ARABIZI_MAP[m.group(0)],
        cleaned,
    )
    for alias, canonical in CITY_ALIASES.items():
        cleaned = re.sub(rf"\b{alias}\b", canonical, cleaned)
    return re.sub(r"\s+", " ", cleaned)


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def fetch_url_details(url: str) -> tuple[str, tuple[float, float] | None, str | None]:
    """
    Follow redirects (Google Maps, Apple Maps, short links) and extract
    (final_url, coords, page_place_title) from the URL or HTML metadata.
    """
    coords = extract_coords_from_url(url)
    if coords:
        return url, coords, extract_place_text_from_url(url)

    try:
        req = urllib.request.Request(
            url,
            headers={"User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)"},
        )
        with urllib.request.urlopen(req, timeout=12) as resp:
            final_url = resp.geturl()
            html = resp.read(131072).decode("utf-8", errors="replace")
    except Exception:
        return url, None, extract_place_text_from_url(url)

    coords = extract_coords_from_url(final_url)
    if not coords:
        # Apple Maps & OpenGraph meta tags
        lat_m = re.search(
            r'(?:place:location:latitude|og:latitude)["\']\s+content=["\'](-?\d+\.\d+)["\']',
            html,
            re.IGNORECASE,
        )
        lon_m = re.search(
            r'(?:place:location:longitude|og:longitude)["\']\s+content=["\'](-?\d+\.\d+)["\']',
            html,
            re.IGNORECASE,
        )
        if lat_m and lon_m:
            coords = (float(lat_m.group(1)), float(lon_m.group(1)))

    if not coords:
        # Static map / embedded coordinate links in Google/Apple HTML
        center_m = re.search(
            r"(?:center|ll)=(-?\d+\.\d+)(?:,|%2C)(-?\d+\.\d+)",
            html,
            re.IGNORECASE,
        )
        if center_m:
            coords = (float(center_m.group(1)), float(center_m.group(2)))

    place_text = extract_place_text_from_url(final_url)
    if not place_text:
        og_title = re.search(
            r'property=["\']og:title["\']\s+content=["\']([^"\']+)["\']',
            html,
            re.IGNORECASE,
        )
        if og_title:
            place_text = og_title.group(1).strip()

    return final_url, coords, place_text


def extract_coords_from_url(url: str) -> tuple[float, float] | None:
    """Extract (lat, lon) from Google Maps, OpenStreetMap, or raw coordinate strings."""
    # Exact pin coordinates in Google Maps (!3dLAT!4dLON)
    m = re.search(r"!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)", url)
    if m:
        return float(m.group(1)), float(m.group(2))

    # Camera / center coordinates (@LAT,LON)
    m = re.search(r"@(-?\d+\.\d+),(-?\d+\.\d+)", url)
    if m:
        return float(m.group(1)), float(m.group(2))

    # Query params (?q=LAT,LON or ?query=LAT,LON or ?ll=LAT,LON)
    m = re.search(r"[?&](?:q|query|ll)=(-?\d+\.\d+)(?:,|%2C|\s)+(-?\d+\.\d+)", url)
    if m:
        return float(m.group(1)), float(m.group(2))

    # OpenStreetMap (#map=zoom/LAT/LON)
    m = re.search(r"#map=\d+/(-?\d+\.\d+)/(-?\d+\.\d+)", url)
    if m:
        return float(m.group(1)), float(m.group(2))

    # Raw coordinates pasted directly (e.g. "33.5809, -7.6384")
    m = re.match(r"^\s*(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)\s*$", url)
    if m:
        return float(m.group(1)), float(m.group(2))

    return None


def extract_place_text_from_url(url: str) -> str | None:
    """Extract place/street name embedded in /maps/place/<text>/ or ?q=<text>."""
    m = re.search(r"/maps/place/([^/@?]+)", url)
    if m:
        return urllib.parse.unquote_plus(m.group(1)).strip()

    parsed = urllib.parse.urlparse(url)
    params = urllib.parse.parse_qs(parsed.query)
    for key in ("q", "query"):
        if key in params and params[key]:
            val = params[key][0].strip()
            if not re.match(r"^-?\d+\.\d+\s*,\s*-?\d+\.\d+$", val):
                return val
    return None


def reverse_geocode_nominatim(lat: float, lon: float) -> dict[str, str]:
    """Resolve coordinates into city, neighborhood, and street via OpenStreetMap Nominatim."""
    api_url = (
        f"https://nominatim.openstreetmap.org/reverse?"
        f"format=jsonv2&lat={lat}&lon={lon}&addressdetails=1&accept-language=en"
    )
    req = urllib.request.Request(
        api_url,
        headers={"User-Agent": "MoroccanPriceFinder/1.0 (hackathon-project)"},
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        data = json.loads(resp.read().decode("utf-8"))

    addr = data.get("address", {})
    city = (
        addr.get("city")
        or addr.get("town")
        or addr.get("village")
        or addr.get("municipality")
        or addr.get("state")
        or ""
    )
    neighborhood = (
        addr.get("suburb")
        or addr.get("neighbourhood")
        or addr.get("quarter")
        or addr.get("city_district")
        or addr.get("borough")
        or ""
    )
    street = (
        addr.get("road")
        or addr.get("pedestrian")
        or addr.get("footway")
        or addr.get("residential")
        or addr.get("street")
        or ""
    )
    return {
        "city": city,
        "neighborhood": neighborhood,
        "street": street,
        "display_name": data.get("display_name", ""),
    }


def forward_geocode_nominatim(place_text: str) -> tuple[float, float, dict[str, str]] | None:
    """Resolve place text (from /place/<name> without coords) to coords & address."""
    q = urllib.parse.quote(f"{place_text}, Morocco" if "morocco" not in place_text.lower() else place_text)
    api_url = (
        f"https://nominatim.openstreetmap.org/search?"
        f"format=jsonv2&q={q}&addressdetails=1&limit=1&accept-language=en"
    )
    req = urllib.request.Request(
        api_url,
        headers={"User-Agent": "MoroccanPriceFinder/1.0 (hackathon-project)"},
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        results = json.loads(resp.read().decode("utf-8"))
    if not results:
        return None
    top = results[0]
    lat, lon = float(top["lat"]), float(top["lon"])
    addr = top.get("address", {})
    info = {
        "city": addr.get("city") or addr.get("town") or addr.get("village") or "",
        "neighborhood": addr.get("suburb") or addr.get("neighbourhood") or addr.get("quarter") or "",
        "street": addr.get("road") or addr.get("pedestrian") or "",
        "display_name": top.get("display_name", ""),
    }
    return lat, lon, info


def token_match_score(query: str, target: str) -> float:
    q_tokens = normalize(query).split()
    t_tokens = normalize(target).split()
    if not q_tokens or not t_tokens:
        return 0.0
    scores = [
        max(1.0 if qt == tt else SequenceMatcher(None, qt, tt).ratio() for tt in t_tokens)
        for qt in q_tokens
    ]
    return sum(scores) / len(scores)


def resolve_location(user_location_input: str) -> dict:
    """
    Accept a Google/Apple Maps link, coordinates, or plain text location.
    Returns city, street, neighborhood, and the matched DB location zone.
    """
    raw = user_location_input.strip()
    is_url = raw.lower().startswith(("http://", "https://", "www."))
    if is_url:
        if raw.lower().startswith("www."):
            raw = "https://" + raw
        _, coords, place_text = fetch_url_details(raw)
    else:
        coords = extract_coords_from_url(raw)
        place_text = None

    geo_info = {"city": "", "neighborhood": "", "street": "", "display_name": ""}

    if coords:
        try:
            geo_info = reverse_geocode_nominatim(coords[0], coords[1])
        except Exception:
            pass
    elif place_text:
        try:
            fwd = forward_geocode_nominatim(place_text)
            if fwd:
                coords = (fwd[0], fwd[1])
                geo_info = fwd[2]
        except Exception:
            pass

    # Build text search string from resolved address or raw input
    text_candidates = " ".join(
        p for p in [geo_info["neighborhood"], geo_info["city"], geo_info["street"], place_text or ""] if p
    ).strip() or raw

    db_locations = list(LOCATION_COORDS.keys())

    # 1. If coordinates exist, find the nearest market zone via Haversine
    nearest_loc = None
    nearest_km = None
    if coords:
        nearest_loc, nearest_km = min(
            ((loc, haversine_km(coords[0], coords[1], lat, lon)) for loc, (lat, lon) in LOCATION_COORDS.items()),
            key=lambda item: item[1],
        )

    # 2. Check explicit text match against neighborhood/city names
    generic_words = {"medina", "souk", "souks", "old", "zone", "quarter", "cooperative", "artisan"}
    text_norm = normalize(text_candidates)
    best_text_loc = None
    best_text_score = 0.0
    for loc in db_locations:
        loc_parts = loc.split(" - ", 1)
        city_part = normalize(loc_parts[0])
        zone_part = normalize(loc_parts[1]) if len(loc_parts) > 1 else ""

        score = token_match_score(text_candidates, loc)
        city_matches = any(cw in text_norm for cw in city_part.split() if len(cw) > 2)
        distinctive_zone_words = [
            w for w in zone_part.split() if len(w) > 3 and w not in generic_words
        ]
        if city_matches and any(w in text_norm for w in distinctive_zone_words):
            score = max(score, 0.92)
        elif city_matches:
            score = max(score, 0.80)

        if score > best_text_score:
            best_text_score = score
            best_text_loc = loc

    # Decision: Prefer coordinates when available; only override with text match if nearby (<25 km)
    if coords and nearest_loc is not None and nearest_km is not None:
        if best_text_score >= 0.90 and best_text_loc:
            t_lat, t_lon = LOCATION_COORDS[best_text_loc]
            if haversine_km(coords[0], coords[1], t_lat, t_lon) <= 25.0:
                matched_db_location = best_text_loc
            else:
                matched_db_location = nearest_loc
        else:
            matched_db_location = nearest_loc
        m_lat, m_lon = LOCATION_COORDS[matched_db_location]
        nearest_km = haversine_km(coords[0], coords[1], m_lat, m_lon)
    elif best_text_score >= 0.65 and best_text_loc:
        matched_db_location = best_text_loc
    else:
        matched_db_location = None

    return {
        "input": raw,
        "coords": coords,
        "city": geo_info["city"] or (matched_db_location.split(" - ")[0] if matched_db_location else "Unknown"),
        "neighborhood": geo_info["neighborhood"] or (
            matched_db_location.split(" - ")[1] if matched_db_location and " - " in matched_db_location else ""
        ),
        "street": geo_info["street"] or place_text or "N/A",
        "nearest_km": round(nearest_km, 2) if nearest_km is not None else None,
        "matched_db_location": matched_db_location,
    }


def score_product_name(query: str, target: str, threshold: float = 0.74) -> float:
    """Score how well `query` matches `target`, preferring primary (first-2) product words."""
    q_tokens = normalize(query).split()
    t_tokens = normalize(target).split()
    if not q_tokens or not t_tokens:
        return 0.0

    word_scores = []
    for qt in q_tokens:
        best_score = 0.0
        for idx, tt in enumerate(t_tokens):
            s = 1.0 if qt == tt else SequenceMatcher(None, qt, tt).ratio()
            if idx == 0 and s >= threshold:
                s += 0.08
            elif idx == 1 and s >= threshold:
                s += 0.04
            if s > best_score:
                best_score = s
        word_scores.append(best_score)

    if min(word_scores) < threshold:
        return 0.0
    return sum(word_scores) / len(word_scores)


def percentile(sorted_vals: list[int | float], p: float) -> float:
    if len(sorted_vals) == 1:
        return float(sorted_vals[0])
    idx = (len(sorted_vals) - 1) * p
    lo = int(idx)
    hi = min(lo + 1, len(sorted_vals) - 1)
    frac = idx - lo
    return sorted_vals[lo] + (sorted_vals[hi] - sorted_vals[lo]) * frac


def round_dh(value: float) -> int:
    if value < 15:
        return max(1, int(round(value)))
    if value < 100:
        return max(5, int(round(value / 5) * 5))
    if value < 1000:
        return int(round(value / 10) * 10)
    return int(round(value / 50) * 50)


def ensure_database() -> None:
    if not DB_PATH.exists():
        import csv
        csv_path = BASE_DIR / "moroccan_products_prices.csv"
        if not csv_path.exists():
            raise FileNotFoundError(f"Missing both {DB_PATH} and {csv_path}")
        with csv_path.open("r", encoding="utf-8", newline="") as f:
            rows = [
                (r["product_name"], r["location"], int(r["min_price"]), int(r["max_price"]))
                for r in csv.DictReader(f)
            ]
        conn = sqlite3.connect(DB_PATH)
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS products (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                product_name TEXT NOT NULL,
                location TEXT NOT NULL,
                min_price INTEGER NOT NULL,
                max_price INTEGER NOT NULL
            )
            """
        )
        conn.executemany(
            "INSERT INTO products (product_name, location, min_price, max_price) VALUES (?, ?, ?, ?)",
            rows,
        )
        conn.execute("CREATE INDEX IF NOT EXISTS idx_product_name ON products(product_name)")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_location ON products(location)")
        conn.commit()
        conn.close()


def estimate_price(product_query: str, location_input: str | None = None, threshold: float = 0.74) -> dict:
    ensure_database()
    loc_info = resolve_location(location_input) if location_input else None
    used_national_fallback = bool(location_input and (not loc_info or not loc_info["matched_db_location"]))

    conn = sqlite3.connect(DB_PATH)
    if loc_info and loc_info["matched_db_location"]:
        rows = conn.execute(
            "SELECT product_name, location, min_price, max_price FROM products WHERE location = ?",
            (loc_info["matched_db_location"],),
        ).fetchall()
    else:
        rows = conn.execute(
            "SELECT product_name, location, min_price, max_price FROM products"
        ).fetchall()
    conn.close()

    scored_rows = []
    for prod_name, loc, min_p, max_p in rows:
        s = score_product_name(product_query, prod_name, threshold=threshold)
        if s >= threshold:
            scored_rows.append((s, prod_name, loc, min_p, max_p))

    # If the selected zone has no entry for this product, use the national catalog.
    if not scored_rows and location_input and loc_info and loc_info["matched_db_location"]:
        conn = sqlite3.connect(DB_PATH)
        rows = conn.execute(
            "SELECT product_name, location, min_price, max_price FROM products"
        ).fetchall()
        conn.close()
        for prod_name, loc, min_p, max_p in rows:
            s = score_product_name(product_query, prod_name, threshold=threshold)
            if s >= threshold:
                scored_rows.append((s, prod_name, loc, min_p, max_p))
        used_national_fallback = bool(scored_rows)

    if not scored_rows:
        return {"error": f"No product found matching '{product_query}'."}

    top_score = max(r[0] for r in scored_rows)
    margin = 0.06 if top_score >= 0.88 else 0.10
    filtered = [r for r in scored_rows if r[0] >= max(threshold, top_score - margin)]

    # Sort by midpoint and pick the central typical tier(s) so cheap/VIP outliers don't stretch the range
    sorted_by_mid = sorted(filtered, key=lambda r: (r[3] + r[4]) / 2.0)
    n = len(sorted_by_mid)
    if n == 1:
        central = sorted_by_mid
    elif location_input and not used_national_fallback:
        central = sorted_by_mid[(n - 1) // 2 : n // 2 + 1]
    else:
        pad = max(1, n // 10)
        central = sorted_by_mid[max(0, n // 2 - pad) : min(n, n // 2 + pad + 1)]

    low = round_dh(sum(r[3] for r in central) / len(central))
    high = round_dh(sum(r[4] for r in central) / len(central))
    if high <= low:
        high = low + (2 if low < 15 else (10 if low < 200 else 50))
    avg_price = round_dh((low + high) / 2.0)

    return {
        "product_query": product_query,
        "matched_products": sorted({r[1] for r in central}),
        "all_variants_count": len({r[1] for r in filtered}),
        "city": loc_info["city"] if loc_info and not used_national_fallback else "All Morocco",
        "neighborhood": loc_info["neighborhood"] if loc_info and not used_national_fallback else "",
        "street": loc_info["street"] if loc_info and not used_national_fallback else "N/A",
        "market_zone": "All Morocco (default estimate)" if used_national_fallback else (loc_info["matched_db_location"] if loc_info else "All Morocco"),
        "used_national_fallback": used_national_fallback,
        "distance_km": loc_info["nearest_km"] if loc_info else None,
        "price_range": f"{low}DH - {high}DH",
        "average_price": f"{avg_price}DH",
        "min_price": low,
        "max_price": high,
        "avg_price": avg_price,
    }


def print_result(res: dict) -> None:
    if "error" in res:
        print(f"\n[!] {res['error']}\n")
        return

    print("\n" + "=" * 60)
    print(f"Product Query  : {res['product_query']}")
    print(f"Matched Item(s): {', '.join(res['matched_products'][:3])}")
    print(f"City           : {res['city']}")
    if res["neighborhood"]:
        print(f"Neighborhood   : {res['neighborhood']}")
    print(f"Street / Place : {res['street']}")
    dist = f" ({res['distance_km']} km away)" if res["distance_km"] is not None else ""
    print(f"Market Zone    : {res['market_zone']}{dist}")
    print("-" * 60)
    print(f"Expected Range : {res['price_range']}")
    print(f"Average Price  : {res['average_price']}")
    print("=" * 60 + "\n")


if __name__ == "__main__":
    if len(sys.argv) >= 2 and sys.argv[1] == "--json":
        if len(sys.argv) < 3:
            print(json.dumps({"error": "A product name is required."}, ensure_ascii=False))
        else:
            product_arg = sys.argv[2]
            location_arg = sys.argv[3] if len(sys.argv) >= 4 else None
            print(json.dumps(estimate_price(product_arg, location_arg), ensure_ascii=False))
        sys.exit(0)

    if len(sys.argv) >= 2:
        product_arg = sys.argv[1]
        location_arg = sys.argv[2] if len(sys.argv) >= 3 else None
        print_result(estimate_price(product_arg, location_arg))
    else:
        print("Moroccan Product Price Finder (type 'exit' to quit)")
        while True:
            product = input("Enter product name (e.g. jelaba, berad, zarbiya): ").strip()
            if product.lower() in {"exit", "quit", "q"}:
                break
            if not product:
                continue
            location = input("Paste Google Maps link (or city/neighborhood, Enter for all): ").strip()
            print_result(estimate_price(product, location or None))
