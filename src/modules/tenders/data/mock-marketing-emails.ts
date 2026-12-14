export interface EmailAttachment {
  id: string;
  name: string;
  size: string;
  type: "pdf" | "xlsx" | "dwg" | "zip" | "docx";
}

export interface MarketingEmail {
  id: string;
  rfqCode: string;
  senderName: string;
  senderEmail: string;
  company: string;
  subject: string;
  subjectFa: string;
  preview: string;
  body: string;
  bodyFa: string;
  receivedAt: string;
  receivedAtFa: string;
  unread: boolean;
  priority: "high" | "normal";
  attachments: EmailAttachment[];
}

export const MOCK_MARKETING_EMAILS: MarketingEmail[] = [
  {
    id: "em-001",
    rfqCode: "RFQ-2026-1042",
    senderName: "Ali Rezaei",
    senderEmail: "a.rezaei@marunpetro.ir",
    company: "Marun Petrochemical Co.",
    subject: "Inquiry for Tower Internals Replacement — Olefin Unit C-201",
    subjectFa: "استعلام تعویض اینترنال برج C-201 واحد الفین",
    preview: "Please find attached the process datasheet and mechanical drawings for column C-201 internals...",
    body: `Dear Euroslot Pars Marketing Team,

Marun Petrochemical Company is pleased to invite Euroslot Pars to submit a technical and commercial quotation for the replacement of tower internals (structured packing, liquid distributor, and support grid) for Column C-201 in our Olefin Unit.

Please review the attached process datasheet, nozzle orientation drawing, and commercial terms. Your quotation validity should be at least 60 days from the submission deadline.

Submission Deadline: 2026-12-28
Delivery Basis: Ex-Works / DDP Bandar Imam

Best regards,
Ali Rezaei
Senior Procurement Engineer
Marun Petrochemical Co.`,
    bodyFa: `تیم محترم مارکتینگ یورواسلات پارس،

شرکت پتروشیمی مارون از یورواسلات پارس دعوت می‌کند پیشنهاد فنی و مالی خود را جهت تامین و جایگزینی اینترنال برج C-201 واحد الفین (شامل پکینگ ساختاریافته، توزیع‌کننده مایع و گرید نگهدارنده) ارسال نمایید.

لطفاً دیتاشیت فرآیندی، نقشه نازل‌ها و شرایط بازرگانی پیوست را بررسی کنید. مدت اعتبار پیشنهاد می‌بایست حداقل ۶۰ روز از تاریخ ارسال باشد.

مهلت ارسال پیشنهاد: ۱۴۰۵/۱۰/۰۷
شرایط تحویل: درب کارخانه / DDP بندر امام

با احترام،
علی رضایی
کارشناس ارشد تدارکات — پتروشیمی مارون`,
    receivedAt: "2026-12-14 08:42",
    receivedAtFa: "۱۴۰۵/۰۹/۲۳ - ۰۸:۴۲",
    unread: true,
    priority: "high",
    attachments: [
      { id: "a1", name: "C201_Process_Datasheet.pdf", size: "2.4 MB", type: "pdf" },
      { id: "a2", name: "C201_Mechanical_Drawing_Rev3.dwg", size: "5.1 MB", type: "dwg" },
      { id: "a3", name: "Commercial_MTO_List.xlsx", size: "480 KB", type: "xlsx" },
    ],
  },
  {
    id: "em-002",
    rfqCode: "RFQ-2026-1039",
    senderName: "Sara Mohammadi",
    senderEmail: "s.mohammadi@jampetro.com",
    company: "Jam Petrochemical Co.",
    subject: "Quotation Request: Three-Phase Separator Internals (V-1104)",
    subjectFa: "درخواست کوتیشن: اینترنال سپراتور سه‌فاز V-1104",
    preview: "Kindly provide your best offer for vane inlet device, coalescer pack, and demister pad...",
    body: `Hello Marketing Team,

We are planning a turnaround maintenance for V-1104 three-phase separator and require a competitive proposal for the following internals:
- Schoepentoeter Inlet Device (SS 316L)
- Mesh Pad Demister with Support Grid
- Sand Jetting Manifold

All technical documents and vessel GA drawings are attached in the zip package.

Regards,
Sara Mohammadi
Projects & Tenders Department
Jam Petrochemical Co.`,
    bodyFa: `با سلام و احترام،

در راستای تعمیرات اساسی سپراتور سه‌فاز V-1104، خواهشمند است پیشنهاد فنی و مالی خود را برای اقلام زیر ارسال فرمایید:
- دیوایس ورودی پره‌ای (SS 316L)
- دمیستر مش‌پد به همراه گرید نگهدارنده
- منیفولد سندجتینگ

تمامی مدارک فنی و نقشه GA مخزن در فایل فشرده پیوست موجود است.

با تشکر،
سارا محمدی
واحد پروژه‌ها و مناقصات — پتروشیمی جم`,
    receivedAt: "2026-12-13 16:15",
    receivedAtFa: "۱۴۰۵/۰۹/۲۲ - ۱۶:۱۵",
    unread: true,
    priority: "normal",
    attachments: [
      { id: "a4", name: "V1104_Inquiry_Package.zip", size: "11.8 MB", type: "zip" },
      { id: "a5", name: "RFQ_Cover_Letter.pdf", size: "620 KB", type: "pdf" },
    ],
  },
  {
    id: "em-003",
    rfqCode: "RFQ-2026-1035",
    senderName: "Reza Karimi",
    senderEmail: "r.karimi@nouripetro.com",
    company: "Nouri Petrochemical Co.",
    subject: "Technical & Financial Offer — Reactor Centerpipe & Scallops",
    subjectFa: "استعلام فنی و مالی — سنترپایپ و اسکالوپ راکتور",
    preview: "Please confirm lead time and pricing for 347H wedge-wire scallop assemblies...",
    body: `Dear Sir/Madam,

Following our previous technical meeting, please submit your official quotation for manufacturing and delivery of 347H wedge-wire centerpipe and outer scallop assemblies per the attached API/ASME specifications.

Please include inspection & test plan (ITP) milestones in your technical proposal.

Best regards,
Reza Karimi
Static Equipment Lead
Nouri Petrochemical Co.`,
    bodyFa: `با سلام،

پیرو جلسه فنی قبلی، لطفاً کوتیشن رسمی خود را جهت ساخت و تحویل مجموعه سنترپایپ و اسکالوپ‌های وج‌وایر با متریال 347H مطابق مشخصات پیوست ارسال نمایید.

خواهشمند است برنامه ITP و زمان‌بندی ساخت نیز در پیشنهاد فنی درج شود.

با احترام،
رضا کریمی
مسئول تجهیزات ثابت — پتروشیمی نوری`,
    receivedAt: "2026-12-12 11:08",
    receivedAtFa: "۱۴۰۵/۰۹/۲۱ - ۱۱:۰۸",
    unread: false,
    priority: "high",
    attachments: [
      { id: "a6", name: "Reactor_Scallop_Spec_Rev2.pdf", size: "3.2 MB", type: "pdf" },
      { id: "a7", name: "Material_Req_347H.docx", size: "215 KB", type: "docx" },
    ],
  },
  {
    id: "em-004",
    rfqCode: "RFQ-2026-1028",
    senderName: "Mehdi Hosseini",
    senderEmail: "m.hosseini@zagrospt.ir",
    company: "Zagros Petrochemical Co.",
    subject: "Request for Quotation — Valve Trays (42 Passes) Methanol Column",
    subjectFa: "درخواست استعلام قیمت — سینی ولو برج متانول",
    preview: "Attached is the tray hydraulic summary and mechanical data sheet for T-302...",
    body: `Dear Euroslot Pars Team,

Please quote for supplying complete replacement valve trays for Methanol Distillation Column T-302 (SS 316L, 2.0 mm thickness). Include packing list and spare hardware (5%) in your commercial offer.

Sincerely,
Mehdi Hosseini
Maintenance Engineering
Zagros Petrochemical Co.`,
    bodyFa: `تیم محترم یورواسلات پارس،

لطفاً قیمت و زمان تحویل مجموعه کامل سینی‌های ولو برج تقطیر متانول T-302 (استیل 316L با ضخامت ۲ میلی‌متر) را همراه با ۵ درصد هاردویر یدکی ارسال نمایید.

با احترام،
مهدی حسینی
مهندسی تعمیرات — پتروشیمی زاگرس`,
    receivedAt: "2026-12-10 14:27",
    receivedAtFa: "۱۴۰۵/۰۹/۱۹ - ۱۴:۲۷",
    unread: false,
    priority: "normal",
    attachments: [
      { id: "a8", name: "T302_Hydraulic_Summary.xlsx", size: "1.1 MB", type: "xlsx" },
    ],
  },
];
