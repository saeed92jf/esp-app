"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useLocale } from "next-intl";
import { PaperPlaneRight as Send, Plus, Laptop, Graph as Network, GraduationCap, Sparkle as Sparkles, ClipboardText as ClipboardList, Wrench, Clock, CheckCircle as CheckCircle2, WarningCircle as AlertCircle, XCircle, UserCheck, MagnifyingGlass as Search, FileText, Envelope as Mail, Buildings as Building2, CaretRight as ChevronRight, Tag, ShieldCheck, ArrowClockwise as RotateCw, ArrowLeft, PenNib as PenTool } from "@phosphor-icons/react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FormsService } from "@/modules/forms/services/forms.service";
import type { PersonalSignatureState } from "@/modules/forms/types/forms.types";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Combobox } from "@/components/ui/combobox";
import { cn } from "@/lib/utils";
import { api } from "@/services";
import { PendingRequest } from "@/modules/admin/types/admin.types";
import { getJalaliDate } from "@/components/ui/date-picker";

export type ServiceCategoryKey =
  | "equipment"
  | "network"
  | "training"
  | "software"
  | "administrative"
  | "other";

interface CategoryMeta {
  key: ServiceCategoryKey;
  labelFa: string;
  labelEn: string;
  icon: React.ComponentType<{ className?: string }>;
  colorClass: string;
  badgeBg: string;
}

const SERVICE_CATEGORIES: CategoryMeta[] = [
  {
    key: "equipment",
    labelFa: "تجهیزات و سخت‌افزار",
    labelEn: "Equipment & Hardware",
    icon: Laptop,
    colorClass: "text-blue-500 dark:text-blue-400",
    badgeBg: "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/25",
  },
  {
    key: "network",
    labelFa: "دسترسی به شبکه و سیستم‌ها",
    labelEn: "Network & Systems Access",
    icon: Network,
    colorClass: "text-cyan-500 dark:text-cyan-400",
    badgeBg: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/25",
  },
  {
    key: "training",
    labelFa: "آموزش و دوره‌های مهارتی",
    labelEn: "Training & Courses",
    icon: GraduationCap,
    colorClass: "text-amber-500 dark:text-amber-400",
    badgeBg: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25",
  },
  {
    key: "software",
    labelFa: "نرم‌افزار، لایسنس و ابزارها",
    labelEn: "Software & Licenses",
    icon: Wrench,
    colorClass: "text-indigo-500 dark:text-indigo-400",
    badgeBg: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/25",
  },
  {
    key: "administrative",
    labelFa: "امور اداری و خدمات عمومی",
    labelEn: "Administrative & General Services",
    icon: ClipboardList,
    colorClass: "text-emerald-500 dark:text-emerald-400",
    badgeBg: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
  },
  {
    key: "other",
    labelFa: "سایر نیازمندی‌ها",
    labelEn: "Other Requests",
    icon: Sparkles,
    colorClass: "text-purple-500 dark:text-purple-400",
    badgeBg: "bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/25",
  },
];

const TARGET_DEPARTMENTS = [
  { value: "IT", labelFa: "فناوری اطلاعات، شبکه و زیرساخت (IT)", labelEn: "IT & Infrastructure" },
  { value: "administration", labelFa: "امور اداری و منابع انسانی", labelEn: "Administration & HR" },
  { value: "engineering", labelFa: "مهندسی، طراحی و فنی", labelEn: "Engineering & Technical" },
  { value: "procurement", labelFa: "تدارکات و بازرگانی", labelEn: "Procurement & Commercial" },
  { value: "finance", labelFa: "امور مالی و حسابداری", labelEn: "Finance & Accounting" },
  { value: "factory", labelFa: "مدیریت کارخانه و خط تولید", labelEn: "Plant & Production" },
  { value: "other", labelFa: "سایر واحدها", labelEn: "Other Departments" },
];

interface ProfileRequestsSectionProps {
  user: any;
  isRtl: boolean;
}

