"""Discover all product pages, categories, PDFs, and images from https://euroslotpars.com/."""
from __future__ import annotations
import json, re, ssl, urllib.request
from datetime import datetime, timezone
from pathlib import Path

CTX = ssl.create_default_context()
CTX.check_hostname = False
CTX.verify_mode = ssl.CERT_NONE
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
BASE = "https://euroslotpars.com"
OUT = Path(__file__).resolve().parents[1]
OUT.mkdir(parents=True, exist_ok=True)


def fetch_bytes(url: str, timeout: int = 25) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=timeout, context=CTX) as r:
        return r.read()


def fetch_json(url: str):
    return json.loads(fetch_bytes(url).decode("utf-8", errors="replace"))


def fetch_all(endpoint: str, max_pages: int = 10) -> list[dict]:
    items = []
    for page in range(1, max_pages + 1):
        sep = "&" if "?" in endpoint else "?"
        url = f"{BASE}/wp-json/wp/v2/{endpoint}{sep}per_page=100&page={page}"
        try:
            batch = fetch_json(url)
        except Exception as e:
            if "400" in str(e) or "404" in str(e):
                break
            print(f"  WARN {url}: {e}")
            break
        if not isinstance(batch, list) or not batch:
            break
        items.extend(batch)
        if len(batch) < 100:
            break
    return items


def main() -> None:
    types = fetch_json(f"{BASE}/wp-json/wp/v2/types")
    tax = fetch_json(f"{BASE}/wp-json/wp/v2/taxonomies")
    print("Types:", list(types.keys()))
    print("Taxonomies:", list(tax.keys()))

    sm_idx = fetch_bytes(f"{BASE}/sitemap_index.xml").decode("utf-8", errors="replace")
    sitemaps = re.findall(r"<loc>(.*?)</loc>", sm_idx)
    print("Sitemaps:", sitemaps)

    pages = fetch_all("pages")
    print(f"Pages: {len(pages)}")
    prod_pages = []
    for p in pages:
        link = p.get("link", "")
        title = p.get("title", {}).get("rendered", "")
        if any(k in (link + " " + title).lower() for k in ("product", "internal", "packing", "tray", "distributor", "mist", "coalescer", "screen", "reactor", "separation", "filter", "strainer", "mixer", "download", "catalog")):
            prod_pages.append(p)
            print(f"  PAGE {p['id']:>5}: {p['slug']:<42} | {link} | {title}")

    cpts = {}
    for tk, ti in types.items():
        if tk in ("post", "page", "attachment", "nav_menu_item", "wp_block", "wp_template", "wp_template_part", "wp_navigation", "wp_global_styles", "wp_font_family", "wp_font_face"):
            continue
        rb = ti.get("rest_base")
        if rb and any(k in (tk + " " + rb).lower() for k in ("prod", "item", "doc", "port", "cat", "proj")):
            res = fetch_all(rb, max_pages=5)
            cpts[tk] = res
            print(f"  CPT {tk} ({rb}): {len(res)}")

    # Fetch PDF media only (plus first 2 pages of images for count check)
    pdfs = fetch_all("media?mime_type=application/pdf", max_pages=10)
    print(f"PDF media: {len(pdfs)}")
    for m in pdfs[:40]:
        print(f"  PDF {m['id']:>5}: {m.get('source_url')} | {m.get('title',{}).get('rendered','')}")

    dump = {
        "discovered_at": datetime.now(timezone.utc).isoformat(),
        "types": list(types.keys()),
        "taxonomies": list(tax.keys()),
        "sitemaps": sitemaps,
        "product_pages": prod_pages,
        "all_pages_summary": [{"id": p["id"], "slug": p["slug"], "link": p.get("link"), "title": p.get("title",{}).get("rendered","")} for p in pages],
        "cpts": {k: v for k, v in cpts.items()},
        "pdfs": pdfs,
    }
    (OUT / "esp-wp-discovery.json").write_text(json.dumps(dump, ensure_ascii=False, indent=2), encoding="utf-8")
    print("Saved:", OUT / "esp-wp-discovery.json")


if __name__ == "__main__":
    main()
