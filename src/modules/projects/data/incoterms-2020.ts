export type ResponsibilityParty = "seller" | "buyer" | "negotiable" | "seller_c" | "seller_a";

export interface IncotermObligationRow {
  key: string;
  labelEn: string;
  labelFa: string;
}

export const INCOTERM_OBLIGATION_ROWS: IncotermObligationRow[] = [
  { key: "export_packaging", labelEn: "Export Packaging", labelFa: "بسته‌بندی صادراتی" },
  { key: "loading_charges", labelEn: "Loading Charges", labelFa: "هزینه بارگیری در مبدأ" },
  { key: "delivery_to_port", labelEn: "Delivery to Port / Place", labelFa: "حمل تا بندر / محل مبدأ" },
  { key: "export_customs", labelEn: "Export Duty, Taxes & Customs", labelFa: "عوارض و ترخیص گمرکی صادرات" },
  { key: "origin_terminal", labelEn: "Origin Terminal Charges", labelFa: "هزینه ترمینال مبدأ" },
  { key: "loading_on_carriage", labelEn: "Loading on Carriage", labelFa: "بارگیری روی وسیله حمل اصلی" },
  { key: "carriage_charges", labelEn: "Carriage Charges (Main Freight)", labelFa: "کرایه حمل اصلی" },
  { key: "insurance", labelEn: "Insurance", labelFa: "بیمه بار" },
  { key: "dest_terminal", labelEn: "Destination Terminal Charges", labelFa: "هزینه ترمینال مقصد" },
  { key: "delivery_to_dest", labelEn: "Delivery to Destination", labelFa: "حمل تا مقصد نهایی" },
  { key: "unloading_at_dest", labelEn: "Unloading at Destination", labelFa: "تخلیه در مقصد" },
  { key: "import_customs", labelEn: "Import Duty, Taxes & Customs", labelFa: "عوارض و ترخیص گمرکی واردات" },
];

export const INCOTERM_JOURNEY_STEPS = [
  { key: "seller", labelEn: "Seller", labelFa: "فروشنده" },
  { key: "carrier", labelEn: "Carrier", labelFa: "حمل‌کننده" },
  { key: "border", labelEn: "Border", labelFa: "مرز / گمرک" },
  { key: "port_o", labelEn: "Port", labelFa: "بندر مبدأ" },
  { key: "ship", labelEn: "Ship", labelFa: "حمل اصلی" },
  { key: "port_d", labelEn: "Port", labelFa: "بندر مقصد" },
  { key: "place", labelEn: "Named Place", labelFa: "محل توافقی" },
  { key: "buyer", labelEn: "Buyer", labelFa: "خریدار" },
] as const;

export const OBLIGATION_CODE_LEGEND = [
  { code: "T", en: "Seller must contract freight", fa: "تعهد فروشنده به عقد قرارداد حمل" },
  { code: "A", en: "Seller must contract insurance", fa: "تعهد فروشنده به عقد قرارداد بیمه" },
  { code: "D", en: "Export customs clearance", fa: "تعهد ترخیص گمرکی صادرات" },
  { code: "d", en: "Import customs clearance", fa: "تعهد ترخیص گمرکی واردات" },
] as const;

export interface IncotermRule {
  code: string;
  comboValue: string;
  group: "E" | "F" | "C" | "D";
  freight: "collect" | "prepaid";
  mode: "any" | "sea";
  nameEn: string;
  nameFa: string;
  transferOfRiskEn: string;
  transferOfRiskFa: string;
  sellerCostPct: number;
  sellerRiskPct: number;
  codes: string[];
  summaryEn: string;
  summaryFa: string;
  noteEn?: string;
  noteFa?: string;
  exampleEn: string;
  obligations: Record<string, ResponsibilityParty>;
}