export function ProfileRequestsSection({ user, isRtl }: ProfileRequestsSectionProps) {
  const locale = useLocale();
  const [requests, setRequests] = useState<PendingRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [sigState, setSigState] = useState<PersonalSignatureState | null>(null);
  const [requestingSig, setRequestingSig] = useState(false);

  useEffect(() => {
    FormsService.getMySignature()
      .then(setSigState)
      .catch(() => {});
  }, []);

  const handleRequestSignature = async () => {
    setRequestingSig(true);
    try {
      const res = await FormsService.requestMySignature();
      setSigState((prev) => ({
        has_signature: prev?.has_signature || false,
        data_url: prev?.data_url || null,
        updated_at: prev?.updated_at || null,
        pending_request: res.pending_request,
        requested_at: res.requested_at || null,
      }));
      toast.success(
        isRtl
          ? "درخواست ثبت امضای الکترونیک (PNG) برای مدیر سیستم ارسال شد."
          : "Electronic signature request sent to administrator."
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to request signature");
    } finally {
      setRequestingSig(false);
    }
  };

  // Filter & Search states
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "approved" | "completed" | "rejected">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRequest, setSelectedRequest] = useState<PendingRequest | null>(null);

  // New Request Form State
  const [category, setCategory] = useState<ServiceCategoryKey>("equipment");
  const [title, setTitle] = useState("");
  const [targetDepartment, setTargetDepartment] = useState("IT");
  const [priority, setPriority] = useState<"normal" | "high" | "urgent">("normal");
  const [description, setDescription] = useState("");

  const loadRequests = async () => {
    try {
      setIsLoading(true);
      const userEmail = user?.email || user?.personal?.email;
      const userIdent = user?.id || userEmail;
      const res = await api.admin.getPendingRequests({
        userId: userIdent,
        requestType: "service_request",
        includeRejected: true,
      } as any);

      // Filter organizational requests belonging to this user
      const userRequests = (res || []).filter((r) => {
        const matchesUser =
          (user?.id && String(r.userId || "").trim().toLowerCase() === String(user.id).trim().toLowerCase()) ||
          (userEmail && r.email?.toLowerCase() === userEmail.toLowerCase());
        const isServiceReq = !r.requestType || r.requestType === "service_request";
        return matchesUser && isServiceReq;
      });

      setRequests(userRequests);
    } catch (err) {
      console.warn("Failed to load user service requests:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const userIdent = user?.id || user?.email || user?.personal?.email;
    if (userIdent) {
      loadRequests();
    }
  }, [user?.id, user?.email, user?.personal?.email]);

  const handleSubmitNewRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error(isRtl ? "لطفاً عنوان درخواست را وارد فرمایید." : "Please enter the request title.");
      return;
    }
    if (!description.trim()) {
      toast.error(isRtl ? "لطفاً شرح درخواست را وارد فرمایید." : "Please provide a detailed description.");
      return;
    }

    try {
      setIsSubmitting(true);
      const selectedCat = SERVICE_CATEGORIES.find((c) => c.key === category);
      const reqId = `req-srv-${Math.floor(100000 + Math.random() * 900000)}`;

      const userEmail = user?.email || user?.personal?.email || "";
      const userName = user?.fullNameFa || user?.fullName || user?.name || user?.personal?.fullNameFa || user?.personal?.fullName || "کاربر سازمانی";
      const userPhone = user?.phone || user?.personal?.phone || "";
      const userDept = user?.department || user?.organizational?.department || "Engineering";
      const userCompany = user?.company || user?.organizational?.company || "Euroslot Pars";
      const userCompanyId = user?.companyId || user?.organizational?.companyId || "euroslot";

      const newReqPayload: Partial<PendingRequest> = {
        id: reqId,
        userId: user?.id,
        name: userName,
        fullName: user?.fullName || user?.name || user?.personal?.fullName || userName,
        fullNameFa: user?.fullNameFa || user?.personal?.fullNameFa || userName,
        email: userEmail,
        phone: userPhone,
        department: userDept,
        company: userCompany,
        companyId: userCompanyId,
        requestType: "service_request",
        category,
        categoryLabel: isRtl ? selectedCat?.labelFa : selectedCat?.labelEn,
        title: title.trim(),
        description: description.trim(),
        priority,
        targetDepartment,
        status: "pending",
        requestedAt: new Date().toISOString(),
      };

      const created = await api.admin.createRequest(newReqPayload);
      setRequests((prev) => [created || (newReqPayload as PendingRequest), ...prev]);

      toast.success(
        isRtl
          ? "درخواست سازمانی شما با موفقیت ثبت شد و به پنل مدیریت ارسال گردید."
          : "Your organizational request has been successfully submitted to management."
      );

      // Reset form and exit creation view without popup
      setTitle("");
      setDescription("");
      setPriority("normal");
      setCategory("equipment");
      setIsCreating(false);
    } catch (err: any) {
      toast.error(err?.message || (isRtl ? "خطا در ثبت درخواست." : "Failed to submit request."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const getRejectionReason = (req?: PendingRequest | null): string => {
    if (!req) return "";
    const direct = String(req.rejectionReason || req.archiveNote || "").trim();
    if (direct) return direct;
    const notesTxt = String(req.notes || "").trim();
    for (const marker of ["[علت رد]:", "علت رد:", "Reason:", "Rejection Reason:"]) {
      const idx = notesTxt.indexOf(marker);
      if (idx !== -1) {
        const parsed = notesTxt.slice(idx + marker.length).trim();
        if (parsed) return parsed;
      }
    }
    return "";
  };

  const filteredRequests = useMemo(() => {
    return requests.filter((r) => {
      if (statusFilter !== "all") {
        if (statusFilter === "pending" && r.status !== "pending") return false;
        if (statusFilter === "approved" && r.status !== "approved" && r.status !== "active") return false;
        if (statusFilter === "completed" && r.status !== "completed") return false;
        if (statusFilter === "rejected" && r.status !== "rejected") return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = r.title?.toLowerCase().includes(q);
        const matchesDesc = r.description?.toLowerCase().includes(q);
        const matchesId = r.id?.toLowerCase().includes(q);
        const matchesCat = r.categoryLabel?.toLowerCase().includes(q) || r.category?.toLowerCase().includes(q);
        const matchesReason = getRejectionReason(r).toLowerCase().includes(q);
        if (!matchesTitle && !matchesDesc && !matchesId && !matchesCat && !matchesReason) return false;
      }
      return true;
    });
  }, [requests, statusFilter, searchQuery]);

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "-";
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      if (isRtl) {
        const j = getJalaliDate(d);
        return `${j.year}/${String(j.month).padStart(2, "0")}/${String(j.day).padStart(2, "0")}`;
      }
      return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
    } catch {
      return dateStr;
    }
  };

  const getPriorityBadge = (p?: string) => {
    if (p === "urgent") {
      return (
        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30 flex items-center gap-1 shrink-0">
          <AlertCircle className="size-3 text-rose-500" />
          <span>{isRtl ? "اضطراری" : "Urgent"}</span>
        </span>
      );
    }
    if (p === "high") {
      return (
        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 flex items-center gap-1 shrink-0">
          <Clock className="size-3 text-amber-500" />
          <span>{isRtl ? "فوری" : "High"}</span>
        </span>
      );
    }
    return (
      <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-500/10 text-slate-700 dark:text-slate-300 border border-slate-500/20 flex items-center gap-1 shrink-0">
        <span>{isRtl ? "عادی" : "Normal"}</span>
      </span>
    );
  };

  const getStatusBadge = (status?: string) => {
    if (status === "approved" || status === "active") {
      return (
        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 flex items-center gap-1 shrink-0 shadow-2xs">
          <ShieldCheck className="size-3 text-emerald-500" />
          <span>{isRtl ? "تأیید و ارجاع شده" : "Assigned"}</span>
        </span>
      );
    }
    if (status === "completed") {
      return (
        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30 flex items-center gap-1 shrink-0 shadow-2xs">
          <CheckCircle2 className="size-3 text-blue-500" />
          <span>{isRtl ? "تکمیل شده" : "Completed"}</span>
        </span>
      );
    }
    if (status === "rejected") {
      return (
        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30 flex items-center gap-1 shrink-0 shadow-2xs">
          <XCircle className="size-3 text-rose-500" />
          <span>{isRtl ? "عدم تأیید" : "Rejected"}</span>
        </span>
      );
    }
    return (
      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 flex items-center gap-1 shrink-0 shadow-2xs">
        <Clock className="size-3 text-amber-500" />
        <span>{isRtl ? "در انتظار بررسی" : "Pending"}</span>
      </span>
    );
  };

  // ─────────────────────────────────────────────────────────────
  // VIEW: Create New Request (In-Page Segmented List Style - No Popup)
  // ─────────────────────────────────────────────────────────────
  if (isCreating) {
    return (
      <div className="max-w-4xl mx-auto w-full py-8 px-4 sm:px-8 animate-in fade-in duration-150" dir={isRtl ? "rtl" : "ltr"}>
        <div className="flex items-center gap-4 mb-8">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="rounded-full hover:bg-muted/60 size-10 shrink-0 cursor-pointer"
            onClick={() => setIsCreating(false)}
            title={isRtl ? "بازگشت به فهرست درخواست‌ها" : "Back to requests list"}
          >
            <ArrowLeft className="size-6 text-foreground rtl:rotate-180" />
          </Button>
          <div>
            <h2 className="text-2xl sm:text-3xl font-normal text-foreground">
              {isRtl ? "ثبت درخواست جدید" : "New Request"}
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              {isRtl
                ? "ارسال نیازمندی سازمانی اعم از تجهیزات، دسترسی، آموزش و خدمات به مدیریت"
                : "Submit organizational requirement to management"}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmitNewRequest}>
          <div className="segmented-list mb-8">
            {/* 1. Category */}
            <div className="segmented-item no-hover-bg shadow-none p-5 sm:p-6 space-y-3">
              <div className="flex items-center gap-3">
                <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Tag className="size-4" />
                </div>
                <div>
                  <Label className="text-sm font-semibold text-foreground">
                    {isRtl ? "دسته‌بندی درخواست" : "Request Category"}
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    {isRtl ? "نوع خدمات، تجهیزات یا نیازمندی مورد نظر خود را انتخاب نمایید." : "Select the category of your request."}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                {SERVICE_CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  const isSelected = category === cat.key;
                  return (
                    <Button
                      key={cat.key}
                      type="button"
                      variant="ghost"
                      onClick={() => setCategory(cat.key)}
                      className={cn(
                        "h-auto flex items-center justify-start gap-2.5 p-3 rounded-2xl border text-start transition-all cursor-pointer select-none whitespace-normal",
                        isSelected
                          ? "border-primary bg-primary/10 hover:bg-primary/15 ring-2 ring-primary/20 text-foreground font-bold shadow-2xs"
                          : "border-border/60 hover:bg-muted/40 text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <div className={cn("size-8 rounded-xl flex items-center justify-center shrink-0 transition-colors", isSelected ? "bg-primary text-white" : "bg-muted text-muted-foreground")}>
                        <Icon className="size-4" />
                      </div>
                      <span className="text-xs leading-snug line-clamp-2">
                        {isRtl ? cat.labelFa : cat.labelEn}
                      </span>
                    </Button>
                  );
                })}
              </div>
            </div>

            {/* 2. Title */}
            <div className="segmented-item no-hover-bg shadow-none p-5 sm:p-6 space-y-2">
              <div className="flex items-center gap-3">
                <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <FileText className="size-4" />
                </div>
                <div className="flex-1">
                  <Label htmlFor="req-title" className="text-sm font-semibold text-foreground">
                    {isRtl ? "عنوان درخواست" : "Request Title"}
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    {isRtl ? "عنوان مشخص و خلاصه درخواست خود را بنویسید." : "Enter a clear, concise title."}
                  </p>
                </div>
              </div>
              <Input
                id="req-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  isRtl
                    ? "مثال: درخواست مانیتور دوم جهت طراحی سالیدورکز / دسترسی به سرور نقشه / دوره نرم‌افزار ANSYS"
                    : "e.g. Secondary display for CAD / Access to engineering server / Training course"
                }
                className="h-11 text-xs sm:text-sm rounded-xl border-border/70 bg-background/80"
                required
              />
            </div>

            {/* 3. Target Department */}
            <div className="segmented-item no-hover-bg shadow-none p-5 sm:p-6 space-y-2">
              <div className="flex items-center gap-3">
                <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Building2 className="size-4" />
                </div>
                <div className="flex-1">
                  <Label htmlFor="req-dept" className="text-sm font-semibold text-foreground">
                    {isRtl ? "واحد سازمانی مخاطب" : "Target Department"}
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    {isRtl ? "دپارتمان یا واحد مسئول رسیدگی به این نیازمندی را تعیین فرمایید." : "Select the responsible department."}
                  </p>
                </div>
              </div>
              <Combobox
                id="req-dept"
                value={targetDepartment}
                onChange={setTargetDepartment}
                size="lg"
                options={TARGET_DEPARTMENTS.map((dept) => ({
                  value: dept.value,
                  label: isRtl ? dept.labelFa : dept.labelEn,
                }))}
              />
            </div>

            {/* 4. Priority */}
            <div className="segmented-item no-hover-bg shadow-none p-5 sm:p-6 space-y-2">
              <div className="flex items-center gap-3">
                <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Clock className="size-4" />
                </div>
                <div className="flex-1">
                  <Label className="text-sm font-semibold text-foreground">
                    {isRtl ? "درجه فوریت و اولویت" : "Priority Level"}
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    {isRtl ? "میزان اضطرار و حساسیت زمانی درخواست را مشخص فرمایید." : "Specify the urgency level."}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 h-11 pt-1">
                {(
                  [
                    { id: "normal", labelFa: "عادی", labelEn: "Normal" },
                    { id: "high", labelFa: "فوری", labelEn: "High" },
                    { id: "urgent", labelFa: "اضطراری", labelEn: "Urgent" },
                  ] as const
                ).map((p) => (
                  <Button
                    key={p.id}
                    type="button"
                    variant="ghost"
                    onClick={() => setPriority(p.id)}
                    className={cn(
                      "h-full rounded-xl text-xs sm:text-sm font-bold border transition-all cursor-pointer select-none",
                      priority === p.id
                        ? p.id === "urgent"
                          ? "bg-rose-500 hover:bg-rose-600 text-white hover:text-white border-rose-600 shadow-2xs"
                          : p.id === "high"
                          ? "bg-amber-500 hover:bg-amber-600 text-white hover:text-white border-amber-600 shadow-2xs"
                          : "bg-primary hover:bg-primary/90 text-white hover:text-white border-primary shadow-2xs"
                        : "border-border/60 text-muted-foreground hover:bg-muted/40"
                    )}
                  >
                    {isRtl ? p.labelFa : p.labelEn}
                  </Button>
                ))}
              </div>
            </div>

            {/* 5. Description */}
            <div className="segmented-item no-hover-bg shadow-none p-5 sm:p-6 space-y-2">
              <div className="flex items-center gap-3">
                <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <ClipboardList className="size-4" />
                </div>
                <div className="flex-1">
                  <Label htmlFor="req-desc" className="text-sm font-semibold text-foreground">
                    {isRtl ? "شرح کامل نیازمندی و دلایل توجیهی" : "Detailed Description & Justification"}
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    {isRtl ? "مشخصات فنی دقیق، دلایل کاری و هرگونه توضیحات لازم را درج فرمایید." : "Provide detailed specifications and reasons for management review."}
                  </p>
                </div>
              </div>
              <Textarea
                id="req-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                placeholder={
                  isRtl
                    ? "مشخصات دقیق مورد نیاز، دلایل کاری، و هرگونه توضیحات لازم جهت بررسی مدیریت را در این کادر بنویسید..."
                    : "Describe the requirements, reasons, and any specifications for management review..."
                }
                className="text-xs sm:text-sm rounded-xl border-border/70 p-3 leading-relaxed"
                required
              />
            </div>
          </div>

          {/* Action Bar matching Personal Info Save/Cancel */}
          <div className="flex items-center justify-end gap-3 pt-6 border-t border-border/40">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setIsCreating(false)}
              className="rounded-full px-6 font-medium text-primary hover:bg-primary/5 cursor-pointer"
            >
              {isRtl ? "انصراف" : "Cancel"}
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || !title.trim() || !description.trim()}
              className="rounded-full px-8 font-medium bg-primary hover:bg-primary/90 text-white cursor-pointer shadow-xs gap-2"
            >
              {isSubmitting ? (
                <RotateCw className="size-4 animate-spin" />
              ) : (
                <Send className="size-4 rtl:rotate-180" />
              )}
              <span>{isRtl ? "ثبت و ارسال به مدیریت" : "Submit to Management"}</span>
            </Button>
          </div>
        </form>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────
  // VIEW: Request Detail (Matching Personal Info Edit/Detail Style)
  // ─────────────────────────────────────────────────────────────
  if (selectedRequest) {
    const cat = SERVICE_CATEGORIES.find((c) => c.key === selectedRequest.category) || SERVICE_CATEGORIES[0];
    const CatIcon = cat.icon;

    return (
      <div className="max-w-4xl mx-auto w-full py-8 px-4 animate-in fade-in duration-150" dir={isRtl ? "rtl" : "ltr"}>
        <div className="flex items-center gap-4 mb-8">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="rounded-full hover:bg-muted/60 shrink-0 cursor-pointer"
            onClick={() => setSelectedRequest(null)}
            title={isRtl ? "بازگشت به فهرست درخواست‌ها" : "Back to requests list"}
          >
            <ArrowLeft className="size-6 text-foreground rtl:rotate-180" />
          </Button>
          <div className="min-w-0 flex-1">
            <h2 className="text-2xl sm:text-3xl font-normal text-foreground truncate">
              {selectedRequest.title}
            </h2>
          </div>
        </div>

        <div className="ps-0 sm:ps-14">
          <div className="bg-white dark:bg-card border border-border/60 rounded-[24px] p-6 sm:p-8 shadow-sm space-y-6">
            {/* Summary Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-border/40">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className={cn("size-10 rounded-2xl flex items-center justify-center shrink-0 border", cat.badgeBg)}>
                  <CatIcon className="size-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium text-foreground">
                      {isRtl ? cat.labelFa : cat.labelEn}
                    </span>
                    <span className="text-[11px] font-mono text-muted-foreground fa-num px-2 py-0.5 rounded bg-muted/60">
                      {selectedRequest.id}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground fa-num block mt-0.5">
                    {formatDate(selectedRequest.requestedAt)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {getPriorityBadge(selectedRequest.priority)}
                {getStatusBadge(selectedRequest.status)}
              </div>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-muted-foreground block">
                {isRtl ? "شرح کامل درخواست:" : "Description:"}
              </span>
              <p className="text-sm text-foreground/90 leading-relaxed bg-muted/30 p-4 rounded-2xl border border-border/40 whitespace-pre-wrap">
                {selectedRequest.description}
              </p>
            </div>

            {/* Target Department */}
            <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
              <Building2 className="size-4 text-muted-foreground/70 shrink-0" />
              <span>
                {isRtl ? "واحد مخاطب: " : "Target Department: "}
                <strong className="text-foreground font-semibold">
                  {TARGET_DEPARTMENTS.find((d) => d.value === selectedRequest.targetDepartment)?.[isRtl ? "labelFa" : "labelEn"] ||
                    selectedRequest.targetDepartment ||
                    "IT"}
                </strong>
              </span>
            </div>

            {/* Assignment Details */}
            {selectedRequest.assignedTo && (
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2.5">
                    <div className="size-8 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-center font-bold">
                      <UserCheck className="size-4" />
                    </div>
                    <div>
                      <span className="text-[11px] text-muted-foreground">
                        {isRtl ? "ارجاع داده شده توسط مدیریت به:" : "Assigned by Management to:"}
                      </span>
                      <div className="font-bold text-sm text-foreground">
                        {selectedRequest.assignedTo.name}{" "}
                        {selectedRequest.assignedTo.department && (
                          <span className="text-muted-foreground font-normal text-xs">
                            ({selectedRequest.assignedTo.department})
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {selectedRequest.assignedAt && (
                    <span className="text-[11px] text-muted-foreground font-mono fa-num">
                      {formatDate(selectedRequest.assignedAt)}
                    </span>
                  )}
                </div>

                {selectedRequest.managerNote && (
                  <div className="pt-2.5 border-t border-emerald-500/20 text-xs text-foreground/90 leading-relaxed">
                    <span className="font-bold text-emerald-700 dark:text-emerald-300">
                      {isRtl ? "دستور و یادداشت مدیریت: " : "Manager Directive: "}
                    </span>
                    <span>{selectedRequest.managerNote}</span>
                  </div>
                )}

                <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 dark:text-emerald-300 font-medium">
                  <Mail className="size-3.5 shrink-0" />
                  <span>
                    {isRtl
                      ? `ایمیل ابلاغ کار سازمانی به همراه امضای رسمی ESP CORE به ${selectedRequest.assignedTo.email} ارسال گردید.`
                      : `Assignment email with ESP CORE signature was dispatched to ${selectedRequest.assignedTo.email}.`}
                  </span>
                </div>
              </div>
            )}

            {/* Rejection Reason */}
            {selectedRequest.status === "rejected" && (
              <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-700 dark:text-rose-300 space-y-1.5">
                <span className="font-bold text-sm block">{isRtl ? "علت عدم تأیید:" : "Rejection Reason:"}</span>
                <p className="leading-relaxed text-xs">
                  {getRejectionReason(selectedRequest) || (isRtl ? "دلیلی برای رد درخواست ثبت نشده است." : "No rejection reason was recorded.")}
                </p>
              </div>
            )}

            {/* Footer Action Bar */}
            <div className="flex items-center justify-end gap-3 pt-6 border-t border-border/40">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setSelectedRequest(null)}
                className="rounded-full px-6 font-medium text-primary hover:bg-primary/5 cursor-pointer"
              >
                {isRtl ? "بازگشت" : "Back"}
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────
  // VIEW: Main Requests List (Segmented List matching Personal Info)
  // ─────────────────────────────────────────────────────────────
  return (
    <div className="max-w-4xl mx-auto w-full py-8 px-4 sm:px-8 animate-in fade-in duration-150" dir={isRtl ? "rtl" : "ltr"}>
      <div className="flex flex-col gap-4 mb-6">
        <h2 className="text-3xl sm:text-4xl font-normal text-foreground">
          {isRtl ? "درخواست‌های سازمانی" : "Organizational Requests"}
        </h2>

        {/* Electronic Signature (PNG) Card */}
        <div className="rounded-2xl border border-border/70 bg-card/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <PenTool className="size-5" />
            </div>
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-semibold text-foreground">
                  {isRtl ? "امضای الکترونیک رسمی (PNG) ویژه فرم‌ها" : "Official Electronic Signature (PNG)"}
                </span>
                {sigState?.has_signature ? (
                  <Badge variant="outline" className="text-[10px] bg-emerald-500/10 text-emerald-700 border-emerald-500/30">
                    {isRtl ? "فعال و آماده استفاده" : "Active"}
                  </Badge>
                ) : sigState?.pending_request ? (
                  <Badge variant="outline" className="text-[10px] bg-amber-500/10 text-amber-700 border-amber-500/30">
                    {isRtl ? "در انتظار بارگذاری مدیر" : "Pending Admin Upload"}
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-[10px]">
                    {isRtl ? "ثبت نشده" : "Not Registered"}
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {sigState?.has_signature
                  ? isRtl
                    ? "فایل PNG امضای شما توسط مدیر سیستم در پرونده ثبت شده و در فرم‌های سازمانی قابل درج است."
                    : "Your admin-uploaded PNG signature is active and ready to apply in forms."
                  : sigState?.pending_request
                  ? isRtl
                    ? "درخواست شما ثبت شده است؛ پس از بارگذاری فایل PNG توسط مدیر، امضا در فرم‌ها فعال می‌شود."
                    : "Your request is pending; once an admin uploads your PNG file, it will be active in forms."
                  : isRtl
                  ? "برای استفاده از امضای الکترونیک در فرم‌ها، درخواست ثبت امضای PNG را ارسال کنید تا مدیر در پروفایل شما بارگذاری نماید."
                  : "Request an official PNG signature so an administrator can upload it to your profile."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {sigState?.has_signature && sigState.data_url && (
              <img
                src={sigState.data_url}
                alt="My E-Signature"
                className="h-11 max-w-[140px] object-contain rounded border border-border bg-white p-1"
              />
            )}
            <Button
              type="button"
              size="sm"
              variant={sigState?.pending_request ? "outline" : "default"}
              disabled={requestingSig || Boolean(sigState?.pending_request)}
              onClick={() => void handleRequestSignature()}
              className="rounded-xl text-xs"
            >
              {requestingSig ? <RotateCw className="size-3.5 animate-spin" /> : <PenTool className="size-3.5" />}
              <span>
                {sigState?.pending_request
                  ? isRtl
                    ? "درخواست ارسال شده"
                    : "Request Pending"
                  : sigState?.has_signature
                  ? isRtl
                    ? "درخواست بروزرسانی امضا"
                    : "Request Signature Update"
                  : isRtl
                  ? "درخواست ثبت امضای PNG"
                  : "Request PNG Signature"}
              </span>
            </Button>
          </div>
        </div>

        {/* Filter Bar & Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-muted/40 rounded-2xl border border-border/60 w-fit max-w-full overflow-x-auto">
            {(
              [
                { id: "all", labelFa: "همه", labelEn: "All" },
                { id: "pending", labelFa: "در انتظار", labelEn: "Pending" },
                { id: "approved", labelFa: "تأیید شده", labelEn: "Assigned" },
                { id: "completed", labelFa: "تکمیل", labelEn: "Completed" },
                { id: "rejected", labelFa: "رد شده", labelEn: "Rejected" },
              ] as const
            ).map((tab) => (
              <Button
                key={tab.id}
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setStatusFilter(tab.id)}
                className={cn(
                  "h-auto px-2.5 py-1 rounded-xl text-xs font-semibold transition-colors duration-150 cursor-pointer select-none shrink-0",
                  statusFilter === tab.id
                    ? "bg-background hover:bg-background text-foreground shadow-2xs font-bold"
                    : "text-muted-foreground hover:text-foreground hover:bg-transparent"
                )}
              >
                {isRtl ? tab.labelFa : tab.labelEn}
              </Button>
            ))}
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="absolute start-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isRtl ? "جستجو..." : "Search..."}
              className="h-8 ps-8 text-xs rounded-xl border-border/60 bg-background"
            />
          </div>
        </div>
      </div>

      {/* The Segmented List */}
      <div className="segmented-list mb-10">
        {isLoading ? (
          <div className="segmented-item no-hover-bg shadow-none flex flex-col items-center justify-center py-12 px-4 text-center">
            <RotateCw className="size-6 animate-spin text-primary mb-2" />
            <span className="text-xs text-muted-foreground">{isRtl ? "در حال دریافت درخواست‌ها..." : "Loading requests..."}</span>
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="segmented-item no-hover-bg shadow-none flex flex-col items-center justify-center py-10 px-4 text-center">
            <ClipboardList className="size-8 text-muted-foreground/60 mb-2" />
            <span className="text-sm font-medium text-foreground mb-1">
              {isRtl ? "هیچ درخواستی یافت نشد" : "No requests found"}
            </span>
            <span className="text-xs text-muted-foreground max-w-sm">
              {isRtl
                ? "تاکنون درخواستی ثبت نشده است. با کلیک بر روی «ثبت درخواست جدید» در زیر، می‌توانید نیازمندی خود را ارسال فرمایید."
                : "No requests found. Click 'New Request' below to submit a requirement to management."}
            </span>
          </div>
        ) : (
          filteredRequests.map((req) => {
            const cat = SERVICE_CATEGORIES.find((c) => c.key === req.category) || SERVICE_CATEGORIES[0];
            const CatIcon = cat.icon;

            return (
              <div
                key={req.id}
                onClick={() => setSelectedRequest(req)}
                className="segmented-item no-hover-bg shadow-none flex items-center justify-between px-4 sm:px-6 relative outline-none cursor-pointer group h-[72px]"
              >
                <span className="absolute inset-0 bg-accent opacity-0 group-hover:opacity-100 transition-opacity duration-100 ease-out group-hover:duration-0 pointer-events-none" aria-hidden="true" />

                <div className="flex items-center gap-3.5 min-w-0 flex-1 relative z-10">
                  <div className={cn("size-9 rounded-2xl flex items-center justify-center shrink-0 border", cat.badgeBg)}>
                    <CatIcon className="size-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-foreground truncate">{req.title}</span>
                      <span className="text-[10px] font-mono text-muted-foreground fa-num px-1.5 py-0.5 rounded bg-muted/60 hidden sm:inline-block">
                        {req.id}
                      </span>
                    </div>
                    <span className="text-xs text-muted-foreground truncate block">
                      {isRtl ? cat.labelFa : cat.labelEn} · <span className="fa-num">{formatDate(req.requestedAt)}</span>
                    </span>
                    {req.status === "rejected" && getRejectionReason(req) && (
                      <p className="mt-1 text-xs text-rose-600 dark:text-rose-400 truncate">
                        <span className="font-semibold">{isRtl ? "علت رد:" : "Rejection reason:"}</span>{" "}
                        {getRejectionReason(req)}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 relative z-10">
                  {getPriorityBadge(req.priority)}
                  {getStatusBadge(req.status)}
                  <ChevronRight className="size-5 text-muted-foreground shrink-0 rtl:rotate-180 opacity-60 group-hover:opacity-100 transition-opacity" />
                </div>
              </div>
            );
          })
        )}

        {/* Add Request segmented-item row */}
        <div
          onClick={() => setIsCreating(true)}
          className="relative outline-none segmented-item no-hover-bg shadow-none flex items-center justify-center px-4 sm:px-6 cursor-pointer group h-[72px] border-t border-border/40 hover:bg-muted/20 transition-colors"
        >
          <span className="absolute inset-0 bg-accent opacity-0 group-hover:opacity-100 transition-opacity duration-100 ease-out group-hover:duration-0 pointer-events-none" aria-hidden="true" />
          <div className="flex items-center gap-2 text-primary font-medium">
            <Plus className="size-5 shrink-0" />
            <span>{isRtl ? "ثبت درخواست جدید" : "New Request"}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
