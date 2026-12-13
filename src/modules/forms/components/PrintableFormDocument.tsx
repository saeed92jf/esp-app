"use client";

import React from "react";
import { FileText, Table as Table2 } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import type {
  ApprovalHistoryItem,
  EmployeeLookup,
  DepartmentLookup,
  FormDetail,
  FormFieldDef,
  FormSectionDef,
  SubmissionAttachmentItem,
  SubmissionDetail,
} from "../types/forms.types";

interface PrintableFormDocumentProps {
  form: FormDetail;
  submission?: SubmissionDetail | null;
  values: Record<string, unknown>;
  visibility: Record<string, boolean>;
  docLocale: "fa" | "en";
  paperSize: "A4" | "A5" | "Letter";
  orientation: "portrait" | "landscape";
  employees: EmployeeLookup[];
  departments: DepartmentLookup[];
  attachments?: SubmissionAttachmentItem[];
  approvalHistory?: ApprovalHistoryItem[];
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

export const PrintableFormDocument = React.forwardRef<HTMLDivElement, PrintableFormDocumentProps>(
  function PrintableFormDocument(
    {
      form,
      submission,
      values,
      visibility,
      docLocale,
      paperSize,
      orientation,
      employees,
      departments,
      attachments = [],
      approvalHistory = [],
    },
    ref
  ) {
    const isFa = docLocale === "fa";
    const [viewMode, setViewMode] = React.useState<"tabular" | "letter">("tabular");
    const approvalTasks = submission?.approval_tasks || [];
    const version = submission?.form_version || form.published_version || form.active_version;
    const sections: FormSectionDef[] = version?.sections || [];
    const fields: FormFieldDef[] = (version?.fields || []).filter(
      (f) => visibility[f.field_key] !== false
    );

    const resolveFieldText = (f: FormFieldDef): string => {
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

      if (f.field_type === "currency" || f.field_type === "calculated" || f.field_type === "decimal" || f.field_type === "number") {
        const num = Number(raw);
        if (!Number.isNaN(num)) {
          return new Intl.NumberFormat(isFa ? "fa-IR" : "en-US").format(num);
        }
      }

      if (f.field_type === "employee_selector" || f.field_type === "user_selector") {
        const emp = employees.find((e) => e.id === String(raw) || e.email === String(raw));
        if (emp) {
          return isFa ? emp.fullNameFa || emp.fullName || emp.name || emp.email || String(raw) : emp.fullName || emp.name || emp.email || String(raw);
        }
      }

      if (f.field_type === "department_selector") {
        const dept = departments.find((d) => d.id === String(raw) || d.code === String(raw));
        if (dept) {
          return isFa ? dept.nameFa : dept.nameEn;
        }
      }

      if (Array.isArray(raw)) {
        const opts = f.options?.items || [];
        return raw
          .map((item) => {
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
    };

    const ungroupedFields = fields.filter(
      (f) => !f.section_key || !sections.some((s) => s.section_key === f.section_key)
    );

    const groupedSections = sections.map((sec) => ({
      section: sec,
      items: fields
        .filter((f) => f.section_key === sec.section_key)
        .sort((a, b) => a.sort_order - b.sort_order),
    }));

    const titleText = isFa ? form.title_fa || form.title_en : form.title_en || form.title_fa;
    const deptText = isFa
      ? form.department_name_fa || form.department_name_en || "—"
      : form.department_name_en || form.department_name_fa || "—";

    const valByKey = (key: string): string => {
      const fld = fields.find((x) => x.field_key === key);
      return fld ? resolveFieldText(fld) : "—";
    };

    const applicantDisplay =
      (submission?.applicant_name_fa && isFa ? submission.applicant_name_fa : submission?.applicant_name) ||
      valByKey("applicant_employee");
    const deptDisplay = submission?.department_name || valByKey("applicant_department") || deptText;
    const dateDisplay =
      valByKey("request_date") !== "—"
        ? valByKey("request_date")
        : valByKey("doc_date") !== "—"
        ? valByKey("doc_date")
        : formatDateForDoc(submission?.submitted_at || submission?.created_at || new Date().toISOString(), isFa);

    const renderOfficialLetterBody = () => {
      const codeUpper = (form.code || "").toUpperCase();
      const nonSigFields = fields.filter(
        (f) =>
          f.field_type !== "signature" &&
          f.field_type !== "divider" &&
          f.field_type !== "section_header" &&
          f.field_type !== "description" &&
          f.field_type !== "repeating_table"
      );
      const tableFields = fields.filter((f) => f.field_type === "repeating_table");

      let salutation = isFa ? "مدیریت محترم / مسئولین ذی‌ربط،" : "To Whom It May Concern,";
      const paragraphs: string[] = [];

      if (codeUpper === "ESP-FR-229" && isFa) {
        const mgr = valByKey("recipient_manager");
        salutation = mgr && mgr !== "—" ? `جناب آقای / سرکار خانم ${mgr} — مدیریت محترم` : "مدیریت محترم،";
        paragraphs.push(
          `با سلام و احترام، اینجانب ${applicantDisplay} شاغل در واحد ${deptDisplay}، بدین‌وسیله درخواست دریافت مساعده به مبلغ ${valByKey("amount_irr")} ریال (به حروف: ${valByKey("amount_words")}) جهت نیاز در تاریخ ${valByKey("needed_date")} را دارم.`
        );
        const desc = valByKey("description");
        if (desc && desc !== "—") {
          paragraphs.push(`توضیحات تکمیلی: ${desc}`);
        }
        paragraphs.push(
          "لذا خواهشمند است در صورت امکان با درخواست اینجانب موافقت و دستور لازم جهت اقدام به واحد امور مالی صادر فرمایید."
        );
      } else if (codeUpper === "ESP-FR-144" && isFa) {
        salutation = "مدیریت محترم منابع انسانی و مدیرعامل محترم،";
        paragraphs.push(
          `با سلام و احترام، اینجانب ${applicantDisplay} (فرزند ${valByKey("father_name")}) شاغل در واحد ${deptDisplay}، ضمن مطالعه و پذیرش ضوابط اخذ وام شرکت (ESP-WI-008)، درخواست دریافت وام پرسنلی به مبلغ ${valByKey("loan_amount")} ریال با بازپرداخت ${valByKey("repayment_months")} قسط ماهانه (برآورد هر قسط: ${valByKey("monthly_installment")} ریال) را دارم.`
        );
        const desc = valByKey("description");
        if (desc && desc !== "—") {
          paragraphs.push(`علت و توضیحات درخواست: ${desc}`);
        }
        paragraphs.push("پیشاپیش از حسن توجه و مساعدت جنابعالی کمال تشکر را دارم.");
      } else if (codeUpper === "ESP-FR-222" && isFa) {
        salutation = "سرپرست / مدیر محترم واحد و امور اداری،";
        paragraphs.push(
          `با سلام و احترام، اینجانب ${applicantDisplay} (شماره پرسنلی ${valByKey("personnel_code")}) شاغل در واحد ${deptDisplay}، درخواست استفاده از مرخصی ${valByKey("leave_type")} به مدت ${valByKey("leave_days")} روز از تاریخ ${valByKey("start_date")} تا تاریخ ${valByKey("end_date")} را دارم.`
        );
        const subEmp = valByKey("substitute_employee");
        if (subEmp && subEmp !== "—") {
          paragraphs.push(`در مدت مرخصی، همکار گرامی ${subEmp} به عنوان جانشین اینجانب امور محوله را پیگیری خواهند نمود.`);
        }
        const notes = valByKey("notes");
        if (notes && notes !== "—") {
          paragraphs.push(`توضیحات: ${notes}`);
        }
      } else if (codeUpper === "ESP-FR-223" && isFa) {
        salutation = "سرپرست / مدیر محترم واحد و امور اداری،";
        paragraphs.push(
          `با سلام و احترام، اینجانب ${applicantDisplay} (شماره پرسنلی ${valByKey("personnel_code")}) شاغل در واحد ${deptDisplay}، درخواست مرخصی ساعتی در تاریخ ${valByKey("leave_date")} به مدت ${valByKey("hours_count")} ساعت (از ساعت ${valByKey("from_time")} تا ${valByKey("to_time")}) را دارم.`
        );
        const reason = valByKey("reason");
        if (reason && reason !== "—") {
          paragraphs.push(`علت و توضیحات: ${reason}`);
        }
      } else {
        paragraphs.push(
          isFa
            ? `با سلام و احترام، به پیوست درخواست / سند «${titleText}» از طرف ${applicantDisplay} (واحد ${deptDisplay}) در تاریخ ${dateDisplay} به شرح ذیل جهت بررسی و اقدام مقتضی تقدیم می‌گردد:`
            : `Dear Sir/Madam, please find below the details of '${titleText}' submitted by ${applicantDisplay} (${deptDisplay}) on ${dateDisplay} for your review and action:`
        );
      }

      return (
        <div className="border border-slate-300 rounded-md p-5 sm:p-7 bg-white space-y-4 mb-5 leading-7 text-xs sm:text-[13px] text-slate-900">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3 text-[11px] text-slate-600">
            <div>
              <span className="font-semibold">{isFa ? "موضوع:" : "Subject:"}</span>{" "}
              <span className="font-bold text-slate-900">{titleText}</span>
            </div>
            <div>
              <span className="font-semibold">{isFa ? "تاریخ:" : "Date:"}</span> {dateDisplay}
            </div>
          </div>

          <p className="font-semibold text-slate-900">{salutation}</p>

          {paragraphs.map((p, idx) => (
            <p key={idx} className="text-justify text-slate-800 whitespace-pre-wrap">
              {p}
            </p>
          ))}

          {/* Plain-text list of filled details for universal forms (or extra fields) */}
          {!["ESP-FR-229", "ESP-FR-144", "ESP-FR-222", "ESP-FR-223"].includes(codeUpper) && nonSigFields.length > 0 && (
            <div className="space-y-1.5 pt-1 border-t border-slate-100">
              {nonSigFields.map((f) => {
                const v = resolveFieldText(f);
                if (!v || v === "—") return null;
                return (
                  <p key={f.field_key} className="text-xs text-slate-800">
                    <span className="font-semibold text-slate-700">• {isFa ? f.label_fa : f.label_en}: </span>
                    <span className="whitespace-pre-wrap">{v}</span>
                  </p>
                );
              })}
            </div>
          )}

          {tableFields.length > 0 && (
            <div className="pt-2 space-y-3">{renderFieldGrid(tableFields)}</div>
          )}

          <p className="pt-2 font-medium text-slate-800">
            {isFa ? "با تشکر و احترام" : "Sincerely,"}
          </p>
        </div>
      );
    };

    const renderFieldGrid = (list: FormFieldDef[]) => {
      return (
        <div className="grid grid-cols-12 gap-2.5">
          {list.map((f) => {
            if (f.field_type === "divider") {
              return <div key={f.field_key} className="col-span-12 border-t border-slate-300 my-1" />;
            }
            if (f.field_type === "section_header") {
              return (
                <div key={f.field_key} className="col-span-12 pt-2 pb-1 border-b border-slate-400 font-bold text-xs text-slate-800">
                  {isFa ? f.label_fa : f.label_en}
                </div>
              );
            }
            if (f.field_type === "description") {
              return (
                <div key={f.field_key} className="col-span-12 rounded border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
                  {isFa ? f.description_fa || f.label_fa : f.description_en || f.label_en}
                </div>
              );
            }
            if (f.field_type === "repeating_table") {
              const cols = f.table_columns || [];
              const rows = Array.isArray(values[f.field_key])
                ? (values[f.field_key] as Array<Record<string, unknown>>)
                : [];
              return (
                <div key={f.field_key} className="col-span-12 mt-1">
                  <div className="text-[11px] font-semibold text-slate-700 mb-1">
                    {isFa ? f.label_fa : f.label_en}
                  </div>
                  <table className="w-full border-collapse text-[11px]">
                    <thead>
                      <tr className="bg-slate-100">
                        <th className="border border-slate-300 px-2 py-1 text-center w-8">#</th>
                        {cols.map((c) => (
                          <th key={c.key} className="border border-slate-300 px-2 py-1 text-start font-semibold">
                            {isFa ? c.label_fa : c.label_en}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.length === 0 ? (
                        <tr>
                          <td colSpan={cols.length + 1} className="border border-slate-300 px-2 py-2 text-center text-slate-400">
                            {isFa ? "ردیفی ثبت نشده است" : "No rows recorded"}
                          </td>
                        </tr>
                      ) : (
                        rows.map((row, idx) => (
                          <tr key={idx}>
                            <td className="border border-slate-300 px-2 py-1 text-center">{idx + 1}</td>
                            {cols.map((c) => (
                              <td key={c.key} className="border border-slate-300 px-2 py-1">
                                {String(row[c.key] ?? "—")}
                              </td>
                            ))}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              );
            }

            const spanClass =
              f.width === "quarter"
                ? "col-span-3"
                : f.width === "third"
                ? "col-span-4"
                : f.width === "half"
                ? "col-span-6"
                : f.width === "two_thirds"
                ? "col-span-8"
                : "col-span-12";

            const rawVal = values[f.field_key];
            const isDataUrlSig = f.field_type === "signature" && typeof rawVal === "string" && rawVal.startsWith("data:image/");

            return (
              <div key={f.field_key} className={`${spanClass} border border-slate-200 rounded px-2.5 py-1.5 bg-white`}>
                <div className="text-[10px] font-medium text-slate-500 mb-0.5">
                  {isFa ? f.label_fa : f.label_en}
                </div>
                {isDataUrlSig ? (
                  <img src={String(rawVal)} alt="Signature" className="h-12 object-contain" />
                ) : (
                  <div className="text-xs font-medium text-slate-900 whitespace-pre-wrap break-words">
                    {resolveFieldText(f)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      );
    };

    return (
      <div
        ref={ref}
        dir={isFa ? "rtl" : "ltr"}
        className="bg-white text-slate-900 p-6 sm:p-8 mx-auto shadow-sm border border-slate-200 print:shadow-none print:border-0 print:p-0"
        style={{
          fontFamily: isFa ? "Shabnam, Tahoma, sans-serif" : "Inter, Arial, sans-serif",
          maxWidth: orientation === "landscape" ? "270mm" : "200mm",
        }}
      >
        <style>{`
          @media print {
            @page {
              size: ${paperSize} ${orientation};
              margin: 12mm;
            }
            thead { display: table-header-group; }
            tr, .avoid-break { break-inside: avoid; page-break-inside: avoid; }
          }
        `}</style>

        {/* View Mode Switcher (Hidden in Print) */}
        <div className="print:hidden mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
          <span className="font-medium text-slate-600">
            {isFa ? "نحوه نمایش سند:" : "Document View Mode:"}
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              size="xs"
              variant={viewMode === "tabular" ? "default" : "outline"}
              onClick={() => setViewMode("tabular")}
            >
              <Table2 className="size-3.5" />
              {isFa ? "نمایش جدولی" : "Tabular View"}
            </Button>
            <Button
              type="button"
              size="xs"
              variant={viewMode === "letter" ? "default" : "outline"}
              onClick={() => setViewMode("letter")}
            >
              <FileText className="size-3.5" />
              {isFa ? "نامه اداری (متن خالص)" : "Official Letter"}
            </Button>
          </div>
        </div>

        {/* ISO Controlled Document Header */}
        <table className="w-full border-collapse border border-slate-400 mb-4 text-xs">
          <tbody>
            <tr>
              <td rowSpan={3} className="border border-slate-400 p-3 w-32 text-center align-middle bg-slate-50">
                <div className="font-bold text-sm tracking-wide text-slate-900">EUROSLOT PARS</div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  {isFa ? "شرکت یورواسلات پارس" : "ISO 9001:2015 QMS"}
                </div>
              </td>
              <td rowSpan={3} className="border border-slate-400 p-3 text-center align-middle">
                <div className="text-sm font-bold text-slate-900">{titleText}</div>
                <div className="text-[11px] text-slate-500 mt-1">
                  {isFa ? form.title_en : form.title_fa}
                </div>
              </td>
              <td className="border border-slate-400 px-2.5 py-1 w-48">
                <span className="text-slate-500">{isFa ? "کد مدرک:" : "Doc Code:"}</span>{" "}
                <span className="font-mono font-bold">{form.code}</span>
              </td>
            </tr>
            <tr>
              <td className="border border-slate-400 px-2.5 py-1">
                <span className="text-slate-500">{isFa ? "شماره ثبت:" : "Submission No.:"}</span>{" "}
                <span className="font-mono font-semibold">
                  {submission?.submission_number || (isFa ? "پیش‌نویس" : "DRAFT")}
                </span>
              </td>
            </tr>
            <tr>
              <td className="border border-slate-400 px-2.5 py-1">
                <span className="text-slate-500">{isFa ? "بازنگری / تاریخ:" : "Rev / Date:"}</span>{" "}
                <span className="font-semibold">
                  {version?.revision_label || form.latest_revision} —{" "}
                  {formatDateForDoc(submission?.submitted_at || submission?.created_at || new Date().toISOString(), isFa)}
                </span>
              </td>
            </tr>
          </tbody>
        </table>

        {/* Applicant & Department Meta Bar */}
        <div className="grid grid-cols-3 gap-2 border border-slate-300 rounded px-3 py-2 mb-4 bg-slate-50/70 text-xs">
          <div>
            <span className="text-slate-500">{isFa ? "متقاضی:" : "Applicant:"}</span>{" "}
            <span className="font-semibold">
              {submission?.applicant_name_fa && isFa
                ? submission.applicant_name_fa
                : submission?.applicant_name || "—"}
            </span>
          </div>
          <div>
            <span className="text-slate-500">{isFa ? "واحد:" : "Department:"}</span>{" "}
            <span className="font-semibold">{submission?.department_name || deptText}</span>
          </div>
          <div>
            <span className="text-slate-500">{isFa ? "وضعیت:" : "Status:"}</span>{" "}
            <span className="font-semibold uppercase">{submission?.status || "DRAFT"}</span>
          </div>
        </div>

        {viewMode === "letter" ? (
          renderOfficialLetterBody()
        ) : (
          <>
            {/* Grouped Sections */}
            {groupedSections.map(
              ({ section, items }) =>
                items.length > 0 && (
                  <div key={section.section_key} className="mb-4 avoid-break">
                    <div className="bg-slate-800 text-white text-xs font-semibold px-3 py-1.5 rounded-t">
                      {isFa ? section.title_fa : section.title_en}
                    </div>
                    <div className="border border-t-0 border-slate-300 rounded-b p-2.5 bg-slate-50/40">
                      {renderFieldGrid(items)}
                    </div>
                  </div>
                )
            )}

            {/* Ungrouped Fields if any */}
            {ungroupedFields.length > 0 && (
              <div className="mb-4">{renderFieldGrid(ungroupedFields)}</div>
            )}
          </>
        )}

        {/* Attachments */}
        {attachments.length > 0 && (
          <div className="mb-4 avoid-break">
            <div className="text-xs font-bold text-slate-700 mb-1">
              {isFa ? "پیوست‌ها و مستندات:" : "Attached Files:"}
            </div>
            <ul className="list-disc list-inside text-[11px] text-slate-700">
              {attachments.map((att) => (
                <li key={att.id}>
                  {att.original_filename} ({Math.max(1, Math.round(att.file_size / 1024))} KB)
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Approval History */}
        {approvalHistory.length > 0 && (
          <div className="mt-5 avoid-break">
            <div className="text-xs font-bold text-slate-800 mb-1.5">
              {isFa ? "سابقه گردش تأیید و ارجاعات" : "Approval Workflow & Referral Trail"}
            </div>
            <table className="w-full border-collapse text-[11px]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-300 px-2 py-1 text-start">{isFa ? "مرحله" : "Step"}</th>
                  <th className="border border-slate-300 px-2 py-1 text-start">{isFa ? "اقدام‌کننده" : "Actor"}</th>
                  <th className="border border-slate-300 px-2 py-1 text-start">{isFa ? "اقدام" : "Action"}</th>
                  <th className="border border-slate-300 px-2 py-1 text-start">{isFa ? "توضیحات" : "Comments"}</th>
                  <th className="border border-slate-300 px-2 py-1 text-start">{isFa ? "تاریخ" : "Date"}</th>
                </tr>
              </thead>
              <tbody>
                {approvalHistory.map((h) => (
                  <tr key={h.id}>
                    <td className="border border-slate-300 px-2 py-1">{h.step_name || "—"}</td>
                    <td className="border border-slate-300 px-2 py-1 font-medium">{h.actor_name}</td>
                    <td className="border border-slate-300 px-2 py-1 uppercase font-semibold">{h.action}</td>
                    <td className="border border-slate-300 px-2 py-1">{h.comment || "—"}</td>
                    <td className="border border-slate-300 px-2 py-1">{formatDateForDoc(h.created_at, isFa)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Bottom Signature Boxes (Applicant + Each Workflow Approval Step) */}
        <div className="mt-5 avoid-break">
          <div className="text-xs font-bold text-slate-800 mb-2">
            {isFa ? "امضاها و تأییدات مراحل" : "Official Signatures & Approvals"}
          </div>
          <div
            className="grid gap-3"
            style={{
              gridTemplateColumns: `repeat(${Math.min(4, Math.max(2, 1 + approvalTasks.length))}, minmax(0, 1fr))`,
            }}
          >
            <div className="border border-slate-300 rounded p-2.5 text-center bg-slate-50/40 flex flex-col justify-between min-h-[104px]">
              <div className="text-[11px] font-semibold text-slate-600">
                {isFa ? "متقاضی / درخواست‌کننده" : "Applicant"}
              </div>
              <div className="my-1.5 flex items-center justify-center min-h-[42px]">
                {typeof values.applicant_signature === "string" && values.applicant_signature.startsWith("data:image/") ? (
                  <img src={values.applicant_signature} alt="Applicant signature" className="h-11 object-contain" />
                ) : (
                  <span className="text-[10px] text-slate-400 italic">{isFa ? "محل امضا" : "Signature"}</span>
                )}
              </div>
              <div className="text-[10px] text-slate-700 font-medium">
                {submission?.applicant_name_fa && isFa ? submission.applicant_name_fa : submission?.applicant_name || "—"}
              </div>
              <div className="text-[9px] text-slate-500">
                {formatDateForDoc(submission?.submitted_at || submission?.created_at, isFa)}
              </div>
            </div>

            {approvalTasks.map((task) => {
              const hasSig = typeof task.signature_data === "string" && task.signature_data.startsWith("data:image/");
              return (
                <div
                  key={task.id}
                  className="border border-slate-300 rounded p-2.5 text-center bg-slate-50/40 flex flex-col justify-between min-h-[104px]"
                >
                  <div className="text-[11px] font-semibold text-slate-600">
                    {isFa ? task.step_name_fa : task.step_name_en}
                  </div>
                  <div className="my-1.5 flex items-center justify-center min-h-[42px]">
                    {hasSig ? (
                      <img src={String(task.signature_data)} alt="Approver signature" className="h-11 object-contain" />
                    ) : (
                      <span className="text-[10px] text-slate-400 italic">
                        {task.status === "approved"
                          ? isFa
                            ? "تأیید سیستمی"
                            : "Digitally Approved"
                          : isFa
                          ? "در انتظار امضا"
                          : "Pending"}
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-700 font-medium">{task.approver_name || task.approver_id}</div>
                  <div className="text-[9px] text-slate-500">
                    {task.acted_at ? formatDateForDoc(task.acted_at, isFa) : isFa ? "در انتظار اقدام" : "Pending"}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-6 pt-2 border-t border-slate-300 flex items-center justify-between text-[10px] text-slate-500">
          <span>{isFa ? "سیستم یکپارچه فرم‌های سازمانی یورواسلات پارس (ESP CORE)" : "Euroslot Pars Organizational Forms — ESP CORE"}</span>
          <span>{form.code}</span>
        </div>
      </div>
    );
  }
);
