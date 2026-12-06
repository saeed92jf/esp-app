// src/modules/search/data/search-items.ts
// ─────────────────────────────────────────────────────────────────────────────
// Universal Search Corpus: Dynamic Modules + Videos + Standards + Dictionary + Did-You-Know

import { ALL_AUTO_MODULE_DOCS } from "@/lib/navigation-search";
import { ENGINEERING_TERMS_FA } from "@/modules/home/data/engineering-dictionary.fa";
import { ENGINEERING_TERMS_EN } from "@/modules/home/data/engineering-dictionary.en";
import { DID_YOU_KNOW_CARDS_FA } from "@/modules/home/data/did-you-know.fa";
import { DID_YOU_KNOW_CARDS_EN } from "@/modules/home/data/did-you-know.en";
import type { SearchItem } from "../types/search.types";

/**
 * Dynamically generated search items for EVERY module registered in NAVIGATION & system routes.
 */
function buildModuleSearchItems(): SearchItem[] {
  return ALL_AUTO_MODULE_DOCS.map((doc) => ({
    id: doc.id,
    sourceType: "module",
    title: doc.titleFa,
    titleEn: doc.titleEn,
    category: doc.href === "/dictionary"
      ? "dictionary"
      : doc.href === "/did-you-know"
      ? "didYouKnow"
      : "modules",
    href: doc.href,
    snippet: doc.descriptionFa,
    snippetEn: doc.descriptionEn,
    breadcrumbs: doc.breadcrumbsFa,
    breadcrumbsEn: doc.breadcrumbsEn,
    iconName: doc.iconName,
    color: doc.color,
    badge: doc.sectionFa,
    badgeEn: doc.sectionEn,
    metadata: {
      categoryName: doc.sectionFa,
    },
    keywords: doc.keywords,
  }));
}

/**
 * Engineering video tutorials & international reference standards (static knowledge items).
 * Live projects, tasks, customers, assets, warehouse SKUs, coding products, personnel,
 * community posts, gallery photos, and custom items come live from SQLite FTS5 backend (/api/real/search).
 */
