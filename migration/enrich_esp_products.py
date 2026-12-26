"""Enrich all 163 ESP products with complete HTML page content & reference taxonomies."""
from __future__ import annotations

import concurrent.futures
import html as html_lib
import json
import re
import ssl
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "src" / "modules" / "products" / "data"
MIG = ROOT / "migration"

CTX = ssl.create_default_context()
CTX.check_hostname = False
CTX.verify_mode = ssl.CERT_NONE
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
BASE = "https://euroslotpars.com"


def fetch_bytes(url: str, timeout: int = 25) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=timeout, context=CTX) as r:
        return r.read()


def fetch_json(url: str):
    return json.loads(fetch_bytes(url).decode("utf-8", errors="replace"))


def fetch_all_tax(name: str) -> list[dict]:
    out = []
    for p in range(1, 5):
        try:
            batch = fetch_json(f"{BASE}/wp-json/wp/v2/{name}?per_page=100&page={p}")
        except Exception:
            break
        if not isinstance(batch, list) or not batch:
            break
        out.extend(batch)
        if len(batch) < 100:
            break
    return out


def clean(s: str) -> str:
    s = re.sub(r"<script\b[^>]*>.*?</script>", " ", s, flags=re.S | re.I)
    s = re.sub(r"<style\b[^>]*>.*?</style>", " ", s, flags=re.S | re.I)
    s = re.sub(r"<[^>]+>", " ", s)
    return re.sub(r"\s+", " ", html_lib.unescape(s)).strip()


def parse_html(raw: str) -> dict:
    m = re.search(r"<main\b[^>]*>(.*?)</main>", raw, re.S | re.I)
    body = m.group(1) if m else raw

    paragraphs = []
    for ph in re.findall(r"<p\b[^>]*>(.*?)</p>", body, re.S | re.I):
        t = clean(ph)
        if 30 <= len(t) <= 1000 and not any(k in t.lower() for k in ("copyright", "all rights reserved", "cookie", "privacy policy", "follow us", "euroslotpars.com")):
            if t not in paragraphs:
                paragraphs.append(t)

    specs = []
    for tbl in re.findall(r"<table\b[^>]*>(.*?)</table>", body, re.S | re.I):
        for tr in re.findall(r"<tr\b[^>]*>(.*?)</tr>", tbl, re.S | re.I):
            cells = [clean(c) for c in re.findall(r"<t[hd]\b[^>]*>(.*?)</t[hd]>", tr, re.S | re.I)]
            cells = [c for c in cells if c]
            if len(cells) >= 2 and cells[0].lower() not in ("parameter", "property", "specification"):
                specs.append({"group": "Technical Specifications", "label": cells[0][:120], "value": " | ".join(cells[1:])[:300]})

    features, applications = [], []
    for li in re.findall(r"<li\b[^>]*>(.*?)</li>", body, re.S | re.I):
        t = clean(li)
        if 10 <= len(t) <= 260 and not any(k in t.lower() for k in ("home", "contact us", "about us", "downloads", "privacy", "sitemap", "linkedin", "instagram", "menu")):
            if any(k in t.lower() for k in ("refiner", "petrochem", "gas", "oil", "water", "tower", "column", "reactor", "distill", "scrub", "absorp", "separat", "filtrat", "chemical", "power")):
                if t not in applications:
                    applications.append(t)
            elif t not in features:
                features.append(t)

    standards = sorted(set(re.findall(r"\b(?:ASME|API|ASTM|ISO|DIN|EN|NACE|TEMA)\s*[A-Z0-9.\-]{1,12}\b", body)))[:12]
    mats = []
    low = body.lower()
    for label, kw in [
        ("Stainless Steel 304 / 304L", "304"),
        ("Stainless Steel 316 / 316L", "316"),
        ("Carbon Steel", "carbon steel"),
        ("Duplex Stainless Steel", "duplex"),
        ("Super Duplex", "super duplex"),
        ("Inconel / Monel / Hastelloy", "hastelloy"),
        ("Titanium", "titanium"),
        ("Ceramic / Porcelain", "ceramic"),
        ("Polypropylene / PVDF / PTFE", "ptfe"),
    ]:
        if kw in low:
            mats.append(label)

    return {
        "paragraphs": paragraphs[:10],
        "specs": specs[:40],
        "features": features[:20],
        "applications": applications[:20],
        "standards": standards,
        "materials": mats,
    }


