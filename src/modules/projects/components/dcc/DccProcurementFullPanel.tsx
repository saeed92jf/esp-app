// src/modules/projects/components/dcc/DccProcurementFullPanel.tsx
"use client";

import React, { useState, useRef } from "react";
import {
  ShoppingCart,
  Plus,
  Trash as Trash2,
  LinkSimple,
  DownloadSimple,
  ArrowRight,
  CheckCircle,
  ListChecks,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type {
  DccSuiteData,
  DccProcurementDoc,
  DccVpisItem,
  DccDeleteRequest,
} from "./dcc.types";

interface Props {
  suite: DccSuiteData;
  vdisDocOptions: ComboboxOption[];
  isRtl: boolean;
  onSaveSuite: (next: DccSuiteData, msg?: string) => Promise<boolean>;
  onRequestDelete: (req: DccDeleteRequest) => void;
}

const STAGE_META: {
  key: DccProcurementDoc["stage"];
  en: string;
  fa: string;
  pct: number;
}[] = [
  { key: "draft", en: "1. Draft / MTO", fa: "۱. پیش‌نویس / MTO", pct: 15 },
  { key: "issued_to_procurement", en: "2. Sent to PPMS", fa: "۲. ارسال به خرید", pct: 35 },
  { key: "offers_received", en: "3. Vendor Offers", fa: "۳. پیشنهاد وندور", pct: 60 },
  { key: "tbe_ready", en: "4. TBE / TBA", fa: "۴. ارزیابی فنی", pct: 85 },
  { key: "awarded", en: "5. Awarded", fa: "۵. نهایی / سفارش", pct: 100 },
];

export function DccProcurementFullPanel({
  suite,
  vdisDocOptions,
  isRtl,
  onSaveSuite,
  onRequestDelete,
}: Props) {
  const [subTab, setSubTab] = useState<"packages" | "vpis">("packages");

  // MR/MTO form
  const [docNo, setDocNo] = useState("");
  const [docType, setDocType] = useState<DccProcurementDoc["docType"]>("MR");
  const [title, setTitle] = useState("");
  const [linkedDoc, setLinkedDoc] = useState("");
  const [vendorName, setVendorName] = useState("");
  const [bomCount, setBomCount] = useState(0);
  const bomFileRef = useRef<HTMLInputElement>(null);

  // VPIS form
  const [vpVendor, setVpVendor] = useState("");
  const [vpMr, setVpMr] = useState("");
  const [vpCode, setVpCode] = useState("");
  const [vpTitle, setVpTitle] = useState("");
  const [vpPlanned, setVpPlanned] = useState("");

  const vpisItems = suite.vpisItems || [];

  const handleAddPkg = async () => {
    if (!docNo.trim() || !title.trim()) {
      toast.error(isRtl ? "شماره و عنوان مدرک خرید الزامی است." : "Doc No. and title required.");
      return;
    }
    const item: DccProcurementDoc = {
      id: `proc_${Date.now()}`,
      docNo: docNo.trim(),
      docType,
      title: title.trim(),
      linkedDocs: linkedDoc.trim() || undefined,
      vendorName: vendorName.trim() || undefined,
      bomCount: Math.max(0, bomCount || 0),
      stage: "draft",
      date: new Date().toISOString().slice(0, 10),
    };
    const ok = await onSaveSuite(
      { ...suite, procurementDocs: [item, ...suite.procurementDocs] },
      isRtl ? "بسته خرید ثبت شد." : "Procurement package added."
    );
    if (ok) {
      setDocNo("");
      setTitle("");
      setLinkedDoc("");
      setVendorName("");
      setBomCount(0);
    }
  };

  const handleImportBomCsv = async (file: File) => {
    try {
      const text = await file.text();
      const rowCount = Math.max(
        0,
        text.split(/\r?\n/).filter((l) => l.trim().length > 0).length - 1
      );
      setBomCount(rowCount);
      toast.success(
        isRtl ? `${rowCount} قلم از فایل BOM خوانده شد.` : `Counted ${rowCount} BOM line items from CSV.`
      );
    } catch {
      toast.error(isRtl ? "خطا در خواندن فایل CSV" : "Failed to read CSV");
    }
  };

  const handleGenerateEval = async (mr: DccProcurementDoc, evalType: "TBE" | "TBA") => {
    const evalDoc: DccProcurementDoc = {
      id: `proc_ev_${Date.now()}`,
      docNo: `${mr.docNo}-${evalType}`,
      docType: evalType,
      title: `${evalType} for ${mr.title}`,
      linkedDocs: mr.docNo,
      vendorName: mr.vendorName,
      bomCount: mr.bomCount,
      stage: "tbe_ready",
      date: new Date().toISOString().slice(0, 10),
    };
    await onSaveSuite(
      { ...suite, procurementDocs: [evalDoc, ...suite.procurementDocs] },
      isRtl ? `مدرک ${evalType} ساخته شد.` : `Generated ${evalDoc.docNo}.`
    );
  };

  const handleAddVpis = async () => {
    if (!vpVendor.trim() || !vpCode.trim() || !vpTitle.trim()) {
      toast.error(isRtl ? "نام وندور، کد مدرک و عنوان الزامی است." : "Vendor, code & title required.");
      return;
    }
    const item: DccVpisItem = {
      id: `vp_${Date.now()}`,
      vendorName: vpVendor.trim(),
      mrNo: vpMr.trim() || undefined,
      docCode: vpCode.trim(),
      title: vpTitle.trim(),
      plannedDate: vpPlanned || undefined,
      status: "pending",
    };
    const ok = await onSaveSuite(
      { ...suite, vpisItems: [item, ...vpisItems] },
      isRtl ? "مدرک وندور به VPIS اضافه شد." : "Added to VPIS."
    );
    if (ok) {
      setVpCode("");
      setVpTitle("");
      setVpPlanned("");
    }
  };

  const mrOptions: ComboboxOption[] = suite.procurementDocs
    .filter((p) => p.docType === "MR" || p.docType === "MTO")
    .map((p) => ({ value: p.docNo, label: p.docNo, hint: p.title }));

  return (
    <div className="space-y-4">
      {/* Visual 5-Step Purchase Engineering Pipeline */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {STAGE_META.map((s, idx) => {
          const cnt = suite.procurementDocs.filter((p) => p.stage === s.key).length;
          return (
            <div key={s.key} className="p-2.5 rounded-2xl border border-border/60 bg-background flex items-center justify-between gap-1.5">
              <div className="min-w-0">
                <span className="text-[10.5px] font-bold text-foreground block truncate">{isRtl ? s.fa : s.en}</span>
                <span className="text-[10px] text-muted-foreground fa-num">{cnt} {isRtl ? "بسته" : "pkg"} · {s.pct}%</span>
              </div>
              {idx < 4 ? <ArrowRight className="size-3.5 text-muted-foreground shrink-0" /> : <CheckCircle className="size-3.5 text-emerald-500 shrink-0" weight="fill" />}
            </div>
          );
        })}
      </div>

      {/* Sub-tab switcher */}
      <div className="flex items-center gap-1.5">
        <Button type="button" size="sm" variant={subTab === "packages" ? "default" : "outline"} onClick={() => setSubTab("packages")} className="h-8 rounded-xl text-xs font-bold gap-1.5">
          <ShoppingCart className="size-3.5" />
          <span>{isRtl ? "مدارک خرید (MTO / MR / TBE / TBA)" : "Procurement Packages"}</span>
        </Button>
        <Button type="button" size="sm" variant={subTab === "vpis" ? "default" : "outline"} onClick={() => setSubTab("vpis")} className="h-8 rounded-xl text-xs font-bold gap-1.5">
          <ListChecks className="size-3.5" />
          <span>{isRtl ? "شاخص مدارک وندور (VPIS)" : "Vendor Docs (VPIS)"}</span>
          {vpisItems.length > 0 && <span className="px-1.5 py-0.5 rounded-full bg-muted text-[9.5px] fa-num">{vpisItems.length}</span>}
        </Button>
      </div>

      {subTab === "packages" && (
        <div className="space-y-3">
          <div className="p-3.5 rounded-2xl bg-muted/25 border border-border/50 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
            <div className="sm:col-span-2 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">Type</span>
              <Combobox options={[{ value: "MTO", label: "MTO" }, { value: "MR", label: "MR" }, { value: "TBE", label: "TBE" }, { value: "TBA", label: "TBA" }]} value={docType} onChange={(v) => setDocType((v as DccProcurementDoc["docType"]) || "MR")} showSearch={false} allowClear={false} className="h-9 rounded-xl bg-background text-xs" />
            </div>
            <div className="sm:col-span-2 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">Doc No. *</span>
              <Input dir="ltr" value={docNo} onChange={(e) => setDocNo(e.target.value)} placeholder="MR-001" className="h-9 rounded-xl bg-background font-mono text-xs" />
            </div>
            <div className="sm:col-span-3 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "عنوان *" : "Title *"}</span>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="SS316L Plates & Hardware" className="h-9 rounded-xl bg-background text-xs" />
            </div>
            <div className="sm:col-span-3 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "لینک به مدرک فنی (MDR)" : "Link Tech Doc"}</span>
              <Combobox options={vdisDocOptions} value={linkedDoc} onChange={(v) => setLinkedDoc(v || "")} placeholder="Link VDIS doc..." className="h-9 rounded-xl bg-background font-mono text-xs" allowClear creatable />
            </div>
            <div className="sm:col-span-2 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "وندور" : "Vendor"}</span>
              <Input value={vendorName} onChange={(e) => setVendorName(e.target.value)} placeholder="Optional..." className="h-9 rounded-xl bg-background text-xs" />
            </div>
            <div className="sm:col-span-2 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">BOM Items</span>
              <div className="flex gap-1">
                <Input type="number" min={0} value={bomCount} onChange={(e) => setBomCount(Number(e.target.value) || 0)} className="h-9 rounded-xl bg-background text-center fa-num text-xs" />
                <input ref={bomFileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleImportBomCsv(f); e.target.value = ""; }} />
                <Button type="button" variant="outline" size="icon" onClick={() => bomFileRef.current?.click()} title="Import BOM CSV" className="h-9 w-9 rounded-xl shrink-0">
                  <DownloadSimple className="size-4" />
                </Button>
              </div>
            </div>
            <div className="sm:col-span-2">
              <Button type="button" onClick={handleAddPkg} className="w-full h-9 rounded-xl text-xs font-bold gap-1">
                <Plus className="size-4" />
                <span>{isRtl ? "ثبت بسته" : "Add Package"}</span>
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-border/60">
            <table className="w-full text-xs">
              <thead className="bg-muted/40 text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 text-start font-bold">Type</th>
                  <th className="px-3 py-2 text-start font-bold">Doc No.</th>
                  <th className="px-3 py-2 text-start font-bold">{isRtl ? "عنوان و لینک فنی" : "Title & Linked Doc"}</th>
                  <th className="px-3 py-2 text-center font-bold">BOM</th>
                  <th className="px-3 py-2 text-start font-bold">Stage / Progress</th>
                  <th className="px-3 py-2 text-end font-bold">{isRtl ? "ارزیابی" : "Actions"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40 bg-background">
                {suite.procurementDocs.length === 0 ? (
                  <tr><td colSpan={6} className="py-8 text-center text-muted-foreground">No MTO / MR / TBE / TBA packages yet.</td></tr>
                ) : suite.procurementDocs.map((p) => {
                  const stagePct = STAGE_META.find((s) => s.key === p.stage)?.pct || 15;
                  return (
                    <tr key={p.id}>
                      <td className="px-3 py-2"><span className="px-2 py-0.5 rounded bg-primary/10 text-primary font-mono font-bold text-[10px]">{p.docType}</span></td>
                      <td className="px-3 py-2 font-mono font-bold" dir="ltr">{p.docNo}</td>
                      <td className="px-3 py-2">
                        <span className="font-semibold block">{p.title}</span>
                        <div className="flex items-center gap-2 text-[10px] text-muted-foreground mt-0.5">
                          {p.linkedDocs && (
                            <span dir="ltr" className="inline-flex items-center gap-0.5 text-primary font-mono font-bold">
                              <LinkSimple className="size-3" />
                              {p.linkedDocs}
                            </span>
                          )}
                          {p.vendorName && <span>· {p.vendorName}</span>}
                        </div>
                      </td>
                      <td className="px-3 py-2 text-center fa-num">{p.bomCount || 0}</td>
                      <td className="px-3 py-2 min-w-[175px] space-y-1">
                        <Combobox
                          options={STAGE_META.map((s) => ({ value: s.key, label: isRtl ? s.fa : s.en }))}
                          value={p.stage}
                          onChange={(v) => v && onSaveSuite({ ...suite, procurementDocs: suite.procurementDocs.map((x) => x.id === p.id ? { ...x, stage: v as DccProcurementDoc["stage"] } : x) })}
                          showSearch={false}
                          allowClear={false}
                          className="h-7 rounded-lg text-[11px]"
                        />
                        <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden">
                          <div className={cn("h-full", stagePct === 100 ? "bg-emerald-500" : "bg-primary")} style={{ width: `${stagePct}%` }} />
                        </div>
                      </td>
                      <td className="px-2 py-2">
                        <div className="flex items-center justify-end gap-1">
                          {p.docType === "MR" && (
                            <>
                              <Button type="button" size="sm" variant="outline" onClick={() => handleGenerateEval(p, "TBE")} className="h-7 px-2 rounded-lg text-[10px] font-bold">
                                +TBE
                              </Button>
                              <Button type="button" size="sm" variant="outline" onClick={() => handleGenerateEval(p, "TBA")} className="h-7 px-2 rounded-lg text-[10px] font-bold">
                                +TBA
                              </Button>
                            </>
                          )}
                          <Button type="button" variant="ghost" size="icon" onClick={() => onRequestDelete({ title: p.docNo, description: p.title, onConfirm: () => onSaveSuite({ ...suite, procurementDocs: suite.procurementDocs.filter((x) => x.id !== p.id) }, isRtl ? "مدرک خرید حذف شد." : "Procurement package deleted.") })} className="size-7 text-muted-foreground hover:text-destructive">
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === "vpis" && (
        <div className="space-y-3">
          <div className="p-3.5 rounded-2xl bg-muted/25 border border-border/50 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
            <div className="sm:col-span-2 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "نام وندور *" : "Vendor *"}</span>
              <Input value={vpVendor} onChange={(e) => setVpVendor(e.target.value)} placeholder="Vendor name..." className="h-9 rounded-xl bg-background text-xs" />
            </div>
            <div className="sm:col-span-2 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">MR No.</span>
              <Combobox options={mrOptions} value={vpMr} onChange={(v) => setVpMr(v || "")} placeholder="Link MR..." className="h-9 rounded-xl bg-background font-mono text-xs" allowClear creatable />
            </div>
            <div className="sm:col-span-2 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">Doc Code *</span>
              <Input dir="ltr" value={vpCode} onChange={(e) => setVpCode(e.target.value)} placeholder="VD-001" className="h-9 rounded-xl bg-background font-mono text-xs" />
            </div>
            <div className="sm:col-span-2 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "عنوان *" : "Title *"}</span>
              <Input value={vpTitle} onChange={(e) => setVpTitle(e.target.value)} placeholder="MTC / GA Drawing" className="h-9 rounded-xl bg-background text-xs" />
            </div>
            <div className="sm:col-span-2 space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground block">{isRtl ? "تاریخ برنامه" : "Planned"}</span>
              <Input type="date" dir="ltr" value={vpPlanned} onChange={(e) => setVpPlanned(e.target.value)} className="h-9 rounded-xl bg-background text-xs" />
            </div>
            <div className="sm:col-span-2">
              <Button type="button" onClick={handleAddVpis} className="w-full h-9 rounded-xl text-xs font-bold gap-1">
                <Plus className="size-4" />
                <span>{isRtl ? "ثبت در VPIS" : "Add VPIS"}</span>
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-border/60">
            <table className="w-full text-xs">
              <thead className="bg-muted/40 text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 text-start font-bold">Vendor</th>
                  <th className="px-3 py-2 text-start font-bold">MR</th>
                  <th className="px-3 py-2 text-start font-bold">Doc Code</th>
                  <th className="px-3 py-2 text-start font-bold">{isRtl ? "عنوان" : "Title"}</th>
                  <th className="px-3 py-2 text-start font-bold">{isRtl ? "برنامه‌ای" : "Planned"}</th>
                  <th className="px-3 py-2 text-start font-bold">Status</th>
                  <th className="px-2 py-2 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40 bg-background">
                {vpisItems.length === 0 ? (
                  <tr><td colSpan={7} className="py-8 text-center text-muted-foreground">No vendor documents in VPIS yet.</td></tr>
                ) : vpisItems.map((v) => (
                  <tr key={v.id}>
                    <td className="px-3 py-2 font-semibold">{v.vendorName}</td>
                    <td dir="ltr" className="px-3 py-2 font-mono text-muted-foreground">{v.mrNo || "—"}</td>
                    <td dir="ltr" className="px-3 py-2 font-mono font-bold text-primary">{v.docCode}</td>
                    <td className="px-3 py-2">{v.title}</td>
                    <td dir="ltr" className="px-3 py-2 font-mono text-[11px]">{v.plannedDate || "—"}</td>
                    <td className="px-3 py-2 min-w-[130px]">
                      <Combobox
                        options={[
                          { value: "pending", label: "Pending" },
                          { value: "received", label: "Received" },
                          { value: "under_review", label: "Under Review" },
                          { value: "commented", label: "Commented" },
                          { value: "approved", label: "Approved" },
                        ]}
                        value={v.status}
                        onChange={(val) => val && onSaveSuite({ ...suite, vpisItems: vpisItems.map((x) => x.id === v.id ? { ...x, status: val as DccVpisItem["status"] } : x) })}
                        showSearch={false}
                        allowClear={false}
                        className="h-7 rounded-lg text-[11px]"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <Button type="button" variant="ghost" size="icon" onClick={() => onRequestDelete({ title: v.docCode, description: `${v.vendorName} — ${v.title}`, onConfirm: () => onSaveSuite({ ...suite, vpisItems: vpisItems.filter((x) => x.id !== v.id) }, isRtl ? "مدرک وندور حذف شد." : "VPIS item deleted.") })} className="size-7 text-muted-foreground hover:text-destructive">
                        <Trash2 className="size-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