export const INCOTERMS_2020_RULES: IncotermRule[] = [
  {
    code: "EXW",
    comboValue: "EX-Work",
    group: "E",
    freight: "collect",
    mode: "any",
    nameEn: "Ex Works (Place)",
    nameFa: "تحویل در مبدأ (محل کار فروشنده)",
    transferOfRiskEn: "At Buyer's Disposal (Seller's Premises)",
    transferOfRiskFa: "در اختیار خریدار (کارخانه یا انبار فروشنده)",
    sellerCostPct: 12,
    sellerRiskPct: 12,
    codes: [],
    summaryEn:
      "The seller delivers when goods are placed at the buyer's disposal at the seller's factory or warehouse. The seller does not need to load the goods or clear them for export.",
    summaryFa:
      "فروشنده کالا را در محل کارخانه یا انبار خود در اختیار خریدار قرار می‌دهد و نیازی به بارگیری روی وسیله حمل یا ترخیص صادراتی ندارد.",
    noteEn: "Minimum obligation for the seller; all loading, freight, and export/import risks fall on the buyer.",
    noteFa: "کمترین تعهد برای فروشنده؛ تمام هزینه‌های بارگیری، حمل و ریسک صادرات و واردات با خریدار است.",
    exampleEn: "EXW Tehran Factory Incoterms® 2020",
    obligations: {
      export_packaging: "seller",
      loading_charges: "buyer",
      delivery_to_port: "buyer",
      export_customs: "buyer",
      origin_terminal: "buyer",
      loading_on_carriage: "buyer",
      carriage_charges: "buyer",
      insurance: "negotiable",
      dest_terminal: "buyer",
      delivery_to_dest: "buyer",
      unloading_at_dest: "buyer",
      import_customs: "buyer",
    },
  },
  {
    code: "FCA",
    comboValue: "FCA",
    group: "F",
    freight: "collect",
    mode: "any",
    nameEn: "Free Carrier (Place)",
    nameFa: "تحویل به حمل‌کننده در مبدأ",
    transferOfRiskEn: "On Buyer's Transport / Carrier",
    transferOfRiskFa: "تحویل به حمل‌کننده تعیین‌شده توسط خریدار",
    sellerCostPct: 26,
    sellerRiskPct: 26,
    codes: ["T", "D"],
    summaryEn:
      "The seller delivers the goods to the carrier or another person nominated by the buyer at the seller's premises or another named place, cleared for export.",
    summaryFa:
      "فروشنده کالا را پس از ترخیص صادراتی در محل توافقی (کارخانه یا ترمینال مبدأ) تحویل حمل‌کننده معرفی‌شده توسط خریدار می‌دهد.",
    noteEn: "Incoterms® 2020 allows buyer's own transport and on-board Bill of Lading notation for containerized cargo.",
    noteFa: "در نسخه ۲۰۲۰ امکان استفاده از ناوگان شخصی خریدار و صدور بارنامه «روی عرشه» برای محموله‌های کانتینری فراهم شده است.",
    exampleEn: "FCA Bandar Abbas Terminal Incoterms® 2020",
    obligations: {
      export_packaging: "seller",
      loading_charges: "seller",
      delivery_to_port: "seller",
      export_customs: "seller",
      origin_terminal: "buyer",
      loading_on_carriage: "buyer",
      carriage_charges: "buyer",
      insurance: "negotiable",
      dest_terminal: "buyer",
      delivery_to_dest: "buyer",
      unloading_at_dest: "buyer",
      import_customs: "buyer",
    },
  },
  {
    code: "FAS",
    comboValue: "FAS",
    group: "F",
    freight: "collect",
    mode: "sea",
    nameEn: "Free Alongside Ship (Port)",
    nameFa: "تحویل کالا در کنار کشتی در مبدأ",
    transferOfRiskEn: "Alongside Ship (Named Port)",
    transferOfRiskFa: "کنار کشتی در بندر بارگیری مبدأ",
    sellerCostPct: 40,
    sellerRiskPct: 40,
    codes: ["D"],
    summaryEn:
      "The seller delivers when goods are placed alongside the vessel (e.g., on a quay or barge) nominated by the buyer at the named port of shipment.",
    summaryFa:
      "فروشنده کالا را در بندر بارگیری، کنار کشتی (روی اسکله یا بارج) قرار می‌دهد و از آن لحظه ریسک و هزینه به خریدار منتقل می‌شود.",
    exampleEn: "FAS Bandar Abbas Port Incoterms® 2020",
    obligations: {
      export_packaging: "seller",
      loading_charges: "seller",
      delivery_to_port: "seller",
      export_customs: "seller",
      origin_terminal: "seller",
      loading_on_carriage: "buyer",
      carriage_charges: "buyer",
      insurance: "negotiable",
      dest_terminal: "buyer",
      delivery_to_dest: "buyer",
      unloading_at_dest: "buyer",
      import_customs: "buyer",
    },
  },
  {
    code: "FOB",
    comboValue: "FOB",
    group: "F",
    freight: "collect",
    mode: "sea",
    nameEn: "Free On Board (Port)",
    nameFa: "تحویل کالا روی عرشه کشتی در مبدأ",
    transferOfRiskEn: "On Board Vessel",
    transferOfRiskFa: "روی عرشه کشتی در بندر مبدأ",
    sellerCostPct: 49,
    sellerRiskPct: 49,
    codes: ["D"],
    summaryEn:
      "The seller delivers goods on board the vessel nominated by the buyer at the named port of shipment. Risk and all subsequent costs pass to the buyer once on board.",
    summaryFa:
      "فروشنده کالا را روی عرشه کشتی معرفی‌شده توسط خریدار بارگیری می‌کند. از لحظه قرار گرفتن روی عرشه، هزینه و ریسک با خریدار است.",
    noteEn: "For containerized sea freight, ICC recommends FCA instead of FOB.",
    noteFa: "برای بارهای کانتینری دریایی، ICC استفاده از FCA را به‌جای FOB توصیه می‌کند.",
    exampleEn: "FOB Shahid Rajaee Port Incoterms® 2020",
    obligations: {
      export_packaging: "seller",
      loading_charges: "seller",
      delivery_to_port: "seller",
      export_customs: "seller",
      origin_terminal: "seller",
      loading_on_carriage: "seller",
      carriage_charges: "buyer",
      insurance: "negotiable",
      dest_terminal: "buyer",
      delivery_to_dest: "buyer",
      unloading_at_dest: "buyer",
      import_customs: "buyer",
    },
  },
  {
    code: "CFR",
    comboValue: "CFR",
    group: "C",
    freight: "prepaid",
    mode: "sea",
    nameEn: "Cost and Freight (Port)",
    nameFa: "تحویل با پرداخت هزینه حمل تا بندر مقصد",
    transferOfRiskEn: "On Board Vessel (Origin Port)",
    transferOfRiskFa: "روی عرشه کشتی در بندر مبدأ",
    sellerCostPct: 62,
    sellerRiskPct: 49,
    codes: ["T", "D"],
    summaryEn:
      "The seller delivers on board the vessel and pays freight to the named port of destination, but risk passes to the buyer as soon as goods are loaded on board at origin.",
    summaryFa:
      "فروشنده کرایه حمل دریایی تا بندر مقصد را می‌پردازد، اما ریسک خسارت از لحظه بارگیری روی عرشه کشتی در بندر مبدأ به خریدار منتقل می‌شود.",
    noteEn: "Freight Prepaid. Insurance is not mandatory for the seller (negotiable / buyer's responsibility).",
    noteFa: "کرایه حمل پیش‌پرداخت (Freight Prepaid) است؛ بیمه با خریدار یا توافقی است.",
    exampleEn: "CFR Jebel Ali Port Incoterms® 2020",
    obligations: {
      export_packaging: "seller",
      loading_charges: "seller",
      delivery_to_port: "seller",
      export_customs: "seller",
      origin_terminal: "seller",
      loading_on_carriage: "seller",
      carriage_charges: "seller",
      insurance: "negotiable",
      dest_terminal: "buyer",
      delivery_to_dest: "buyer",
      unloading_at_dest: "buyer",
      import_customs: "buyer",
    },
  },
  {
    code: "CIF",
    comboValue: "CIF",
    group: "C",
    freight: "prepaid",
    mode: "sea",
    nameEn: "Cost, Insurance & Freight (Port)",
    nameFa: "هزینه کالا، بیمه و کرایه حمل تا بندر مقصد",
    transferOfRiskEn: "On Board Vessel (Origin Port)",
    transferOfRiskFa: "روی عرشه کشتی در بندر مبدأ",
    sellerCostPct: 66,
    sellerRiskPct: 49,
    codes: ["T", "A", "D"],
    summaryEn:
      "Same as CFR, plus the seller must obtain minimum marine insurance cover (Institute Cargo Clause C) in the buyer's name for the voyage.",
    summaryFa:
      "مشابه CFR، با این تفاوت که فروشنده باید حداقل پوشش بیمه دریایی (Institute Cargo Clause C) را به نام خریدار خریداری کند.",
    noteEn: "*Requires minimum insurance under Institute Cargo Clause (C) — named risks.",
    noteFa: "*شامل حداقل پوشش بیمه Clause (C) (ریسک‌های مشخص‌شده) است.",
    exampleEn: "CIF Longbeach Incoterms® 2020",
    obligations: {
      export_packaging: "seller",
      loading_charges: "seller",
      delivery_to_port: "seller",
      export_customs: "seller",
      origin_terminal: "seller",
      loading_on_carriage: "seller",
      carriage_charges: "seller",
      insurance: "seller_c",
      dest_terminal: "buyer",
      delivery_to_dest: "buyer",
      unloading_at_dest: "buyer",
      import_customs: "buyer",
    },
  },
  {
    code: "CPT",
    comboValue: "CPT",
    group: "C",
    freight: "prepaid",
    mode: "any",
    nameEn: "Carriage Paid To (Place)",
    nameFa: "تحویل با پرداخت کرایه حمل تا مقصد",
    transferOfRiskEn: "At First Carrier",
    transferOfRiskFa: "تحویل به اولین حمل‌کننده در مبدأ",
    sellerCostPct: 72,
    sellerRiskPct: 28,
    codes: ["T", "D"],
    summaryEn:
      "The seller delivers goods to the carrier nominated by the seller and pays carriage to the named destination place, while risk passes at handover to the first carrier.",
    summaryFa:
      "فروشنده کرایه حمل تا محل توافقی در مقصد را می‌پردازد، ولی ریسک از لحظه تحویل کالا به اولین حمل‌کننده به خریدار منتقل می‌شود.",
    exampleEn: "CPT Assaluyeh Incoterms® 2020",
    obligations: {
      export_packaging: "seller",
      loading_charges: "seller",
      delivery_to_port: "seller",
      export_customs: "seller",
      origin_terminal: "seller",
      loading_on_carriage: "seller",
      carriage_charges: "seller",
      insurance: "negotiable",
      dest_terminal: "seller",
      delivery_to_dest: "buyer",
      unloading_at_dest: "buyer",
      import_customs: "buyer",
    },
  },
  {
    code: "CIP",
    comboValue: "CIP",
    group: "C",
    freight: "prepaid",
    mode: "any",
    nameEn: "Carriage & Insurance Paid To (Place)",
    nameFa: "تحویل با پرداخت کرایه حمل و بیمه تا مقصد",
    transferOfRiskEn: "At First Carrier",
    transferOfRiskFa: "تحویل به اولین حمل‌کننده در مبدأ",
    sellerCostPct: 74,
    sellerRiskPct: 28,
    codes: ["T", "A", "D"],
    summaryEn:
      "Same as CPT, plus the seller must obtain comprehensive all-risk insurance cover (Institute Cargo Clause A) against the buyer's risk during carriage.",
    summaryFa:
      "مشابه CPT، اما فروشنده موظف است بیمه کامل (Institute Cargo Clause A — All Risk) را به نفع خریدار تهیه کند.",
    noteEn: "**Upgraded in Incoterms® 2020 to Institute Cargo Clause (A) — All Risk cover.",
    noteFa: "**در اینکوترمز ۲۰۲۰ سطح بیمه به Clause (A) (تمام‌خطر) ارتقا یافته است.",
    exampleEn: "CIP Mahshahr Special Zone Incoterms® 2020",
    obligations: {
      export_packaging: "seller",
      loading_charges: "seller",
      delivery_to_port: "seller",
      export_customs: "seller",
      origin_terminal: "seller",
      loading_on_carriage: "seller",
      carriage_charges: "seller",
      insurance: "seller_a",
      dest_terminal: "seller",
      delivery_to_dest: "buyer",
      unloading_at_dest: "buyer",
      import_customs: "buyer",
    },
  },
  {
    code: "DAP",
    comboValue: "DAP",
    group: "D",
    freight: "prepaid",
    mode: "any",
    nameEn: "Delivered At Place (Place)",
    nameFa: "تحویل در محل توافقی مقصد (آماده تخلیه)",
    transferOfRiskEn: "At Named Destination Place (Unloaded by Buyer)",
    transferOfRiskFa: "محل توافقی مقصد (روی وسیله حمل، آماده تخلیه)",
    sellerCostPct: 84,
    sellerRiskPct: 84,
    codes: ["T", "D"],
    summaryEn:
      "The seller delivers when goods are placed at the buyer's disposal on the arriving transport, ready for unloading at the named destination place. Import clearance is the buyer's duty.",
    summaryFa:
      "فروشنده کالا را تا محل توافقی در مقصد می‌رساند و روی وسیله حمل آماده تخلیه تحویل می‌دهد. تخلیه و ترخیص وارداتی با خریدار است.",
    noteEn: "Incoterms® 2020 explicitly allows the seller to use its own means of transport.",
    noteFa: "فروشنده می‌تواند از ناوگان حمل شخصی خود استفاده کند.",
    exampleEn: "DAP Isfahan Refinery Site Incoterms® 2020",
    obligations: {
      export_packaging: "seller",
      loading_charges: "seller",
      delivery_to_port: "seller",
      export_customs: "seller",
      origin_terminal: "seller",
      loading_on_carriage: "seller",
      carriage_charges: "seller",
      insurance: "negotiable",
      dest_terminal: "seller",
      delivery_to_dest: "seller",
      unloading_at_dest: "buyer",
      import_customs: "buyer",
    },
  },
  {
    code: "DPU",
    comboValue: "DPU",
    group: "D",
    freight: "prepaid",
    mode: "any",
    nameEn: "Delivered At Place Unloaded (Place)",
    nameFa: "تحویل در محل توافقی مقصد (تخلیه‌شده)",
    transferOfRiskEn: "At Named Place, Unloaded",
    transferOfRiskFa: "محل توافقی مقصد پس از تخلیه کالا",
    sellerCostPct: 90,
    sellerRiskPct: 90,
    codes: ["T", "D"],
    summaryEn:
      "Replaces DAT from Incoterms® 2010. The seller bears all risks and costs to bring the goods to and unload them at any agreed destination place (covered or not).",
    summaryFa:
      "جایگزین DAT در اینکوترمز ۲۰۱۰ است. فروشنده تمام هزینه و ریسک حمل و تخلیه کالا در محل توافقی مقصد (ترمینال یا هر مکان دیگر) را بر عهده دارد.",
    noteEn: "New rule in Incoterms® 2020 replacing DAT (Delivered at Terminal).",
    noteFa: "تنها قاعده‌ای است که فروشنده مسئول تخلیه کالا در مقصد است (جایگزین DAT).",
    exampleEn: "DPU 4300 Longbeach Blvd, Longbeach Incoterms® 2020",
    obligations: {
      export_packaging: "seller",
      loading_charges: "seller",
      delivery_to_port: "seller",
      export_customs: "seller",
      origin_terminal: "seller",
      loading_on_carriage: "seller",
      carriage_charges: "seller",
      insurance: "negotiable",
      dest_terminal: "seller",
      delivery_to_dest: "seller",
      unloading_at_dest: "seller",
      import_customs: "buyer",
    },
  },
  {
    code: "DDP",
    comboValue: "DDP",
    group: "D",
    freight: "prepaid",
    mode: "any",
    nameEn: "Delivered Duty Paid (Place)",
    nameFa: "تحویل در محل توافقی با پرداخت عوارض گمرکی",
    transferOfRiskEn: "At Named Place (Cleared for Import)",
    transferOfRiskFa: "محل توافقی مقصد (پس از ترخیص واردات)",
    sellerCostPct: 98,
    sellerRiskPct: 98,
    codes: ["T", "A", "D"],
    summaryEn:
      "Maximum obligation for the seller: delivers goods cleared for both export and import, paying all duties, taxes, and customs formalities at destination (ready for unloading).",
    summaryFa:
      "بیشترین تعهد برای فروشنده: انجام تمام مراحل حمل، ترخیص صادراتی و وارداتی، پرداخت عوارض و مالیات گمرکی و تحویل در مقصد آماده تخلیه.",
    noteEn: "Seller bears all export & import duties; unloading at destination remains the buyer's obligation.",
    noteFa: "تمام عوارض صادرات و واردات با فروشنده است؛ تنها تخلیه در مقصد با خریدار است.",
    exampleEn: "DDP Buyer Warehouse Tehran Incoterms® 2020",
    obligations: {
      export_packaging: "seller",
      loading_charges: "seller",
      delivery_to_port: "seller",
      export_customs: "seller",
      origin_terminal: "seller",
      loading_on_carriage: "seller",
      carriage_charges: "seller",
      insurance: "negotiable",
      dest_terminal: "seller",
      delivery_to_dest: "seller",
      unloading_at_dest: "buyer",
      import_customs: "seller",
    },
  },
];

