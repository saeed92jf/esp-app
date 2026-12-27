// src/modules/forms/utils/pdf-generator-engine.ts
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type {
  ApprovalTaskOnSubmission,
  DepartmentLookup,
  EmployeeLookup,
  FormDetail,
  FormFieldDef,
  FormSectionDef,
  SubmissionDetail,
} from "../types/forms.types";

export type PdfPaperSize = "A4" | "A5" | "Letter";
export type PdfOrientation = "portrait" | "landscape";
export type PdfViewMode = "tabular" | "letter";

export interface GeneratedFormPdf {
  blob: Blob;
  bytes: Uint8Array;
  pageCount: number;
  durationMs: number;
  templateVersion: string;
}

export interface BuildFormPdfParams {
  brandName?: string;
  form: FormDetail;
  submission?: SubmissionDetail | null;
  values: Record<string, unknown>;
  visibility: Record<string, boolean>;
  docLocale: "fa" | "en";
  paperSize: PdfPaperSize;
  orientation: PdfOrientation;
  viewMode?: PdfViewMode;
  employees?: EmployeeLookup[];
  departments?: DepartmentLookup[];
}

const FONT_NAME = "Shabnam";
const FORM_LOGO_URL = "/api/media/branding/esp-form-logo.png";
const FORM_LOGO_ASPECT_RATIO = 2000 / 433;
let cachedRegularBase64: string | null = null;
let cachedBoldBase64: string | null = null;
let cachedLogoDataUrl: string | null = null;
let logoLoadAttempted = false;
let fontLoadPromise: Promise<{ regular: string; bold: string }> | null = null;