export const KNOWLEDGE_BASELINE_ITEMS: SearchItem[] = [
  {
    id: "vid-asme-vessel-design",
    sourceType: "video",
    title: "ویدیو آموزشی: راهنمای گام‌به‌گام طراحی مخازن تحت فشار ASME",
    titleEn: "Video: Comprehensive ASME Section VIII Pressure Vessel Design",
    category: "videos",
    href: "/aparat?v=asme-vessel-guide",
    snippet: "آموزش کامل محاسبه ضخامت پوسته استوانه‌ای، انواع عدسی‌ها (2:1 Ellipsoidal، Torispherical)، محاسبات نازل و اتصالات فلنجی.",
    snippetEn: "Complete guide on calculating cylindrical shell thickness, head types, nozzle reinforcement, and flange connections.",
    breadcrumbs: ["آموزش‌ها", "ویدیوها", "طراحی ASME"],
    breadcrumbsEn: ["Tutorials", "Videos", "ASME Design"],
    iconName: "VideoCamera",
    badge: "ویدیوی HD",
    badgeEn: "HD Video",
    metadata: {
      duration: "42:15",
      views: "1,840",
      standard: "ASME VIII Div 1",
      author: "تیم مهندسی پارس",
      categoryName: "ویدیوهای آموزشی",
    },
    keywords: [
      "video", "asme video", "vessel design video", "tutorial", "shell thickness video",
      "ویدیو", "ویدیو مخزن", "فیلم آموزش طراحی مخازن", "آموزش ازمی", "ویدیو آموزشی", "طراحی پوسته"
    ],
  },
  {
    id: "vid-espflow-modeling",
    sourceType: "video",
    title: "ویدیو آموزشی: مدلسازی سیستم‌های فرایندی در پلتفرم ESP-Flow",
    titleEn: "Video: Modeling Industrial Process Systems in ESP-Flow",
    category: "videos",
    href: "/aparat?v=espflow-quickstart",
    snippet: "نحوه رسم دیاگرام‌های تعاملی، ایجاد نودهای تجهیزات، اتصال جریان‌ها، تنظیم داده‌های عملیاتی و استخراج گزارشات نهایی.",
    snippetEn: "How to draw interactive flowcharts, create equipment nodes, connect streams, configure operating data, and export reports.",
    breadcrumbs: ["آموزش‌ها", "ویدیوها", "راهنمای ESP-Flow"],
    breadcrumbsEn: ["Tutorials", "Videos", "ESP-Flow Guide"],
    iconName: "PlayCircle",
    badge: "راهنمای نرم‌افزار",
    badgeEn: "App Guide",
    metadata: {
      duration: "28:50",
      views: "2,420",
      author: "سعید جلیلی فرد",
      categoryName: "ویدیوهای آموزشی",
    },
    keywords: [
      "video", "esp-flow video", "modeling video", "flowchart guide", "diagram tutorial",
      "ویدیو ای اس پی فلو", "فیلم کار با esp-flow", "آموزش نرم افزار", "ویدیو دیاگرام"
    ],
  },
  {
    id: "vid-saddle-stress",
    sourceType: "video",
    title: "ویدیو آموزشی: تحلیل تنش و طراحی ساپورت زین (Saddle) طبق متد Zick",
    titleEn: "Video: Stress Analysis & Saddle Support Design Using Zick's Method",
    category: "videos",
    href: "/aparat?v=zick-saddle-analysis",
    snippet: "تحلیل تنش‌های خمشی طولی، تنش‌های مماسی برشی، تنش محیطی در محل زین و بررسی ورق تقویتی (Wear Plate) مخازن افقی.",
    snippetEn: "Analysis of longitudinal bending stress, tangential shear stress, and circumferential stress with wear plate per Zick.",
    breadcrumbs: ["آموزش‌ها", "ویدیوها", "ساپورت زین"],
    breadcrumbsEn: ["Tutorials", "Videos", "Saddle Supports"],
    iconName: "VideoCamera",
    badge: "تحلیل سازه",
    badgeEn: "Structural Analysis",
    metadata: {
      duration: "34:10",
      views: "980",
      standard: "Zick / ASME",
      categoryName: "ویدیوهای آموزشی",
    },
    keywords: [
      "video", "saddle video", "zick method", "wear plate", "horizontal vessel support",
      "ویدیو ساپورت زین", "آموزش روش زیک", "تحلیل تنش زین", "فیلم سدل مخزن افقی"
    ],
  },
  {
    id: "doc-asme-bpvc-viii",
    sourceType: "dictionary",
    title: "استاندارد مرجع ASME BPVC Section VIII Division 1",
    titleEn: "ASME Boiler & Pressure Vessel Code Section VIII Div 1",
    category: "dictionary",
    href: "/dictionary?term=asme-bpvc",
    snippet: "قوانین ساخت مخازن تحت فشار، فرمول‌های محاسبه حداقل ضخامت پوسته و عدسی‌ها، ضرایب اتصال جوش (Joint Efficiency) و بازرسی UG.",
    snippetEn: "Rules for construction of pressure vessels, minimum thickness formulas for shells and heads, joint efficiency, and UG inspection.",
    breadcrumbs: ["مستندات", "استانداردها", "ASME Section VIII"],
    breadcrumbsEn: ["Documents", "Standards", "ASME Section VIII"],
    iconName: "Article",
    badge: "استاندارد بین‌المللی",
    badgeEn: "International Standard",
    metadata: {
      standard: "ASME BPVC VIII-1",
      categoryName: "استانداردهای مهندسی",
    },
    keywords: [
      "asme", "asme bpvc", "section viii", "div 1", "joint efficiency", "ug-27", "pressure code",
      "استاندارد ازمی", "کد مخازن", "ازمی سکشن ۸", "ضریب جوش", "ضخامت شل و هد", "استاندارد مهندسی"
    ],
  },
  {
    id: "doc-api-650",
    sourceType: "dictionary",
    title: "استاندارد مرجع API 650: مخازن جوشی ذخیره نفت و فراورده‌ها",
    titleEn: "API Standard 650: Welded Tanks for Oil Storage",
    category: "dictionary",
    href: "/dictionary?term=api-650",
    snippet: "الزامات طراحی، متریال، ساخت و تست مخازن اتمسفریک ذخیره نفت، روش 1-Foot Method برای ضخامت کورس‌ها و بار باد و زلزله.",
    snippetEn: "Design, materials, fabrication, and testing requirements for atmospheric oil storage tanks and 1-Foot Method.",
    breadcrumbs: ["مستندات", "استانداردها", "API 650"],
    breadcrumbsEn: ["Documents", "Standards", "API 650"],
    iconName: "Article",
    badge: "استاندارد API",
    badgeEn: "API Code",
    metadata: {
      standard: "API 650",
      categoryName: "استانداردهای مهندسی",
    },
    keywords: [
      "api 650", "api", "oil tank", "storage tank code", "atmospheric tank",
      "استاندارد api 650", "مخازن ذخیره نفت", "کد api", "مخزن اتمسفریک", "طراحی مخزن ذخیره"
    ],
  },
  {
    id: "doc-tema-standards",
    sourceType: "dictionary",
    title: "استاندارد ساخت مبدل‌های حرارتی پوسته و لوله (TEMA)",
    titleEn: "TEMA Standards for Tubular Exchangers (Class R, B, C)",
    category: "dictionary",
    href: "/dictionary?term=tema",
    snippet: "استانداردهای انجمن سازندگان مبدل‌های لوله‌ای شامل کلاس‌های TEMA R (پالایشگاهی)، TEMA B (شیمیایی) و TEMA C (صنعتی عام).",
    snippetEn: "Standards of the Tubular Exchanger Manufacturers Association covering TEMA R (Refinery), TEMA B, and TEMA C.",
    breadcrumbs: ["مستندات", "استانداردها", "TEMA"],
    breadcrumbsEn: ["Documents", "Standards", "TEMA"],
    iconName: "Article",
    badge: "استاندارد TEMA",
    badgeEn: "TEMA Standard",
    metadata: {
      standard: "TEMA 10th Ed.",
      categoryName: "استانداردهای مهندسی",
    },
    keywords: [
      "tema", "tema standards", "heat exchanger code", "tubular exchanger", "tema r", "baffles",
      "استاندارد تما", "استاندارد مبدل", "کلاس تما r", "بافل ها", "تیوب باندل"
    ],
  },
];

