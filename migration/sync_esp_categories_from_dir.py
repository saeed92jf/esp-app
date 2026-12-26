"""Rebuild ESP product categories & 4-level cascading filter tree directly from
D:\\CORE-Resource\\ESP-Products-New.

Exact folder structure (all 169 product folders are depth 5):
  <Field> / <Category> / <Type> / <Sub Type> / <Product> / {images, documents, videos}
"""
from __future__ import annotations

import json
import re
from pathlib import Path

SOURCE_ROOT = Path("D:/CORE-Resource/ESP-Products-New")
DATA_DIR = Path("D:/Repositories/esp-app/src/modules/products/data")


def slugify(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-") or "item"


FIELD_LABEL_FIX = {
    "Miscelliniouse": ("Miscellaneous", "متفرقه"),
    "Filtration": ("Filtration", "فیلتراسیون"),
    "Package": ("Package", "پکیج‌های فرآیندی"),
    "Reactor Internal": ("Reactor Internals", "اینترنال‌های راکتور"),
    "Separator Internals": ("Separator Internals", "اینترنال‌های جداسازی"),
    "Special Equipment": ("Special Equipment", "تجهیزات خاص"),
    "Tower Internals": ("Tower Internals", "اینترنال‌های برج"),
    "Well Screen": ("Well Screen", "اسکرین چاه"),
}

LABEL_FIX = {
    **{k: v[0] for k, v in FIELD_LABEL_FIX.items()},
    # Typos & Title Case fixes (directory names on disk stay untouched)
    "Directed Fired Combustion": "Direct Fired Combustion",
    "In-Direct Fired Combustion": "Indirect Fired Combustion",
    "In-indirect Heat Transfer": "Indirect Heat Transfer",
    "Granular type": "Granular Type",
    "Non-metal": "Non-Metal",
    "Non-static Items": "Non-Static Items",
    "Pack Tower": "Packed Tower",
    "Reflux Nozzle distributor": "Reflux Nozzle Distributor",
    "Oleflex reactor": "Oleflex Reactor",
    "Flame Eliminate": "Flame Elimination",
    "Vacuum Maker": "Vacuum Generation",
    "In-line": "Inline",
    "Miscellaneous Item": "Miscellaneous Items",
    # Product name fixes
    "RC (Rashig Ring)": "RC (Raschig Ring)",
    "Drip Angle Through Distributor": "Drip Angle Trough Distributor",
    "Multi Vane Inlet ( Schoepentoeter)": "Multi Vane Inlet (Schoepentoeter)",
    "Calming Baffle- Double Baffle": "Calming Baffle - Double Baffle",
    "Calming Baffle- Single Baffle": "Calming Baffle - Single Baffle",
}

COMMON_FA = {
    # Level 2 / 3 / 4 common engineering terms
    "Filter Equipment": "تجهیزات فیلتراسیون",
    "Inline": "فیلتراسیون خطی (Inline)",
    "In-line": "خطی (Inline)",
    "Membrane": "غشاء (Membrane)",
    "Basket Filter": "بسکت فیلتر",
    "Basket Type": "نوع سبدی",
    "Screen Lateral System": "سیستم اسکرین لترال",
    "Cartridge Filter": "کارتریج فیلتر",
    "Media Filter": "فیلتر مدیا",
    "Strainer": "استرینر",
    "Trap Inline": "تله خطی",
    "Resin Trap": "رزین ترپ",
    "Wedge Wire": "وج وایر",
    "Non-static Items": "تجهیزات غیرثابت",
    "Static Items": "تجهیزات ثابت",
    "Metal": "فلزی",
    "Non-metal": "غیرفلزی",
    "Adsorbent": "جاذب",
    "Granular type": "دانه‌ای",
    "Resin": "رزین",
    "Permanent": "دائمی",
    "Temporary": "موقت",
    "Combustion": "احتراق",
    "Directed Fired Combustion": "احتراق مستقیم",
    "In-Direct Fired Combustion": "احتراق غیرمستقیم",
    "Heat Transfer Items": "تجهیزات انتقال حرارت",
    "In-indirect Heat Transfer": "انتقال حرارت غیرمستقیم",
    "Mixing Items": "تجهیزات اختلاط",
    "Reduction Items": "تجهیزات ایمنی و کاهش",
    "Flame Eliminate": "مهار شعله",
    "Noise Reduction": "کاهش صدا",
    "Vacuum Maker": "ایجاد خلأ",
    "Storage Equipment": "تجهیزات ذخیره‌سازی",
    "Process Package": "پکیج فرآیندی",
    "Fixed Bed": "بستر ثابت",
    "Moving Bed": "بستر متحرک",
    "Tray Tower": "برج سینی‌دار",
    "Pack Tower": "برج پکینگ‌دار",
    "Packed Tower": "برج پکینگ‌دار",
    "Liquid Distributor": "توزیع‌کننده مایع",
    "Liquid Collector": "جمع‌آورنده مایع",
    "Gas Distributor": "توزیع‌کننده گاز",
    "Mixed Phase Distributor": "توزیع‌کننده دوفازی",
    "Collector": "کلکتور",
    "Random Packing": "پکینگ نامنظم",
    "Random Packing Holder": "نگهدارنده پکینگ نامنظم",
    "Structured Packing": "پکینگ منظم",
    "Structured Packing Holder": "نگهدارنده پکینگ منظم",
    "Axial Flow": "جریان محوری",
    "Radial Flow": "جریان شعاعی",
    "Mist Eliminator": "قطره‌گیر (Mist Eliminator)",
    "Coalescer": "کوالسر",
    "Feed Distributor": "توزیع‌کننده خوراک",
    "Feed Inlet": "ورودی خوراک",
    "Miscellaneous Item": "تجهیزات متفرقه",
    "Oil & Gas Well": "چاه نفت و گاز",
    "Water Extraction": "استخراج آب",
    "Pipe Base": "پایه لوله‌ای",
    "Screen Base": "پایه اسکرین",
    "Water Well": "چاه آب",
    "Sand Control": "کنترل شن",
    "Ammonia Plant": "واحد آمونیاک",
    "Methanol Plant": "واحد متانول",
    "Polypropylene Plant": "واحد پلی‌پروپیلن",
    "Urea Plant": "واحد اوره",
    "Utility Unit": "واحد یوتیلیتی",
}


def fa_label(name: str) -> str:
    if name in FIELD_LABEL_FIX:
        return FIELD_LABEL_FIX[name][1]
    if name in COMMON_FA:
        return COMMON_FA[name]
    fixed = LABEL_FIX.get(name, name)
    if fixed in COMMON_FA:
        return COMMON_FA[fixed]
    return fixed


def en_label(name: str) -> str:
    return LABEL_FIX.get(name, name)


def tokens(s: str) -> set[str]:
    return {
        t
        for t in re.split(r"[^a-z0-9]+", (s or "").lower())
        if len(t) >= 2 and t not in ("and", "or", "of", "the", "for", "type", "with", "in", "on", "to")
    }


def main() -> None:
    if not SOURCE_ROOT.exists():
        raise FileNotFoundError(f"Source directory not found: {SOURCE_ROOT}")

    # Collect all 5-level product folders
    entries: list[tuple[str, str, str, str, str, Path]] = []
    for d in SOURCE_ROOT.rglob("*"):
        if not d.is_dir():
            continue
        if d.name.lower() in ("images", "documents", "videos", "optimized"):
            continue
        children = {c.name.lower() for c in d.iterdir() if c.is_dir()}
        if "images" in children or "documents" in children:
            parts = d.relative_to(SOURCE_ROOT).parts
            if len(parts) == 5:
                entries.append((parts[0], parts[1], parts[2], parts[3], parts[4], d))

    entries.sort(key=lambda x: x[:5])
    print(f"Found {len(entries)} product folders at depth 5.")

    # Count images and PDFs inside source directory
    total_imgs = 0
    total_pdfs = 0
    for *_, pdir in entries:
        idir = pdir / "images"
        ddir = pdir / "documents"
        if idir.exists():
            total_imgs += sum(1 for f in idir.iterdir() if f.is_file())
        if ddir.exists():
            total_pdfs += sum(1 for f in ddir.rglob("*.pdf") if f.is_file())
    print(f"Source assets inside folders: {total_imgs} top-level images, {total_pdfs} PDFs")

    # Build deduplicated 4-level tree nodes using path-scoped IDs and clean slugs
    nodes: list[dict] = []
    node_by_key: dict[tuple[str, ...], dict] = {}
    slug_used: dict[str, int] = {}

    def ensure_node(key: tuple[str, ...], raw_name: str, parent_id: str | None) -> dict:
        if key in node_by_key:
            return node_by_key[key]
        display_en = en_label(raw_name)
        display_fa = fa_label(raw_name)
        base_slug = slugify(display_en)
        # Ensure unique slug across the tree so combobox value lookup is unambiguous
        if base_slug in slug_used:
            parent_slug = node_by_key[key[:-1]]["slug"] if len(key) > 1 else ""
            cand = f"{parent_slug}-{base_slug}" if parent_slug else f"{base_slug}-{slug_used[base_slug]}"
            slug = cand if cand not in slug_used else f"{cand}-{slug_used[base_slug]}"
            slug_used[base_slug] += 1
        else:
            slug = base_slug
            slug_used[base_slug] = 1
        slug_used.setdefault(slug, 1)

        node_id = "esp-dir-" + slugify("-".join(en_label(k) for k in key))
        node = {
            "id": node_id,
            "slug": slug,
            "nameEn": display_en,
            "nameFa": display_fa,
            "parentId": parent_id,
            "sortOrder": len(nodes) + 1,
        }
        nodes.append(node)
        node_by_key[key] = node
        return node

    source_records: list[dict] = []
    for field, cat, typ, sub, prod_name, pdir in entries:
        n1 = ensure_node((field,), field, None)
        n2 = ensure_node((field, cat), cat, n1["id"])
        n3 = ensure_node((field, cat, typ), typ, n2["id"])
        n4 = ensure_node((field, cat, typ, sub), sub, n3["id"])
        source_records.append(
            {
                "field": n1["slug"],
                "category": n2["slug"],
                "type": n3["slug"],
                "subType": n4["slug"],
                "productName": prod_name,
                "norm": slugify(prod_name),
                "toks": tokens(f"{prod_name} {sub} {typ}"),
                "nameToks": tokens(prod_name),
                "path": str(pdir),
            }
        )

    # Sort top-level fields alphabetically by display name and write categories.json
    top_nodes = [n for n in nodes if n["parentId"] is None]
    categories = [
        {
            "id": n["slug"],
            "galleryId": n["id"],
            "slug": n["slug"],
            "nameEn": n["nameEn"],
            "nameFa": n["nameFa"],
            "order": idx,
        }
        for idx, n in enumerate(sorted(top_nodes, key=lambda x: x["nameEn"]), 1)
    ]

    # Map existing products.json to exact 4-level paths from source_records
    prods_path = DATA_DIR / "products.json"
    products = json.loads(prods_path.read_text(encoding="utf-8"))

    exact_matches = 0
    fuzzy_matches = 0
    unmatched: list[str] = []

    for p in products:
        p_slug = slugify(p.get("slug", ""))
        p_name = slugify(p.get("name", {}).get("en", ""))
        p_toks = tokens(f"{p.get('name', {}).get('en', '')} {p.get('slug', '')}")

        # 1. Exact normalized match
        match = next((r for r in source_records if r["norm"] in (p_slug, p_name)), None)
        if match:
            exact_matches += 1
        else:
            # 2. Best token overlap match against productName first, then full path
            best = None
            best_score = 0.0
            for r in source_records:
                ov_name = len(p_toks & r["nameToks"])
                ov_all = len(p_toks & r["toks"])
                # Substring bonus
                sub_bonus = 2.0 if (p_slug in r["norm"] or r["norm"] in p_slug) and len(r["norm"]) >= 4 else 0.0
                score = ov_name * 3.0 + ov_all * 0.5 + sub_bonus
                if ov_name > 0 or sub_bonus > 0:
                    # Prefer tighter length match on tie
                    score += 0.2 / (1 + abs(len(r["nameToks"]) - len(p_toks)))
                    if score > best_score:
                        best_score = score
                        best = r
            if best and best_score >= 2.0:
                match = best
                fuzzy_matches += 1
            else:
                unmatched.append(f"{p['slug']} ({p.get('name', {}).get('en', '')})")

        if match:
            p["galleryFieldId"] = match["field"]
            p["galleryCategoryId"] = match["category"]
            p["galleryTypeId"] = match["type"]
            p["gallerySubTypeId"] = match["subType"]
            p["categoryId"] = match["field"]
            p["sourceFolderPath"] = match["path"]

        # Fix typos / spacing / casing in product display names
        raw_en = p.get("name", {}).get("en", "")
        if raw_en in LABEL_FIX:
            fixed_en = LABEL_FIX[raw_en]
            p["name"]["en"] = fixed_en
            if p["name"].get("fa") == raw_en:
                p["name"]["fa"] = fixed_en
            if p.get("shortDescription", {}).get("en") == raw_en:
                p["shortDescription"]["en"] = fixed_en
            if p.get("description", {}).get("en") == raw_en:
                p["description"]["en"] = fixed_en

    # Update relatedProductIds within same (galleryFieldId, galleryCategoryId)
    by_group: dict[tuple[str | None, str | None], list[str]] = {}
    by_field: dict[str, list[str]] = {}
    for p in products:
        by_group.setdefault((p.get("galleryFieldId"), p.get("galleryCategoryId")), []).append(p["id"])
        by_field.setdefault(p["categoryId"], []).append(p["id"])
    for p in products:
        same_grp = [r for r in by_group.get((p.get("galleryFieldId"), p.get("galleryCategoryId")), []) if r != p["id"]]
        if len(same_grp) < 4:
            for r in by_field.get(p["categoryId"], []):
                if r != p["id"] and r not in same_grp:
                    same_grp.append(r)
                    if len(same_grp) >= 4:
                        break
        p["relatedProductIds"] = same_grp[:4]

    # Write outputs
    (DATA_DIR / "gallery-tree.json").write_text(json.dumps(nodes, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (DATA_DIR / "categories.json").write_text(json.dumps(categories, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    prods_path.write_text(json.dumps(products, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # Summary stats
    by_depth = {1: 0, 2: 0, 3: 0, 4: 0}
    node_map = {n["id"]: n for n in nodes}
    for n in nodes:
        d = 1
        c = n
        while c["parentId"]:
            d += 1
            c = node_map[c["parentId"]]
        by_depth[d] += 1

    print("\n=== TREE SUMMARY ===")
    print(f"Level 1 (Field):    {by_depth[1]}")
    print(f"Level 2 (Category): {by_depth[2]}")
    print(f"Level 3 (Type):     {by_depth[3]}")
    print(f"Level 4 (Sub Type): {by_depth[4]}")
    print(f"Total tree nodes:   {len(nodes)}")

    print("\n=== PRODUCT MAPPING SUMMARY ===")
    print(f"Total products: {len(products)}")
    print(f"Exact matches:  {exact_matches}")
    print(f"Fuzzy matches:  {fuzzy_matches}")
    print(f"Unmatched:      {len(unmatched)}")
    for u in unmatched[:20]:
        print("  UNMATCHED:", u)

    print("\n=== PRODUCTS PER FIELD ===")
    f_counts: dict[str, int] = {}
    for p in products:
        f_counts[p["categoryId"]] = f_counts.get(p["categoryId"], 0) + 1
    for k, v in sorted(f_counts.items(), key=lambda x: -x[1]):
        print(f"  {k:<24}: {v}")


if __name__ == "__main__":
    main()