async function loadFormLogoDataUrl(): Promise<string | null> {
  if (cachedLogoDataUrl) return cachedLogoDataUrl;
  if (logoLoadAttempted) return null;
  logoLoadAttempted = true;
  try {
    const res = await fetch(FORM_LOGO_URL, { cache: "force-cache" });
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    cachedLogoDataUrl = `data:image/png;base64,${arrayBufferToBase64(buf)}`;
    return cachedLogoDataUrl;
  } catch {
    return null;
  }
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

async function loadShabnamFonts(): Promise<{ regular: string; bold: string }> {
  if (cachedRegularBase64 && cachedBoldBase64) {
    return { regular: cachedRegularBase64, bold: cachedBoldBase64 };
  }
  if (fontLoadPromise) return fontLoadPromise;

  fontLoadPromise = (async () => {
    try {
      const [regRes, boldRes] = await Promise.all([
        fetch("/fonts/Shabnam/Shabnam.ttf", { cache: "force-cache" }),
        fetch("/fonts/Shabnam/Shabnam-Bold.ttf", { cache: "force-cache" }),
      ]);
      if (!regRes.ok || !boldRes.ok) {
        throw new Error("Failed to load embedded Shabnam fonts");
      }
      const [regBuf, boldBuf] = await Promise.all([
        regRes.arrayBuffer(),
        boldRes.arrayBuffer(),
      ]);
      cachedRegularBase64 = arrayBufferToBase64(regBuf);
      cachedBoldBase64 = arrayBufferToBase64(boldBuf);
      return { regular: cachedRegularBase64, bold: cachedBoldBase64 };
    } finally {
      fontLoadPromise = null;
    }
  })();

  return fontLoadPromise;
}

function formatDateForDoc(val: unknown, isFa: boolean): string {
  if (!val) return "—";
  const str = String(val);
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return str;
  try {
    if (isFa) {
      return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(parsed);
    }
    return str.slice(0, 10);
  } catch {
    return str;
  }
}

function resolveFieldText(
  f: FormFieldDef,
  values: Record<string, unknown>,
  isFa: boolean,
  employees: EmployeeLookup[],
  departments: DepartmentLookup[]
): string {
  const raw = values[f.field_key] ?? f.default_value;
  if (raw === undefined || raw === null || raw === "") return "—";

  if (f.field_type === "yes_no") {
    const truthy = raw === true || raw === "true" || raw === "yes" || raw === "1";
    return isFa ? (truthy ? "بله" : "خیر") : truthy ? "Yes" : "No";
  }
  if (f.field_type === "checkbox" && typeof raw === "boolean") {
    return isFa ? (raw ? "تأیید شده" : "خیر") : raw ? "Checked" : "No";
  }
  if (f.field_type === "date" || f.field_type === "datetime") {
    return formatDateForDoc(raw, isFa);
  }
  if (
    f.field_type === "currency" ||
    f.field_type === "calculated" ||
    f.field_type === "decimal" ||
    f.field_type === "number"
  ) {
    const num = Number(raw);
    if (!Number.isNaN(num)) {
      return new Intl.NumberFormat(isFa ? "fa-IR" : "en-US").format(num);
    }
  }
  if (f.field_type === "employee_selector" || f.field_type === "user_selector") {
    const emp = employees.find((e) => e.id === String(raw) || e.email === String(raw));
    if (emp) {
      return isFa
        ? emp.fullNameFa || emp.fullName || emp.name || emp.email || String(raw)
        : emp.fullName || emp.name || emp.email || String(raw);
    }
  }
  if (f.field_type === "department_selector") {
    const dept = departments.find((d) => d.id === String(raw) || d.code === String(raw));
    if (dept) return isFa ? dept.nameFa : dept.nameEn;
  }
  if (Array.isArray(raw)) {
    const opts = f.options?.items || [];
    return raw
      .map((item) => {
        if (typeof item === "object" && item !== null) return JSON.stringify(item);
        const opt = opts.find((o) => o.value === String(item));
        return opt ? (isFa ? opt.label_fa : opt.label_en) : String(item);
      })
      .join(isFa ? "، " : ", ");
  }
  if (f.field_type === "single_select" || f.field_type === "radio_group") {
    const opt = f.options?.items?.find((o) => o.value === String(raw));
    if (opt) return isFa ? opt.label_fa : opt.label_en;
  }
  return String(raw);
}

/**
 * Generates an immutable, fixed-layout PDF directly in the browser using
 * embedded Shabnam TTF fonts (Persian RTL & English LTR).
 *
 * The exact same pipeline is used for BOTH live preview and final download/print.
 */
export async function buildFormPdfBlob({
  brandName = "ESP CORE",
  form,
  submission,
  values,
  visibility,
  docLocale,
  paperSize,
  orientation,
  viewMode = "tabular",
  employees = [],
  departments = [],
}: BuildFormPdfParams): Promise<GeneratedFormPdf> {
  const startedAt = typeof performance !== "undefined" ? performance.now() : Date.now();
  const isFa = docLocale === "fa";
  const [fonts, logoDataUrl] = await Promise.all([
    loadShabnamFonts(),
    loadFormLogoDataUrl(),
  ]);

  const format = paperSize.toLowerCase() as "a4" | "a5" | "letter";
  const doc = new jsPDF({
    orientation,
    unit: "mm",
    format,
    compress: true,
  });

  // Register embedded Shabnam Regular & Bold TTF fonts
  doc.addFileToVFS("Shabnam.ttf", fonts.regular);
  doc.addFont("Shabnam.ttf", FONT_NAME, "normal");
  doc.addFileToVFS("Shabnam-Bold.ttf", fonts.bold);
  doc.addFont("Shabnam-Bold.ttf", FONT_NAME, "bold");
  doc.setFont(FONT_NAME, "normal");

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 12;
  const contentWidth = pageWidth - marginX * 2;
  const footerY = pageHeight - 10;

  const version = submission?.form_version || form.published_version || form.active_version;
  const versionLabel = version?.revision_label || form.latest_revision || "0";
  const sections: FormSectionDef[] = [...(version?.sections || [])].sort(
    (a, b) => a.sort_order - b.sort_order
  );
  const fields: FormFieldDef[] = (version?.fields || [])
    .filter((f) => visibility[f.field_key] !== false && f.field_type !== "divider")
    .sort((a, b) => a.sort_order - b.sort_order);

  const titleText = isFa ? form.title_fa || form.title_en : form.title_en || form.title_fa;
  const deptText = isFa
    ? form.department_name_fa || form.department_name_en || brandName
    : form.department_name_en || form.department_name_fa || brandName;
  const docDate = formatDateForDoc(
    submission?.submitted_at || submission?.created_at || new Date().toISOString(),
    isFa
  );

  // Mirrors brackets/guillemets (jsPDF does not mirror them in RTL) and anchors trailing ":".
  const fixRtlPunctuation = (line: string): string => {
    if (!isFa || !line) return line;
    // 1. Insert ZWNJ before Persian punctuation (، ؛ ؟) because jsPDF treats U+0600..U+06FF
    //    as joining letters and otherwise turns "م" in "احترام،" into initial "مـ".
    const unjoined = line.replace(/([،؛؟])/g, "\u200C$1");
    // 2. Mirror brackets/guillemets (jsPDF does not mirror them in RTL).
    const mirrored = unjoined.replace(/[()«»[\]{}]/g, (ch) => {
      switch (ch) {
        case "(": return ")";
        case ")": return "(";
        case "«": return "»";
        case "»": return "«";
        case "[": return "]";
        case "]": return "[";
        case "{": return "}";
        case "}": return "{";
        default: return ch;
      }
    });
    if (mirrored.endsWith(":") || mirrored.endsWith("،") || mirrored.endsWith("؛")) {
      const punc = mirrored.slice(-1);
      return `${punc} ${mirrored.slice(0, -1).replace(/\u200C$/, "").trimEnd()}`;
    }
    return mirrored;
  };

  // Classic ISO 1-Row × 3-Column Header (Left: Logo | Center: Title & Subtitle | Right: Code, Rev, Date)
  const headerY = 9;
  const headerH = 19;
  const col1W = contentWidth * 0.28; // Left cell: Logo
  const col3W = contentWidth * 0.26; // Right cell: Code / Rev / Date
  const col2W = contentWidth - col1W - col3W; // Center cell: Title & subtitle
  const col2X = marginX + col1W;
  const col3X = marginX + col1W + col2W;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.roundedRect(marginX, headerY, contentWidth, headerH, 1.5, 1.5, "FD");

  // Vertical cell dividers
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.25);
  doc.line(col2X, headerY, col2X, headerY + headerH);
  doc.line(col3X, headerY, col3X, headerY + headerH);

  // LEFT CELL: Euroslot Pars Logo (centered, slightly larger)
  if (logoDataUrl) {
    const logoH = 9.0;
    const logoW = Math.min(col1W - 3, logoH * FORM_LOGO_ASPECT_RATIO);
    const actualH = logoW / FORM_LOGO_ASPECT_RATIO;
    try {
      doc.addImage(
        logoDataUrl,
        "PNG",
        marginX + (col1W - logoW) / 2,
        headerY + (headerH - actualH) / 2,
        logoW,
        actualH,
        undefined,
        "FAST"
      );
    } catch {
      doc.setFont(FONT_NAME, "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(30, 30, 30);
      doc.text(brandName, marginX + col1W / 2, headerY + headerH / 2 + 1.5, { align: "center" });
    }
  } else {
    doc.setFont(FONT_NAME, "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(30, 30, 30);
    doc.text(brandName, marginX + col1W / 2, headerY + headerH / 2 + 1.5, { align: "center" });
  }

  const codeUpperMain = (form.code || "").toUpperCase();
  const customHeaderTitle =
    codeUpperMain === "ESP-ADM-LTR" &&
    typeof values.letter_subject === "string" &&
    values.letter_subject.trim()
      ? values.letter_subject.trim()
      : "";
  const customHeaderSubtitle =
    codeUpperMain === "ESP-ADM-LTR" &&
    typeof values.letter_header_subtitle === "string" &&
    values.letter_header_subtitle.trim()
      ? values.letter_header_subtitle.trim()
      : "";

  const headerTitleText = customHeaderTitle || titleText;

  // CENTER CELL: Title & Subtitle
  const centerColX = col2X + col2W / 2;
  doc.setFont(FONT_NAME, "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(headerTitleText, centerColX, headerY + 7.8, { align: "center", maxWidth: col2W - 5 });

  doc.setFont(FONT_NAME, "normal");
  doc.setFontSize(6.8);
  doc.setTextColor(100, 116, 139);
  const subParts = [`${isFa ? "" : "Dept: "}${deptText}`];
  if (submission?.applicant_name_fa || submission?.applicant_name) {
    subParts.push(
      `${isFa ? "متقاضی " : "Applicant: "}${
        isFa
          ? submission.applicant_name_fa || submission.applicant_name
          : submission.applicant_name || submission.applicant_name_fa
      }`
    );
  }
  const headerSubtitleText = customHeaderSubtitle || subParts.join("  •  ");
  doc.text(headerSubtitleText, centerColX, headerY + 13.8, {
    align: "center",
    maxWidth: col2W - 5,
  });

  // RIGHT CELL: Document Code, Revision & Date (3 crisp rows)
  const metaRightX = col3X + col3W - 3;
  const metaLeftX = col3X + 3;
  const metaRows: Array<[string, string]> = [
    [isFa ? ": شماره مدرک" : "Doc No:", submission?.submission_number || form.code],
    [isFa ? ": ویرایش" : "Rev:", `Rev ${versionLabel}`],
    [isFa ? ": تاریخ" : "Date:", docDate],
  ];
  metaRows.forEach(([k, v], idx) => {
    const ry = headerY + 5.2 + idx * 5.2;
    doc.setFont(FONT_NAME, "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(k, isFa ? metaRightX : metaLeftX, ry, { align: isFa ? "right" : "left" });

    doc.setFont(FONT_NAME, "bold");
    doc.setFontSize(6.8);
    doc.setTextColor(15, 23, 42);
    doc.text(v, isFa ? metaLeftX : metaRightX, ry, { align: isFa ? "left" : "right" });
  });

  let y = headerY + headerH + 4.5;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > footerY - 6) {
      doc.addPage();
      y = 14;
    }
  };

  const drawSectionHeading = (label: string) => {
    ensureSpace(12);
    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.25);
    doc.roundedRect(marginX, y, contentWidth, 7.5, 1.2, 1.2, "FD");
    // Crisp charcoal indicator bar on start edge (right for RTL, left for LTR)
    doc.setFillColor(51, 65, 85);
    doc.rect(isFa ? marginX + contentWidth - 1.6 : marginX, y, 1.6, 7.5, "F");
    doc.setFont(FONT_NAME, "bold");
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(label, isFa ? pageWidth - marginX - 4 : marginX + 4, y + 5, {
      align: isFa ? "right" : "left",
    });
    y += 9.5;
  };

  const renderFieldGroup = (items: FormFieldDef[], insetX = 0) => {
    const standardRows: Array<[string, string]> = [];
    const groupMarginX = marginX + insetX;
    const groupContentW = contentWidth - insetX * 2;

    const flushStandardRows = () => {
      if (standardRows.length === 0) return;
      ensureSpace(14);
      const body = isFa
        ? standardRows.map(([lbl, val]) => [val, lbl])
        : standardRows.map(([lbl, val]) => [lbl, val]);
      autoTable(doc, {
        startY: y,
        margin: { left: marginX, right: marginX },
        body,
        theme: "grid",
        styles: {
          font: FONT_NAME,
          fontSize: 8.5,
          cellPadding: 3,
          textColor: [15, 23, 42],
          lineColor: [226, 232, 240],
          lineWidth: 0.2,
          halign: isFa ? "right" : "left",
          overflow: "linebreak",
        },
        columnStyles: isFa
          ? {
              0: { cellWidth: contentWidth * 0.66, fillColor: [255, 255, 255] },
              1: { cellWidth: contentWidth * 0.34, fillColor: [248, 250, 252], fontStyle: "bold", textColor: [51, 65, 85] },
            }
          : {
              0: { cellWidth: contentWidth * 0.34, fillColor: [248, 250, 252], fontStyle: "bold", textColor: [51, 65, 85] },
              1: { cellWidth: contentWidth * 0.66, fillColor: [255, 255, 255] },
            },
      });
      y = ((doc as any).lastAutoTable?.finalY ?? y + 10) + 4;
      standardRows.length = 0;
    };

    for (const f of items) {
      const label = isFa ? f.label_fa || f.label_en : f.label_en || f.label_fa;

      if (f.field_type === "section_header") {
        flushStandardRows();
        drawSectionHeading(label);
        continue;
      }

      if (f.field_type === "description") {
        flushStandardRows();
        const desc = isFa
          ? f.description_fa || f.label_fa || f.description_en || f.label_en
          : f.description_en || f.label_en || f.description_fa || f.label_fa;
        ensureSpace(10);
        doc.setFont(FONT_NAME, "normal");
        doc.setFontSize(8);
        doc.setTextColor(71, 85, 105);
        const lines = doc.splitTextToSize(desc, contentWidth - 4);
        doc.text(lines, isFa ? pageWidth - marginX - 2 : marginX + 2, y + 4, {
          align: isFa ? "right" : "left",
        });
        y += lines.length * 4 + 4;
        continue;
      }

      if (f.field_type === "repeating_table") {
        flushStandardRows();
        ensureSpace(18);
        doc.setFont(FONT_NAME, "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(15, 23, 42);
        doc.text(label, isFa ? pageWidth - groupMarginX : groupMarginX, y + 4, {
          align: isFa ? "right" : "left",
        });
        y += 6;

        const compactHeaderLabel = (raw: string): string =>
          raw
            .replace(/\s*\([^)]*\)/g, "")
            .replace(/\s*（[^）]*）/g, "")
            .trim() || raw.trim();

        const cols = f.table_columns || [];
        const rawRows = Array.isArray(values[f.field_key])
          ? (values[f.field_key] as Array<Record<string, unknown>>)
          : [];
        const headRow =
          cols.length > 0
            ? cols.map((c) =>
                compactHeaderLabel(isFa ? c.label_fa || c.label_en : c.label_en || c.label_fa)
              )
            : [isFa ? "مقدار" : "Value"];
        const orderedHead = isFa ? [...headRow].reverse() : headRow;
        const bodyRows =
          rawRows.length > 0
            ? rawRows.map((r) => {
                const cells =
                  cols.length > 0
                    ? cols.map((c) =>
                        r[c.key] !== undefined && r[c.key] !== null ? String(r[c.key]) : "—"
                      )
                    : [JSON.stringify(r)];
                return isFa ? [...cells].reverse() : cells;
              })
            : [orderedHead.map(() => "—")];

        autoTable(doc, {
          startY: y,
          margin: { left: groupMarginX, right: groupMarginX },
          tableWidth: groupContentW,
          head: [orderedHead],
          body: bodyRows,
          theme: "grid",
          styles: {
            font: FONT_NAME,
            fontSize: 7.5,
            cellPadding: 2,
            halign: isFa ? "right" : "left",
            lineColor: [203, 213, 225],
            lineWidth: 0.2,
          },
          headStyles: {
            fillColor: [226, 232, 240],
            textColor: [15, 23, 42],
            fontStyle: "bold",
            fontSize: 6.5,
            cellPadding: 1.8,
            halign: "center",
            valign: "middle",
            overflow: "hidden",
          },
        });
        y = ((doc as any).lastAutoTable?.finalY ?? y + 12) + 4;
        continue;
      }

      if (f.field_type === "signature") {
        // Signature fields are rendered uniformly inside the bottom Official Signatures grid.
        continue;
      }

      standardRows.push([label, resolveFieldText(f, values, isFa, employees, departments)]);
    }

    flushStandardRows();
  };

  const valByKey = (key: string): string => {
    const fld = fields.find((x) => x.field_key === key);
    return fld ? resolveFieldText(fld, values, isFa, employees, departments) : "—";
  };

  const renderLetterBody = () => {
    const codeUpper = (form.code || "").toUpperCase();
    const applicantDisplay =
      (submission?.applicant_name_fa && isFa
        ? submission.applicant_name_fa
        : submission?.applicant_name) || valByKey("applicant_employee");
    const deptDisplay = submission?.department_name || valByKey("applicant_department") || deptText;
    const dateDisplay =
      valByKey("request_date") !== "—"
        ? valByKey("request_date")
        : valByKey("doc_date") !== "—"
        ? valByKey("doc_date")
        : docDate;

    let salutation = isFa ? "مدیریت محترم / مسئولین ذی‌ربط،" : "To Whom It May Concern,";
    const paragraphs: string[] = [];

    if (codeUpper === "ESP-ADM-LTR") {
      const customSubj = valByKey("letter_subject");
      const recName = valByKey("recipient_name");
      const recTitle = valByKey("recipient_title");
      const customSalut = valByKey("letter_salutation");
      const customSummary = valByKey("letter_summary");
      const customBody = valByKey("letter_content");
      const customAttach = valByKey("attachment_note");
      const customClosing = valByKey("letter_closing");
      const customCc = valByKey("cc_recipients");

      const headerAddrParts = [recName, recTitle].filter((x) => x && x !== "—");
      salutation =
        headerAddrParts.length > 0
          ? headerAddrParts.join(" — ")
          : customSalut && customSalut !== "—"
          ? customSalut
          : isFa
          ? "مدیریت محترم،"
          : "To Whom It May Concern,";

      if (headerAddrParts.length > 0 && customSalut && customSalut !== "—") {
        paragraphs.push(customSalut);
      }
      if (customSummary && customSummary !== "—") {
        paragraphs.push(`${isFa ? "توضیحات / عطف:" : "Ref / Note:"} ${customSummary}`);
      }
      if (customBody && customBody !== "—") {
        for (const para of customBody.split(/\r?\n/)) {
          if (para.trim()) paragraphs.push(para);
        }
      } else {
        paragraphs.push(
          isFa
            ? "متن کامل نامه را در فیلد «متن کامل نامه» وارد نمایید تا به‌صورت زنده در این کادر نمایش داده شود."
            : "Enter the custom letter body text to preview it live here."
        );
      }
      if (customAttach && customAttach !== "—" && customAttach !== "ندارد") {
        paragraphs.push(`${isFa ? "پیوست:" : "Attachment:"} ${customAttach}`);
      }
      if (customCc && customCc !== "—") {
        paragraphs.push(`${isFa ? "رونوشت:" : "CC:"} ${customCc}`);
      }
      if (customSubj && customSubj !== "—") {
        // Store subject override in title slot below via local variable
        (renderLetterBody as any)._customSubject = customSubj;
      } else {
        (renderLetterBody as any)._customSubject = null;
      }
      (renderLetterBody as any)._customClosing =
        customClosing && customClosing !== "—"
          ? customClosing
          : isFa
          ? "با تشکر و احترام"
          : "Sincerely,";
    } else if (codeUpper === "ESP-FR-229" && isFa) {
      const mgr = valByKey("recipient_manager");
      salutation =
        mgr && mgr !== "—" ? `جناب آقای / سرکار خانم ${mgr} — مدیریت محترم` : "مدیریت محترم،";
      paragraphs.push(
        `با سلام و احترام، اینجانب ${applicantDisplay} شاغل در واحد ${deptDisplay}، بدین‌وسیله درخواست دریافت مساعده به مبلغ ${valByKey("amount_irr")} ریال (به حروف: ${valByKey("amount_words")}) جهت نیاز در تاریخ ${valByKey("needed_date")} را دارم.`
      );
      const desc = valByKey("description");
      if (desc && desc !== "—") paragraphs.push(`توضیحات تکمیلی: ${desc}`);
      paragraphs.push(
        "لذا خواهشمند است در صورت امکان با درخواست اینجانب موافقت و دستور لازم جهت اقدام به واحد امور مالی صادر فرمایید."
      );
    } else if (codeUpper === "ESP-FR-144" && isFa) {
      salutation = "مدیریت محترم منابع انسانی و مدیرعامل محترم،";
      paragraphs.push(
        `با سلام و احترام، اینجانب ${applicantDisplay} (فرزند ${valByKey("father_name")}) شاغل در واحد ${deptDisplay}، ضمن مطالعه و پذیرش ضوابط اخذ وام شرکت (ESP-WI-008)، درخواست دریافت وام پرسنلی به مبلغ ${valByKey("loan_amount")} ریال با بازپرداخت ${valByKey("repayment_months")} قسط ماهانه (برآورد هر قسط: ${valByKey("monthly_installment")} ریال) را دارم.`
      );
      const desc = valByKey("description");
      if (desc && desc !== "—") paragraphs.push(`علت و توضیحات درخواست: ${desc}`);
      paragraphs.push("پیشاپیش از حسن توجه و مساعدت جنابعالی کمال تشکر را دارم.");
    } else if (codeUpper === "ESP-FR-222" && isFa) {
      salutation = "سرپرست / مدیر محترم واحد و امور اداری،";
      paragraphs.push(
        `با سلام و احترام، اینجانب ${applicantDisplay} (شماره پرسنلی ${valByKey("personnel_code")}) شاغل در واحد ${deptDisplay}، درخواست استفاده از مرخصی ${valByKey("leave_type")} به مدت ${valByKey("leave_days")} روز از تاریخ ${valByKey("start_date")} تا تاریخ ${valByKey("end_date")} را دارم.`
      );
      const subEmp = valByKey("substitute_employee");
      if (subEmp && subEmp !== "—") {
        paragraphs.push(
          `در مدت مرخصی، همکار گرامی ${subEmp} به عنوان جانشین اینجانب امور محوله را پیگیری خواهند نمود.`
        );
      }
      const notes = valByKey("notes");
      if (notes && notes !== "—") paragraphs.push(`توضیحات: ${notes}`);
    } else if (codeUpper === "ESP-FR-223" && isFa) {
      salutation = "سرپرست / مدیر محترم واحد و امور اداری،";
      paragraphs.push(
        `با سلام و احترام، اینجانب ${applicantDisplay} (شماره پرسنلی ${valByKey("personnel_code")}) شاغل در واحد ${deptDisplay}، درخواست مرخصی ساعتی در تاریخ ${valByKey("leave_date")} به مدت ${valByKey("hours_count")} ساعت (از ساعت ${valByKey("from_time")} تا ${valByKey("to_time")}) را دارم.`
      );
      const reason = valByKey("reason");
      if (reason && reason !== "—") paragraphs.push(`علت و توضیحات: ${reason}`);
    } else {
      paragraphs.push(
        isFa
          ? `با سلام و احترام، به پیوست درخواست / سند «${titleText}» از طرف ${applicantDisplay} (واحد ${deptDisplay}) در تاریخ ${dateDisplay} به شرح ذیل جهت بررسی و اقدام مقتضی تقدیم می‌گردد:`
          : `Dear Sir/Madam, please find below the details of '${titleText}' submitted by ${applicantDisplay} (${deptDisplay}) on ${dateDisplay} for your review and action:`
      );
    }

    const boxStartY = y;
    const textX = isFa ? pageWidth - marginX - 5 : marginX + 5;
    const textMaxW = contentWidth - 10;
    const align = isFa ? "right" : "left";

    // Subject + Date row (uses custom subject on ESP-ADM-LTR)
    const effectiveSubject =
      codeUpper === "ESP-ADM-LTR" && (renderLetterBody as any)._customSubject
        ? String((renderLetterBody as any)._customSubject)
        : titleText;
    const effectiveDate =
      codeUpper === "ESP-ADM-LTR" && valByKey("letter_date") !== "—"
        ? valByKey("letter_date")
        : dateDisplay;
    const effectiveClosing =
      codeUpper === "ESP-ADM-LTR" && (renderLetterBody as any)._customClosing
        ? String((renderLetterBody as any)._customClosing)
        : isFa
        ? "با تشکر و احترام"
        : "Sincerely,";

    doc.setDrawColor(203, 213, 225);
    doc.setFillColor(255, 255, 255);
    let cursorY = boxStartY + 8;

    doc.setFont(FONT_NAME, "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(fixRtlPunctuation(`${isFa ? "موضوع:" : "Subject:"} ${effectiveSubject}`), textX, cursorY, { align });
    doc.setFont(FONT_NAME, "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(
      `${isFa ? "تاریخ:" : "Date:"} ${effectiveDate}`,
      isFa ? marginX + 5 : pageWidth - marginX - 5,
      cursorY,
      { align: isFa ? "left" : "right" }
    );
    cursorY += 5.5;

    doc.setDrawColor(226, 232, 240);
    doc.line(marginX + 4, cursorY, pageWidth - marginX - 4, cursorY);
    cursorY += 7;

    // Salutation
    doc.setFont(FONT_NAME, "bold");
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(fixRtlPunctuation(salutation), textX, cursorY, { align });
    cursorY += 7;

    // Paragraphs (mirror brackets/guillemets, anchor trailing ":" & generous Persian line height)
    doc.setFont(FONT_NAME, "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);
    const letterLineHeightFactor = isFa ? 1.85 : 1.45;
    const letterLineStepMm = 9.5 * 0.3528 * letterLineHeightFactor;
    for (const p of paragraphs) {
      const lines = (doc.splitTextToSize(p, textMaxW) as string[]).map(fixRtlPunctuation);
      if (cursorY + lines.length * letterLineStepMm + 4 > footerY - 8) {
        doc.addPage();
        cursorY = 16;
      }
      doc.text(lines, textX, cursorY, { align, lineHeightFactor: letterLineHeightFactor });
      cursorY += lines.length * letterLineStepMm + 3.5;
    }

    // Extra filled fields for universal forms
    if (
      !["ESP-ADM-LTR", "ESP-FR-229", "ESP-FR-144", "ESP-FR-222", "ESP-FR-223"].includes(codeUpper)
    ) {
      const extraFields = fields.filter(
        (f) =>
          f.field_type !== "signature" &&
          f.field_type !== "section_header" &&
          f.field_type !== "description" &&
          f.field_type !== "repeating_table"
      );
      if (extraFields.length > 0) {
        cursorY += 2;
        doc.setDrawColor(226, 232, 240);
        doc.line(marginX + 4, cursorY, pageWidth - marginX - 4, cursorY);
        cursorY += 6;
        doc.setFontSize(8.5);
        for (const f of extraFields) {
          const val = resolveFieldText(f, values, isFa, employees, departments);
          if (!val || val === "—") continue;
          const lbl = isFa ? f.label_fa || f.label_en : f.label_en || f.label_fa;
          const lineTxt = `• ${lbl}: ${val}`;
          const lines = (doc.splitTextToSize(lineTxt, textMaxW) as string[]).map(fixRtlPunctuation);
          if (cursorY + lines.length * 5.5 > footerY - 8) {
            doc.addPage();
            cursorY = 16;
          }
          doc.text(lines, textX, cursorY, { align, lineHeightFactor: isFa ? 1.75 : 1.4 });
          cursorY += lines.length * 5.5 + 1.8;
        }
      }
    }

    // Repeating tables inside letter body (padded 5mm inside outer letter border)
    const tableFields = fields.filter((f) => f.field_type === "repeating_table");
    if (tableFields.length > 0) {
      y = cursorY + 2;
      renderFieldGroup(tableFields, 5);
      cursorY = y;
    }

    // Closing line (matches PrintableFormDocument)
    if (cursorY + 10 > footerY - 8) {
      doc.addPage();
      cursorY = 16;
    }
    cursorY += 3;
    doc.setFont(FONT_NAME, "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);
    doc.text(effectiveClosing, textX, cursorY, { align });
    cursorY += 6;

    // Draw executive rounded border when content fits on the first page
    if (doc.getNumberOfPages() === 1) {
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.3);
      doc.roundedRect(marginX, boxStartY, contentWidth, Math.max(46, cursorY - boxStartY + 3), 2, 2, "S");
    }
    y = cursorY + 9;

    // Bottom Official Signatures & Approvals Grid (uses tasks -> workflow steps -> signature fields)
    renderOfficialSignatureCards(dateDisplay);
  };

  const renderOfficialSignatureCards = (dateDisplay: string) => {
    const allSigCards: Array<{
      title: string;
      sigData?: string | null;
      placeholder: string;
      name: string;
      date: string;
    }> = [
      {
        title: isFa ? "متقاضی / درخواست‌کننده" : "Applicant",
        sigData:
          typeof values.applicant_signature === "string" &&
          values.applicant_signature.startsWith("data:image/")
            ? values.applicant_signature
            : null,
        placeholder: isFa ? "محل امضا" : "Signature",
        name:
          (submission?.applicant_name_fa && isFa
            ? submission.applicant_name_fa
            : submission?.applicant_name) || "—",
        date: dateDisplay,
      },
    ];

    const sigTasks: ApprovalTaskOnSubmission[] = submission?.approval_tasks || [];
    const workflowSteps = [...(form.workflow?.steps || [])].sort(
      (a, b) => a.step_order - b.step_order
    );
    const schemaSigFields = fields.filter(
      (f) => f.field_type === "signature" && f.field_key !== "applicant_signature"
    );

    if (sigTasks.length > 0) {
      for (const t of sigTasks) {
        allSigCards.push({
          title: isFa ? t.step_name_fa || t.step_name_en : t.step_name_en || t.step_name_fa,
          sigData:
            typeof t.signature_data === "string" && t.signature_data.startsWith("data:image/")
              ? t.signature_data
              : null,
          placeholder:
            t.status === "approved"
              ? isFa
                ? "تأیید سیستمی"
                : "Digitally Approved"
              : isFa
              ? "در انتظار امضا"
              : "Pending",
          name: t.approver_name || t.approver_id,
          date: t.acted_at
            ? formatDateForDoc(t.acted_at, isFa)
            : isFa
            ? "در انتظار اقدام"
            : "Pending",
        });
      }
    } else if (workflowSteps.length > 0) {
      for (const step of workflowSteps) {
        allSigCards.push({
          title: isFa ? step.name_fa || step.name_en : step.name_en || step.name_fa,
          sigData: null,
          placeholder: isFa ? "محل امضا" : "Signature",
          name: isFa ? "مدیر / تأییدکننده" : "Approver",
          date: isFa ? "در انتظار اقدام" : "Pending",
        });
      }
    } else if (schemaSigFields.length > 0) {
      for (const sf of schemaSigFields) {
        const raw = values[sf.field_key];
        allSigCards.push({
          title: isFa ? sf.label_fa || sf.label_en : sf.label_en || sf.label_fa,
          sigData: typeof raw === "string" && raw.startsWith("data:image/") ? raw : null,
          placeholder: isFa ? "محل امضا" : "Signature",
          name: typeof raw === "string" && raw && !raw.startsWith("data:image/") ? raw : "—",
          date: isFa ? "در انتظار اقدام" : "Pending",
        });
      }
    }

    const totalCols = Math.min(4, Math.max(2, allSigCards.length));
    const boxGap = 3;
    const boxW = (contentWidth - boxGap * (totalCols - 1)) / totalCols;
    const boxH = 34;
    ensureSpace(boxH + 10);

    doc.setFont(FONT_NAME, "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text(
      isFa ? "امضاها و تأییدات مراحل" : "Official Signatures & Approvals",
      isFa ? pageWidth - marginX : marginX,
      y + 3,
      { align: isFa ? "right" : "left" }
    );
    y += 5.5;

    for (let idx = 0; idx < allSigCards.length; idx++) {
      const rowCol = idx % totalCols;
      if (idx > 0 && rowCol === 0) {
        y += boxH + 3;
        ensureSpace(boxH + 4);
      }
      const card = allSigCards[idx];
      const bx = isFa
        ? pageWidth - marginX - (rowCol + 1) * boxW - rowCol * boxGap
        : marginX + rowCol * (boxW + boxGap);
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.25);
      doc.roundedRect(bx, y, boxW, boxH, 1.5, 1.5, "FD");

      // Subtle tinted title band inside each signature card
      doc.setFillColor(241, 245, 249);
      doc.rect(bx, y, boxW, 6.5, "F");
      doc.setDrawColor(226, 232, 240);
      doc.line(bx, y + 6.5, bx + boxW, y + 6.5);

      doc.setFont(FONT_NAME, "bold");
      doc.setFontSize(7.2);
      doc.setTextColor(51, 65, 85);
      doc.text(card.title, bx + boxW / 2, y + 4.4, { align: "center" });

      if (card.sigData) {
        try {
          doc.addImage(card.sigData, "PNG", bx + 6, y + 8.5, boxW - 12, 15);
        } catch {}
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.15);
        doc.line(bx + 5, y + 25.5, bx + boxW - 5, y + 25.5);

        doc.setFont(FONT_NAME, "bold");
        doc.setFontSize(7.2);
        doc.setTextColor(30, 41, 59);
        doc.text(card.name, bx + boxW / 2, y + 28.8, { align: "center" });

        doc.setFont(FONT_NAME, "normal");
        doc.setFontSize(6.4);
        doc.setTextColor(100, 116, 139);
        doc.text(card.date, bx + boxW / 2, y + 32, { align: "center" });
      } else {
        doc.setFont(FONT_NAME, "normal");
        doc.setFontSize(7.2);
        doc.setTextColor(180, 190, 204);
        doc.text(
          isFa ? "نام / تاریخ / امضا" : "Name / Date / Signature",
          bx + boxW / 2,
          y + 21.5,
          { align: "center" }
        );
      }
    }

    y += boxH + 4;
  };

  if (viewMode === "letter") {
    renderLetterBody();
  } else {
    for (const sec of sections) {
      const secFields = fields.filter((f) => {
        if (f.section_key !== sec.section_key) return false;
        if (f.field_type === "signature") return false;
        return true;
      });
      if (secFields.length === 0) continue;
      drawSectionHeading(isFa ? sec.title_fa || sec.title_en : sec.title_en || sec.title_fa);
      renderFieldGroup(secFields);
    }

    const ungrouped = fields.filter(
      (f) =>
        f.field_type !== "signature" &&
        (!f.section_key || !sections.some((s) => s.section_key === f.section_key))
    );
    if (ungrouped.length > 0) {
      renderFieldGroup(ungrouped);
    }

    renderOfficialSignatureCards(docDate);
  }

  // Page footers
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.25);
    doc.line(marginX, footerY - 3, pageWidth - marginX, footerY - 3);
    doc.setFont(FONT_NAME, "normal");
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(
      isFa
        ? "سیستم یکپارچه فرم‌های سازمانی یورواسلات پارس (ESP CORE)"
        : "Euroslot Pars Organizational Forms — ESP CORE",
      isFa ? pageWidth - marginX : marginX,
      footerY + 1,
      { align: isFa ? "right" : "left" }
    );
    doc.text(
      `${form.code}  •  ${isFa ? `صفحه ${i} از ${pageCount}` : `Page ${i} of ${pageCount}`}`,
      isFa ? marginX : pageWidth - marginX,
      footerY + 1,
      { align: isFa ? "left" : "right" }
    );
  }

  const arrBuf = doc.output("arraybuffer");
  const bytes = new Uint8Array(arrBuf);
  const blob = new Blob([bytes], { type: "application/pdf" });
  const finishedAt = typeof performance !== "undefined" ? performance.now() : Date.now();

  return {
    blob,
    bytes,
    pageCount,
    durationMs: Math.round((finishedAt - startedAt) * 10) / 10,
    templateVersion: versionLabel,
  };
}