function buildDictionarySearchItems(): SearchItem[] {
  const enById = new Map(ENGINEERING_TERMS_EN.map((e) => [e.id, e]));
  return ENGINEERING_TERMS_FA.map((term) => {
    const enMatch = enById.get(term.id);
    const keywords = [
      term.term,
      term.secondaryTerm || "",
      term.abbreviation || "",
      term.categoryName,
      ...(term.standards || []),
      ...(term.tags || []),
      ...(enMatch ? [enMatch.term, enMatch.abbreviation || "", ...(enMatch.tags || [])] : []),
    ].filter(Boolean);

    return {
      id: `dict-${term.id}`,
      sourceType: "dictionary",
      title: `${term.term} ${term.secondaryTerm ? `(${term.secondaryTerm})` : ""}`.trim(),
      titleEn: enMatch ? enMatch.term : term.secondaryTerm,
      category: "dictionary" as const,
      href: `/dictionary?term=${encodeURIComponent(term.id)}`,
      snippet: term.shortDesc + (term.keyTip ? ` نکته کلیدی: ${term.keyTip}` : ""),
      snippetEn: enMatch ? enMatch.shortDesc : undefined,
      breadcrumbs: ["واژه‌نامه تخصصی", term.categoryName, term.term],
      breadcrumbsEn: ["Engineering Dictionary", term.category, enMatch?.term || term.term],
      iconName: "BookOpenText",
      badge: term.abbreviation || term.categoryName,
      badgeEn: term.abbreviation || "Dictionary",
      metadata: {
        standard: term.standards?.[0],
        categoryName: term.categoryName,
      },
      keywords,
    };
  });
}

function buildDidYouKnowSearchItems(): SearchItem[] {
  const enById = new Map(DID_YOU_KNOW_CARDS_EN.map((e) => [e.id, e]));
  return DID_YOU_KNOW_CARDS_FA.map((card) => {
    const enMatch = enById.get(card.id);
    const keywords = [
      card.title,
      card.category,
      card.tag,
      card.formula,
      card.ref,
      ...(enMatch ? [enMatch.title, enMatch.category, enMatch.tag, enMatch.formula] : []),
      "آیا می دانید",
      "آیا میدانید",
      "دانستنی ها",
      "نکات علمی",
      "فرمول",
    ].filter(Boolean);

    return {
      id: `dyk-${card.id}`,
      sourceType: "didYouKnow",
      title: card.title,
      titleEn: enMatch?.title,
      category: "didYouKnow" as const,
      href: `/did-you-know?card=${encodeURIComponent(card.id)}`,
      snippet: card.description + (card.formula ? ` فرمول: ${card.formula}` : "") + ` (${card.ref})`,
      snippetEn: enMatch ? enMatch.description : undefined,
      breadcrumbs: ["آیا می‌دانید؟", card.category, card.tag],
      breadcrumbsEn: ["Did You Know?", enMatch?.category || card.category, enMatch?.tag || card.tag],
      iconName: "Lightbulb",
      badge: card.tag || card.category,
      badgeEn: enMatch?.tag || "Fact",
      metadata: {
        standard: card.ref,
        categoryName: card.category,
      },
      keywords,
    };
  });
}

export const ALL_SEARCH_ITEMS: SearchItem[] = [
  ...buildModuleSearchItems(),
  ...KNOWLEDGE_BASELINE_ITEMS,
  ...buildDictionarySearchItems(),
  ...buildDidYouKnowSearchItems(),
];

export const SEARCH_SUGGESTIONS_LEXICON: string[] = [
  "مخازن تحت فشار ASME",
  "طراحی مخزن افقی",
  "کدگذاری قطعات و محصولات ESP Coding",
  "انبار قطعات و متریال ESP Warehouse",
  "تجهیزات و ماشین‌آلات ESP Asset",
  "اطلس کارفرمایان و لایسنسورها",
  "گالری تصاویر پروژه‌ها",
  "دفترچه تلفن پرسنل",
  "محاسبه ضخامت پوسته مخزن",
  "شبیه‌سازی فرایندی ESP-Flow",
  "مبدل حرارتی پوسته و لوله",
  "مخازن ذخیره اتمسفریک API 650",
  "تست هیدرواستاتیک مخازن",
  "ورق فولادی SA-516 Gr 70",
  "واژه‌نامه تخصصی مهندسی مکانیک",
  "pressure vessel design asme",
  "esp coding product catalog",
  "esp warehouse inventory sku",
  "esp asset industrial equipment",
  "esp atlas clients licensors",
  "esp flow process simulation",
  "shell and tube heat exchanger",
  "asme section viii division 1",
  "api 650 storage tanks",
  "engineering dictionary terms",
];
