"""Complete Resumable Migration Pipeline for Euroslot Pars (ESP) Product Catalog.

Source: https://euroslotpars.com/ (WP REST API)
Storage (Rule 32 compliant — ZERO media inside Git repo):
  - Images: D:\\ESP_DATA\\live\\uploads\\products\\{slug}\\...
  - PDFs:   D:\\ESP_DATA\\live\\uploads\\docs\\esp-products\\...
  - Structured data: src/modules/products/data/{categories,products,documents}.json
  - Manifest & report: migration/{source-manifest,migration-report}.json
"""
from __future__ import annotations

import concurrent.futures
import html as html_lib
import json
import re
import ssl
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MIGRATION = ROOT / "migration"
DATA_OUT = ROOT / "src" / "modules" / "products" / "data"
DATA_OUT.mkdir(parents=True, exist_ok=True)

UPLOADS_ROOT = Path("D:/ESP_DATA/live/uploads")
PROD_IMG_ROOT = UPLOADS_ROOT / "products"
PROD_DOC_ROOT = UPLOADS_ROOT / "docs" / "esp-products"
PROD_IMG_ROOT.mkdir(parents=True, exist_ok=True)
PROD_DOC_ROOT.mkdir(parents=True, exist_ok=True)

CTX = ssl.create_default_context()
CTX.check_hostname = False
CTX.verify_mode = ssl.CERT_NONE
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
BASE = "https://euroslotpars.com"


def fetch_bytes(url: str, timeout: int = 30) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "*/*"})
    with urllib.request.urlopen(req, timeout=timeout, context=CTX) as r:
        return r.read()


def fetch_json(url: str):
    return json.loads(fetch_bytes(url).decode("utf-8", errors="replace"))


def fetch_all_tax(tax_name: str) -> list[dict]:
    items = []
    for p in range(1, 5):
        try:
            batch = fetch_json(f"{BASE}/wp-json/wp/v2/{tax_name}?per_page=100&page={p}")
        except Exception:
            break
        if not isinstance(batch, list) or not batch:
            break
        items.extend(batch)
        if len(batch) < 100:
            break
    return items


def clean_text(s: str) -> str:
    s = re.sub(r"<script\b[^>]*>.*?</script>", " ", s, flags=re.S | re.I)
    s = re.sub(r"<style\b[^>]*>.*?</style>", " ", s, flags=re.S | re.I)
    s = re.sub(r"<[^>]+>", " ", s)
    s = html_lib.unescape(s)
    return re.sub(r"\s+", " ", s).strip()


def slugify(text: str) -> str:
    return re.sub(r"[^a-zA-Z0-9]+", "-", text.lower()).strip("-") or "item"


def infer_code(slug: str, title: str) -> str:
    parts = [p for p in re.split(r"[^a-zA-Z0-9]+", slug.upper()) if p and p not in ("TYPE", "AND", "WITH", "FOR", "OF", "THE")]
    return "ESP-" + "-".join(parts[:3])[:18]


CAT_FA = {
    "column-internals": "اینترنال‌های برج",
    "mass-transfer-internals": "اینترنال‌های انتقال جرم",
    "reactor-internals": "اینترنال‌های راکتور",
    "separation": "تجهیزات جداسازی",
    "separation-internals": "اینترنال‌های جداسازی",
    "filtration": "فیلتراسیون",
    "sand-control": "اسکرین‌های کنترل شن و فیلتراسیون",
    "sand-control-screens": "اسکرین‌های کنترل شن",
    "special-items": "تجهیزات خاص",
    "processing-package": "پکیج‌های فرآیندی",
    "miscellaneous": "سایر تجهیزات",
    "other": "متفرقه",
    "water-well": "فیلترهای چاه آب",
    "well-screen": "اسکرین چاه",
    "heat-exchanger": "مبدل حرارتی",
}