export const INCOTERMS_2020_KEY_NOTES = [
  {
    titleEn: "DPU Replaces DAT",
    titleFa: "جایگزینی DPU به‌جای DAT",
    descEn:
      "The previous DAT (Delivered at Terminal) is renamed to DPU (Delivered at Place Unloaded) to clarify delivery can occur at any agreed place, covered or not.",
    descFa:
      "قاعده قبلی DAT به DPU تغییر نام داده است تا ابهام کلمه «ترمینال» برطرف شود و تحویل تخلیه‌شده در هر مکان توافقی امکان‌پذیر باشد.",
  },
  {
    titleEn: "CIF vs. CIP Insurance Cover",
    titleFa: "تفاوت سطح بیمه در CIF و CIP",
    descEn:
      "CIF remains Institute Cargo Clause (C) — minimum cover for listed risks (common for commodities). CIP is upgraded to Clause (A) — All Risk cover (suited for manufactured goods).",
    descFa:
      "در CIF حداقل پوشش بیمه Clause (C) (ریسک‌های مشخص) باقی مانده است، اما در CIP سطح بیمه به Clause (A) (تمام‌خطر) ارتقا یافته است.",
  },
  {
    titleEn: "Freight Collect vs. Freight Prepaid",
    titleFa: "کرایه پس‌کرایه (Collect) در برابر پیش‌پرداخت (Prepaid)",
    descEn:
      "EXW, FCA, FAS, and FOB are Freight Collect (buyer pays main freight). CFR, CIF, CPT, CIP, DAP, DPU, and DDP are Freight Prepaid (seller pays main freight).",
    descFa:
      "در EXW، FCA، FAS و FOB کرایه حمل با خریدار (Collect) است؛ در CFR، CIF، CPT، CIP، DAP، DPU و DDP کرایه حمل اصلی با فروشنده (Prepaid) است.",
  },
  {
    titleEn: "Own Means of Transport",
    titleFa: "استفاده از ناوگان حمل شخصی",
    descEn:
      "Incoterms® 2020 recognizes buyer's own transport under FCA and seller's own transport under DAP, DPU, and DDP.",
    descFa:
      "نسخه ۲۰۲۰ امکان حمل با ناوگان اختصاصی خریدار در FCA و ناوگان اختصاصی فروشنده در DAP، DPU و DDP را به‌رسمیت می‌شناسد.",
  },
  {
    titleEn: "FCA & On-Board Bill of Lading",
    titleFa: "FCA و بارنامه On-Board",
    descEn:
      "For containerized cargo under L/C, buyers can instruct the carrier to issue an 'on-board' Bill of Lading to the seller under FCA — avoiding improper FOB usage.",
    descFa:
      "برای کالاهای کانتینری و اعتبار اسنادی (L/C)، تحت قاعده FCA می‌توان بارنامه با قید «On Board» صادر کرد تا به‌جای FOB به‌درستی از FCA استفاده شود.",
  },
  {
    titleEn: "Correct Contract Format",
    titleFa: "فرمت استاندارد درج در قرارداد",
    descEn:
      "Always specify the Incoterms® edition year: [Rule] [Named Port/Place] Incoterms® 2020 (e.g., CIF Longbeach Incoterms® 2020).",
    descFa:
      "همیشه سال نسخه را در قرارداد قید کنید: [Incoterm] [Named Place/Port] Incoterms® 2020 (مثال: EXW Tehran Incoterms® 2020).",
  },
] as const;