def main() -> None:
    disc = json.loads((MIG / "esp-wp-discovery.json").read_text(encoding="utf-8"))
    wp_prods = {p["slug"]: p for p in disc["cpts"].get("products", [])}
    prods = json.loads((DATA_DIR / "products.json").read_text(encoding="utf-8"))

    # Fetch exact reference taxonomies
    tax_fields = fetch_all_tax("product_field")
    tax_types = fetch_all_tax("product_type")
    tax_cats = fetch_all_tax("product_category")
    field_map = {t["id"]: {"id": t["slug"], "nameEn": html_lib.unescape(t["name"]), "nameFa": html_lib.unescape(t["name"])} for t in tax_fields}
    type_map = {t["id"]: {"id": t["slug"], "nameEn": html_lib.unescape(t["name"]), "nameFa": html_lib.unescape(t["name"])} for t in tax_types}
    cat_parent_map = {t["id"]: t.get("parent", 0) for t in tax_cats}
    cat_slug_map = {t["id"]: t["slug"] for t in tax_cats}

    (DATA_DIR / "taxonomies.json").write_text(
        json.dumps(
            {
                "fields": sorted(field_map.values(), key=lambda x: x["nameEn"]),
                "types": sorted(type_map.values(), key=lambda x: x["nameEn"]),
                "categories": [
                    {
                        "wpId": t["id"],
                        "slug": t["slug"],
                        "nameEn": html_lib.unescape(t["name"]),
                        "parentSlug": cat_slug_map.get(t.get("parent", 0)) if t.get("parent", 0) else None,
                    }
                    for t in tax_cats
                ],
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )

    print(f"Enriching {len(prods)} product detail pages from live HTML...")
    def fetch_one(p):
        url = p.get("originalUrl")
        if not url:
            return p["slug"], None
        try:
            return p["slug"], fetch_bytes(url, timeout=20).decode("utf-8", errors="replace")
        except Exception:
            return p["slug"], None

    html_map = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=10) as ex:
        for slug, raw in ex.map(fetch_one, prods):
            if raw:
                html_map[slug] = raw

    enriched = 0
    for p in prods:
        wp = wp_prods.get(p["slug"], {})
        p["fieldIds"] = [field_map[fid]["id"] for fid in (wp.get("product_field") or []) if fid in field_map]
        p["typeIds"] = [type_map[tid]["id"] for tid in (wp.get("product_type") or []) if tid in type_map]

        raw = html_map.get(p["slug"])
        if raw:
            parsed = parse_html(raw)
            if parsed["paragraphs"]:
                p["shortDescription"]["en"] = parsed["paragraphs"][0][:320]
                p["description"]["en"] = "\n\n".join(parsed["paragraphs"])
            if parsed["specs"]:
                p["specifications"] = parsed["specs"]
            if parsed["features"]:
                p["features"] = parsed["features"]
            if parsed["applications"]:
                p["applications"] = parsed["applications"]
            if parsed["standards"]:
                p["standards"] = parsed["standards"]
            if parsed["materials"]:
                p["materials"] = parsed["materials"]
            enriched += 1

    (DATA_DIR / "products.json").write_text(json.dumps(prods, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Done! Enriched {enriched}/{len(prods)} products. Taxonomies: {len(field_map)} fields, {len(type_map)} types, {len(tax_cats)} categories.")


if __name__ == "__main__":
    main()