def main() -> None:
    now_iso = datetime.now(timezone.utc).isoformat()
    disc = json.loads((MIGRATION / "esp-wp-discovery.json").read_text(encoding="utf-8"))

    print("1) Fetching product taxonomies...")
    cats_raw = fetch_all_tax("product_category")
    types_raw = fetch_all_tax("product_type")
    fields_raw = fetch_all_tax("product_field")
    cat_by_id = {c["id"]: c for c in cats_raw}
    print(f"   categories={len(cats_raw)}, types={len(types_raw)}, fields={len(fields_raw)}")

    # Build top-level categories list
    categories = []
    for idx, c in enumerate(cats_raw, 1):
        slug = c["slug"]
        en_name = html_lib.unescape(c["name"]).strip()
        fa_name = CAT_FA.get(slug, en_name)
        categories.append({
            "id": slug,
            "wpId": c["id"],
            "slug": slug,
            "nameEn": en_name,
            "nameFa": fa_name,
            "descriptionEn": html_lib.unescape(c.get("description") or "").strip(),
            "descriptionFa": "",
            "order": idx,
        })

    wp_products = disc["cpts"].get("products", [])
    wp_pdfs = disc.get("pdfs", [])
    print(f"2) Processing {len(wp_products)} products...")

    # Fetch featured media URLs in batch
    feat_ids = sorted({int(p["featured_media"]) for p in wp_products if p.get("featured_media")})
    media_map: dict[int, dict] = {}
    for i in range(0, len(feat_ids), 50):
        chunk = ",".join(str(x) for x in feat_ids[i : i + 50])
        try:
            for m in fetch_json(f"{BASE}/wp-json/wp/v2/media?include={chunk}&per_page=100"):
                media_map[m["id"]] = m
        except Exception as e:
            print("   WARN media batch:", e)
    print(f"   Resolved {len(media_map)}/{len(feat_ids)} featured media records")

    # Build products + image jobs
    products = []
    img_jobs = []
    manifest = []

    for p in wp_products:
        slug = p["slug"]
        title = html_lib.unescape(p.get("title", {}).get("rendered", slug)).strip()
        cids = p.get("product_category") or []
        cat_obj = cat_by_id.get(cids[0]) if cids else None
        cat_slug = cat_obj["slug"] if cat_obj else "general"
        code = infer_code(slug, title)

        yoast_desc = html_lib.unescape(p.get("yoast_head_json", {}).get("description") or "").strip()
        raw_content = clean_text(p.get("content", {}).get("rendered") or "")
        short_desc = yoast_desc or (raw_content[:260] if raw_content else f"{title} engineered and manufactured by Euroslot Pars (ESP).")
        full_desc = raw_content if len(raw_content) > 40 else short_desc

        images = []
        fid = p.get("featured_media")
        if fid and fid in media_map:
            m = media_map[fid]
            src_url = m.get("source_url") or ""
            if src_url:
                ext = Path(urllib.parse.urlparse(src_url).path).suffix.lower() or ".webp"
                if ext not in (".png", ".jpg", ".jpeg", ".webp", ".svg"):
                    ext = ".webp"
                local_rel = f"/products/{slug}/main{ext}"
                dest = PROD_IMG_ROOT / slug / f"main{ext}"
                img_jobs.append((src_url, local_rel, dest))
                images.append({
                    "id": f"wp-media-{fid}",
                    "src": local_rel,
                    "alt": m.get("alt_text") or title,
                    "originalUrl": src_url,
                })

        prod_rec = {
            "id": slug,
            "wpId": p["id"],
            "slug": slug,
            "code": code,
            "categoryId": cat_slug,
            "name": {"en": title, "fa": title},
            "shortDescription": {"en": short_desc[:320], "fa": ""},
            "description": {"en": full_desc[:2000], "fa": ""},
            "features": [],
            "specifications": [],
            "materials": [],
            "standards": [],
            "applications": [],
            "cardImage": images[0]["src"] if images else None,
            "heroImage": images[0]["src"] if images else None,
            "cardImageId": images[0]["id"] if images else None,
            "heroImageId": images[0]["id"] if images else None,
            "carouselImageIds": [images[0]["id"]] if images else [],
            "images": images,
            "documentIds": [],
            "relatedProductIds": [],
            "originalUrl": p.get("link", ""),
            "status": "published",
        }
        products.append(prod_rec)
        manifest.append({
            "sourceUrl": p.get("link", ""),
            "resourceType": "product",
            "productTitle": title,
            "productCode": code,
            "category": cat_slug,
            "discoverySource": "wp-rest-api",
            "crawlStatus": "ok",
            "extractionStatus": "extracted",
            "imageDiscoveryStatus": "found" if images else "none",
            "documentDiscoveryStatus": "pending",
        })

    # Link related products in same category
    by_cat: dict[str, list[str]] = {}
    for p in products:
        by_cat.setdefault(p["categoryId"], []).append(p["id"])
    for p in products:
        p["relatedProductIds"] = [r for r in by_cat.get(p["categoryId"], []) if r != p["id"]][:4]

    # Download product images into D:\ESP_DATA\live\uploads\products\{slug}\main.*
    print(f"3) Downloading {len(img_jobs)} product images to D:\\ESP_DATA\\live\\uploads\\products...")
    failed_resources = []
    valid_imgs = set()

    def dl_img(job):
        url, local_rel, dest = job
        dest.parent.mkdir(parents=True, exist_ok=True)
        if dest.exists() and dest.stat().st_size > 800:
            return True, url, local_rel, None
        try:
            b = fetch_bytes(url, timeout=25)
            if len(b) < 500 or b[:5].lower().startswith((b"<!doc", b"<html")):
                return False, url, local_rel, f"Invalid image ({len(b)}B)"
            dest.write_bytes(b)
            return True, url, local_rel, None
        except Exception as e:
            return False, url, local_rel, str(e)

    with concurrent.futures.ThreadPoolExecutor(max_workers=10) as ex:
        for ok, url, local_rel, err in ex.map(dl_img, img_jobs):
            if ok:
                valid_imgs.add(local_rel)
            else:
                failed_resources.append({"url": url, "type": "image", "reason": err})

    for p in products:
        p["images"] = [im for im in p["images"] if im["src"] in valid_imgs]
        if p["images"]:
            p["cardImage"] = p["images"][0]["src"]
            p["heroImage"] = p["images"][0]["src"]
        else:
            p["cardImage"] = None
            p["heroImage"] = None

    # Download PDFs into D:\ESP_DATA\live\uploads\docs\esp-products\ (verify %PDF-)
    print(f"4) Downloading & verifying {len(wp_pdfs)} PDFs to D:\\ESP_DATA\\live\\uploads\\docs\\esp-products...")
    documents = []
    seen_urls = set()
    pdf_jobs = []
    for m in wp_pdfs:
        url = m.get("source_url") or ""
        if not url or url in seen_urls:
            continue
        seen_urls.add(url)
        title = html_lib.unescape(m.get("title", {}).get("rendered", Path(url).stem)).strip()
        fname = Path(urllib.parse.urlparse(url).path).name
        if not fname.lower().endswith(".pdf"):
            fname = f"{slugify(title)}.pdf"
        dest = PROD_DOC_ROOT / fname
        local_url = f"/docs/esp-products/{fname}"
        low = (url + " " + title).lower()
        doc_type = "catalogue" if "cat-" in low or "catalog" in low else (
            "certificate" if "cert" in low or "iso" in low else (
                "brochure" if "brochure" in low else "datasheet"
            )
        )
        # Match to products by slug tokens
        matched_pids = []
        for p in products:
            toks = [t for t in p["slug"].split("-") if len(t) >= 4]
            if toks and all(t in low for t in toks[:2]):
                matched_pids.append(p["id"])
        doc_id = f"esp-doc-{m['id']}"
        pdf_jobs.append((m, url, title, doc_type, dest, local_url, matched_pids[:5], doc_id))

    def dl_pdf(job):
        m, url, title, doc_type, dest, local_url, matched_pids, doc_id = job
        if dest.exists() and dest.stat().st_size > 1000 and dest.read_bytes()[:5] == b"%PDF-":
            return True, job, dest.stat().st_size, None
        try:
            b = fetch_bytes(url, timeout=40)
            if not b.startswith(b"%PDF-"):
                return False, job, len(b), f"Not valid PDF ({b[:10]!r})"
            dest.write_bytes(b)
            return True, job, len(b), None
        except Exception as e:
            return False, job, 0, str(e)

    doc_counts = {"catalogue": 0, "datasheet": 0, "brochure": 0, "certificate": 0}
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
        for ok, job, fsize, err in ex.map(dl_pdf, pdf_jobs):
            m, url, title, doc_type, dest, local_url, matched_pids, doc_id = job
            documents.append({
                "id": doc_id,
                "title": title,
                "slug": slugify(title),
                "type": doc_type,
                "productIds": matched_pids,
                "originalUrl": url,
                "localUrl": local_url if ok else None,
                "mimeType": "application/pdf",
                "fileSize": fsize if ok else None,
                "language": "en",
                "sourceStatus": "downloaded" if ok else "failed",
                "published": ok,
            })
            if ok:
                doc_counts[doc_type] = doc_counts.get(doc_type, 0) + 1
                for pid in matched_pids:
                    for p in products:
                        if p["id"] == pid and doc_id not in p["documentIds"]:
                            p["documentIds"].append(doc_id)
            else:
                failed_resources.append({"url": url, "type": doc_type, "reason": err})

    (DATA_OUT / "categories.json").write_text(json.dumps(categories, ensure_ascii=False, indent=2), encoding="utf-8")
    (DATA_OUT / "products.json").write_text(json.dumps(products, ensure_ascii=False, indent=2), encoding="utf-8")
    (DATA_OUT / "documents.json").write_text(json.dumps(documents, ensure_ascii=False, indent=2), encoding="utf-8")

    report = {
        "generatedAt": now_iso,
        "source": "https://euroslotpars.com/",
        "counts": {
            "categories": len(categories),
            "productsDiscovered": len(wp_products),
            "productsMigrated": len(products),
            "imagesDownloaded": len(valid_imgs),
            "imagesFailed": sum(1 for x in failed_resources if x["type"] == "image"),
            "documentsDiscovered": len(pdf_jobs),
            "documentsDownloaded": sum(1 for d in documents if d["sourceStatus"] == "downloaded"),
            "documentsFailed": sum(1 for d in documents if d["sourceStatus"] == "failed"),
            "documentsByType": doc_counts,
        },
        "failedResources": failed_resources[:50],
    }
    (MIGRATION / "source-manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    (MIGRATION / "migration-report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print("\n=== ESP MIGRATION REPORT ===")
    print(json.dumps(report["counts"], indent=2))


if __name__ == "__main__":
    main()
