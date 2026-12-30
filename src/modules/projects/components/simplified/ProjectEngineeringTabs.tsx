// src/modules/projects/components/simplified/ProjectEngineeringTabs.tsx
"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Users,
  Warning as AlertTriangle,
  Plus,
  Trash as Trash2,
  MagnifyingGlass as Search,
  Tag,
  ClipboardText,
  FolderOpen,
  CheckCircle as CheckCircle2,
  ShieldWarning,
  ArrowDownLeft,
  ArrowUpRight,
  PushPin,
  PushPinSlash,
  SpinnerGap as Loader2,
  FileText,
  CloudArrowUp as UploadCloud,
  DownloadSimple as Download,
  Sparkle,
  CaretDown,
  CaretRight,
  ClockCounterClockwise,
} from "@phosphor-icons/react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { cn } from "@/lib/utils";
import { formatPersonName } from "@/lib/person-names";
import { filterActivePersonnel } from "@/lib/active-personnel";
import { getAuthToken } from "@/lib/auth/token-storage";
import { fetchWithTimeout } from "@/lib/fetch-with-timeout";
import { toast } from "sonner";
import {
  type SimplifiedProject,
  type ProjectTeamMember,
  type ProjectRisk,
  type RiskSeverity,
  type RiskStatus,
  type ProjectTagItem,
  type ProjectVdisItem,
  type ProjectVdisRevision,
  type ProjectDccDocument,
  type SimilarProjectRef,
} from "../../types/simplified-projects.types";
import { simplifiedProjectsService } from "../../services/simplified-projects.service";
import {
  readAttachmentFile,
  downloadAttachment,
} from "@/modules/tasks/components/TaskAttachmentList";
import {
  getProfilesForCategory,
  autoExtractMatchingParams,
} from "../../data/equipment-matching-schema";
import {
  getTagH2Requirements,
  type H2RequirementStatus,
} from "../../data/h2-spec-3119";

// ── Shared helpers ──
interface PersonnelOption {
  id: string;
  name: string;
  email?: string;
  jobTitle?: string;
  department?: string;
}

const DISCIPLINE_OPTIONS: ComboboxOption[] = [
  { value: "Mechanical", label: "Mechanical Engineering" },
  { value: "Process", label: "Process Engineering" },
  { value: "Piping", label: "Piping & Layout" },
  { value: "Electrical & Inst.", label: "Electrical & Instrumentation" },
  { value: "QC / Inspection", label: "QC & Inspection" },
  { value: "DCC", label: "Document Control (DCC)" },
  { value: "Planning", label: "Planning & Control" },
  { value: "Fabrication", label: "Fabrication & Workshop" },
  { value: "Procurement", label: "Procurement" },
  { value: "Project Manager", label: "Project Manager" },
];

const SEVERITY_META: Record<RiskSeverity, { en: string; fa: string; cls: string }> = {
  critical: {
    en: "Critical",
    fa: "بحرانی",
    cls: "bg-rose-600/15 text-rose-700 dark:text-rose-300 border-rose-500/40",
  },
  high: {
    en: "High",
    fa: "بالا",
    cls: "bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/40",
  },
  medium: {
    en: "Medium",
    fa: "متوسط",
    cls: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40",
  },
  low: {
    en: "Low",
    fa: "کم",
    cls: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40",
  },
};

const RISK_STATUS_META: Record<RiskStatus, { en: string; fa: string; cls: string }> = {
  open: {
    en: "Open",
    fa: "باز",
    cls: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30",
  },
  mitigating: {
    en: "Mitigating",
    fa: "در حال کنترل",
    cls: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30",
  },
  closed: {
    en: "Closed",
    fa: "بسته‌شده",
    cls: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  },
};

async function patchProject(
  project: SimplifiedProject,
  patch: Partial<SimplifiedProject>,
  onProjectUpdated: (p: SimplifiedProject) => void,
  successMsg?: string
) {
  try {
    const updated = await simplifiedProjectsService.updateProject(project.id, patch);
    onProjectUpdated(updated);
    if (successMsg) toast.success(successMsg);
    return true;
  } catch (err: any) {
    toast.error(err?.message || "Failed to save changes");
    return false;
  }
}

interface TabProps {
  project: SimplifiedProject;
  isRtl: boolean;
  locale: string;
  onProjectUpdated: (p: SimplifiedProject) => void;
}

// ═══════════════════════════════════════════════════════════
// 1. TEAM ASSIGNMENT TAB (افراد درگیر)
// ═══════════════════════════════════════════════════════════
export function ProjectTeamTab({ project, isRtl, locale, onProjectUpdated }: TabProps) {
  const [personnel, setPersonnel] = useState<PersonnelOption[]>([]);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedDiscipline, setSelectedDiscipline] = useState("Mechanical");
  const [roleNote, setRoleNote] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const token = getAuthToken();
    const headers: Record<string, string> = { Accept: "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;

    fetch("/api/admin/users?page=1&limit=2000", {
      headers,
      credentials: "include",
    })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        const list = Array.isArray(data)
          ? data
          : data?.data || data?.users || data?.items || [];
        const active = filterActivePersonnel(list);
        setPersonnel(
          active.map((u: any) => ({
            id: String(u.id || u.email || u.username),
            name: String(
              (isRtl ? u.fullNameFa || u.name : u.fullName || u.name) ||
              u.full_name ||
              u.username ||
              u.email ||
              ""
            ).trim(),
            email: u.email,
            jobTitle: (isRtl ? u.jobTitleFa || u.jobTitle : u.jobTitleEn || u.jobTitle) || u.role,
            department: ((isRtl ? u.departmentFa || u.department : u.departmentEn || u.department) || "").trim(),
          }))
        );
      })
      .catch(() => {});
  }, [isRtl]);

  const members = project.teamMembers || [];
  const personOptions = useMemo<ComboboxOption[]>(() => {
    const isPlanning = (p: PersonnelOption) =>
      /\b(planning|project\s*control|planner|scheduler|ppc|control)\b|(برنامه‌?\s*ریزی|کنترل\s*پروژه|زمان‌?\s*بندی)/i.test(
        `${p.department || ""} ${p.jobTitle || ""}`
      );
    const isEng = (p: PersonnelOption) =>
      /\b(eng|engineering|mechanical|process|piping|design|cad|draft)\b|(مهندس|مهندسی|طراحی|مکانیک|فرآیند|پایپینگ)/i.test(
        `${p.department || ""} ${p.jobTitle || ""}`
      );

    const engGroup = isRtl ? "مهندسی (Engineering)" : "Engineering";
    const planGroup = isRtl ? "برنامه‌ریزی و کنترل پروژه (Planning & Control)" : "Planning & Project Control";
    const otherDefault = isRtl ? "سایر بخش‌های شرکت" : "Other Departments";

    const getGroup = (p: PersonnelOption): { label: string; rank: number } => {
      if (isPlanning(p)) return { label: planGroup, rank: 1 };
      if (isEng(p)) return { label: engGroup, rank: 0 };
      const dept = (p.department || "").trim();
      return { label: dept || otherDefault, rank: 2 };
    };

    return [...personnel]
      .map((p) => {
        const g = getGroup(p);
        return { p, groupLabel: g.label, rank: g.rank };
      })
      .sort((a, b) => {
        if (a.rank !== b.rank) return a.rank - b.rank;
        if (a.groupLabel !== b.groupLabel) {
          return a.groupLabel.localeCompare(b.groupLabel, isRtl ? "fa" : "en");
        }
        return formatPersonName(a.p.name, locale).localeCompare(
          formatPersonName(b.p.name, locale),
          isRtl ? "fa" : "en"
        );
      })
      .map(({ p, groupLabel }) => ({
        value: p.id,
        label: formatPersonName(p.name, locale),
        group: groupLabel,
        hint: [p.jobTitle, p.department].filter(Boolean).join(" · ") || p.email,
        searchTerms: [p.name, formatPersonName(p.name, locale), p.email || "", p.department || "", p.jobTitle || ""].filter(Boolean),
      }));
  }, [personnel, locale, isRtl]);

  const handleAddMember = async () => {
    if (!selectedUserId) {
      toast.error(isRtl ? "ابتدا یک نفر را انتخاب کنید." : "Please select a person.");
      return;
    }
    const person = personnel.find((p) => p.id === selectedUserId);
    if (!person) return;
    if (members.some((m) => m.id === person.id && m.discipline === selectedDiscipline)) {
      toast.error(isRtl ? "این نفر با همین دیسیپلین قبلاً اضافه شده." : "Already assigned with this discipline.");
      return;
    }
    const next: ProjectTeamMember[] = [
      ...members,
      {
        id: person.id,
        name: person.name,
        email: person.email,
        discipline: selectedDiscipline,
        role: roleNote.trim() || selectedDiscipline,
        assignedAt: new Date().toISOString(),
      },
    ];
    setSaving(true);
    const ok = await patchProject(
      project,
      { teamMembers: next },
      onProjectUpdated,
      isRtl ? "عضو جدید به تیم پروژه اضافه شد." : "Team member assigned."
    );
    setSaving(false);
    if (ok) {
      setSelectedUserId("");
      setRoleNote("");
    }
  };

  const handleRemove = async (idx: number) => {
    const next = members.filter((_, i) => i !== idx);
    await patchProject(
      project,
      { teamMembers: next },
      onProjectUpdated,
      isRtl ? "عضو از تیم حذف شد." : "Member removed."
    );
  };

  return (
    <div className="space-y-4">
      <div className="p-4 sm:p-5 rounded-2xl border border-border/60 bg-card space-y-4">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-foreground flex items-center gap-2">
            <Users className="size-4.5 text-primary" />
            <span>{isRtl ? "تخصیص افراد درگیر در پروژه" : "Assign Project Team Members"}</span>
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {isRtl
              ? "مهندس مسئول می‌تواند افراد درگیر در هر دیسیپلین را مشخص کند تا همه اعضای پروژه دید کامل داشته باشند."
              : "Assign engineers and specialists across each discipline for full visibility."}
          </p>
        </div>

        <div className="p-3.5 rounded-2xl bg-muted/25 border border-border/50 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
          <div className="sm:col-span-4 space-y-1">
            <span className="text-[11px] font-semibold text-muted-foreground block">
              {isRtl ? "انتخاب شخص" : "Person"}
            </span>
            <Combobox
              options={personOptions}
              value={selectedUserId}
              onChange={(v) => setSelectedUserId(v || "")}
              placeholder={isRtl ? "جستجو و انتخاب..." : "Select person..."}
              className="w-full h-10 rounded-xl bg-background text-xs sm:text-sm"
              allowClear
            />
          </div>
          <div className="sm:col-span-3 space-y-1">
            <span className="text-[11px] font-semibold text-muted-foreground block">
              {isRtl ? "دیسیپلین" : "Discipline"}
            </span>
            <Combobox
              options={DISCIPLINE_OPTIONS}
              value={selectedDiscipline}
              onChange={(v) => setSelectedDiscipline(v || "Mechanical")}
              placeholder="Discipline"
              className="w-full h-10 rounded-xl bg-background text-xs sm:text-sm"
              creatable
            />
          </div>
          <div className="sm:col-span-3 space-y-1">
            <span className="text-[11px] font-semibold text-muted-foreground block">
              {isRtl ? "نقش / توضیح (اختیاری)" : "Role / Note (optional)"}
            </span>
            <Input
              value={roleNote}
              onChange={(e) => setRoleNote(e.target.value)}
              placeholder={isRtl ? "مثال: Lead Engineer" : "e.g. Lead Engineer"}
              className="h-10 rounded-xl bg-background text-xs sm:text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <Button
              type="button"
              onClick={handleAddMember}
              disabled={saving || !selectedUserId}
              className="w-full h-10 rounded-xl gap-1.5 text-xs font-bold"
            >
              <Plus className="size-4" />
              <span>{isRtl ? "افزودن" : "Add"}</span>
            </Button>
          </div>
        </div>

        {members.length === 0 ? (
          <div className="py-10 text-center text-xs text-muted-foreground border border-dashed rounded-2xl bg-muted/10">
            {isRtl
              ? "هنوز فردی به این پروژه تخصیص داده نشده است."
              : "No team members assigned yet."}
          </div>
        ) : (
          (() => {
            const GROUP_COLORS = [
              { dot: "bg-blue-500", badge: "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/25", avatar: "bg-blue-500/10 text-blue-700 dark:text-blue-300" },
              { dot: "bg-emerald-500", badge: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25", avatar: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" },
              { dot: "bg-amber-500", badge: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25", avatar: "bg-amber-500/10 text-amber-700 dark:text-amber-300" },
              { dot: "bg-violet-500", badge: "bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/25", avatar: "bg-violet-500/10 text-violet-700 dark:text-violet-300" },
              { dot: "bg-rose-500", badge: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25", avatar: "bg-rose-500/10 text-rose-700 dark:text-rose-300" },
              { dot: "bg-sky-500", badge: "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25", avatar: "bg-sky-500/10 text-sky-700 dark:text-sky-300" },
            ];

            const grouped = new Map<string, { member: ProjectTeamMember; origIdx: number }[]>();
            members.forEach((m, origIdx) => {
              const key = (m.discipline || "General").trim();
              if (!grouped.has(key)) grouped.set(key, []);
              grouped.get(key)!.push({ member: m, origIdx });
            });

            const entries = Array.from(grouped.entries());

            return (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    {isRtl
                      ? `${entries.length} گروه فعال · ${members.length} نفر در مجموع`
                      : `${entries.length} active group${entries.length > 1 ? "s" : ""} · ${members.length} member${members.length > 1 ? "s" : ""}`}
                  </span>
                </div>

                {entries.map(([groupKey, items], gIdx) => {
                  const optMeta = DISCIPLINE_OPTIONS.find((o) => o.value === groupKey);
                  const groupTitle = optMeta?.label || groupKey;
                  const c = GROUP_COLORS[gIdx % GROUP_COLORS.length];

                  return (
                    <div
                      key={groupKey}
                      className="rounded-2xl border border-border/60 bg-background overflow-hidden"
                    >
                      <div className="px-4 py-2.5 bg-muted/25 border-b border-border/50 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={cn("size-2.5 rounded-full shrink-0", c.dot)} />
                          <h4 className="text-xs sm:text-sm font-bold text-foreground truncate">
                            {groupTitle}
                          </h4>
                        </div>
                        <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-bold border fa-num shrink-0", c.badge)}>
                          {items.length} {isRtl ? "نفر" : items.length > 1 ? "members" : "member"}
                        </span>
                      </div>

                      <div className="p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {items.map(({ member: m, origIdx }) => {
                          const displayName = formatPersonName(m.name, locale);
                          const initials = displayName
                            .split(" ")
                            .map((s) => s[0])
                            .join("")
                            .slice(0, 2)
                            .toUpperCase();
                          return (
                            <div
                              key={`${m.id}-${m.discipline}-${origIdx}`}
                              className="p-3 rounded-xl border border-border/50 bg-card flex items-center justify-between gap-2.5 hover:border-primary/30 transition-colors"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className={cn("size-9 rounded-xl font-bold text-[11px] flex items-center justify-center shrink-0", c.avatar)}>
                                  {initials || "U"}
                                </div>
                                <div className="min-w-0 text-start">
                                  <p className="text-xs sm:text-sm font-bold text-foreground truncate">
                                    <bdi>{displayName}</bdi>
                                  </p>
                                  {m.role && m.role !== m.discipline && (
                                    <p className="text-[10.5px] text-muted-foreground truncate mt-0.5">
                                      <bdi>{m.role}</bdi>
                                    </p>
                                  )}
                                  {m.email && (!m.role || m.role === m.discipline) && (
                                    <p dir="ltr" className="text-[10px] font-mono text-muted-foreground truncate text-start mt-0.5">
                                      {m.email}
                                    </p>
                                  )}
                                </div>
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => handleRemove(origIdx)}
                                className="size-7 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0"
                                title={isRtl ? "حذف" : "Remove"}
                              >
                                <Trash2 className="size-3.5" />
                              </Button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// 2. RISKS REGISTER TAB (ریسک‌های پروژه)
// ═══════════════════════════════════════════════════════════
export function ProjectRisksTab({ project, isRtl, onProjectUpdated }: TabProps) {
  const risks = project.risks || [];
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Technical");
  const [severity, setSeverity] = useState<RiskSeverity>("high");
  const [ownerName, setOwnerName] = useState("");
  const [mitigationPlan, setMitigationPlan] = useState("");
  const [saving, setSaving] = useState(false);

  const counts = useMemo(
    () => ({
      critical: risks.filter((r) => r.severity === "critical" && r.status !== "closed").length,
      high: risks.filter((r) => r.severity === "high" && r.status !== "closed").length,
      medium: risks.filter((r) => r.severity === "medium" && r.status !== "closed").length,
      low: risks.filter((r) => r.severity === "low" && r.status !== "closed").length,
      closed: risks.filter((r) => r.status === "closed").length,
    }),
    [risks]
  );

  const handleAddRisk = async () => {
    if (!title.trim()) {
      toast.error(isRtl ? "عنوان ریسک الزامی است." : "Risk title is required.");
      return;
    }
    const newRisk: ProjectRisk = {
      id: `risk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: title.trim(),
      category,
      severity,
      status: "open",
      ownerName: ownerName.trim() || undefined,
      mitigationPlan: mitigationPlan.trim() || undefined,
      createdAt: new Date().toISOString(),
    };
    setSaving(true);
    const ok = await patchProject(
      project,
      { risks: [newRisk, ...risks] },
      onProjectUpdated,
      isRtl ? "ریسک جدید ثبت و در بنر هشدار پروژه نمایش داده شد." : "Risk logged and pinned to project alerts."
    );
    setSaving(false);
    if (ok) {
      setTitle("");
      setOwnerName("");
      setMitigationPlan("");
    }
  };

  const handleChangeStatus = async (riskId: string, nextStatus: RiskStatus) => {
    const next = risks.map((r) =>
      r.id === riskId ? { ...r, status: nextStatus, updatedAt: new Date().toISOString() } : r
    );
    const meta = RISK_STATUS_META[nextStatus];
    await patchProject(
      project,
      { risks: next },
      onProjectUpdated,
      isRtl
        ? `وضعیت ریسک به «${meta.fa}» تغییر یافت.`
        : `Risk status updated to ${meta.en}.`
    );
  };

  const handleDeleteRisk = async (riskId: string) => {
    await patchProject(
      project,
      { risks: risks.filter((r) => r.id !== riskId) },
      onProjectUpdated,
      isRtl ? "ریسک حذف شد." : "Risk deleted."
    );
  };

  return (
    <div className="space-y-4">
      {/* KPI strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        {[
          { label: isRtl ? "بحرانی (باز)" : "Critical", val: counts.critical, cls: "border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-300" },
          { label: isRtl ? "بالا (باز)" : "High", val: counts.high, cls: "border-orange-500/35 bg-orange-500/10 text-orange-700 dark:text-orange-300" },
          { label: isRtl ? "متوسط (باز)" : "Medium", val: counts.medium, cls: "border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300" },
          { label: isRtl ? "کم (باز)" : "Low", val: counts.low, cls: "border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-300" },
          { label: isRtl ? "بسته‌شده" : "Closed", val: counts.closed, cls: "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" },
        ].map((k) => (
          <div key={k.label} className={cn("p-3 rounded-2xl border text-start", k.cls)}>
            <span className="text-[11px] font-semibold opacity-85 block">{k.label}</span>
            <span className="text-xl font-extrabold fa-num">{k.val}</span>
          </div>
        ))}
      </div>

      {/* Add Risk Form */}
      <div className="p-4 sm:p-5 rounded-2xl border border-border/60 bg-card space-y-3.5">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-foreground flex items-center gap-2">
            <ShieldWarning className="size-4.5 text-rose-600" />
            <span>{isRtl ? "ثبت ریسک جدید پروژه" : "Log New Project Risk"}</span>
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {isRtl
              ? "ریسک‌های «بحرانی» و «بالا» به‌صورت خودکار در بالای صفحه پروژه سنجاق می‌شوند تا هیچ‌کس آن‌ها را از دست ندهد."
              : "Critical and High open risks are automatically pinned at the top of the project page so nobody misses them."}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-5 space-y-1">
            <span className="text-[11px] font-semibold text-muted-foreground block">
              {isRtl ? "عنوان ریسک *" : "Risk Title *"}
            </span>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={isRtl ? "مثال: تاخیر در تامین ورق ۳۱۶L..." : "e.g. Long lead time on SS316L plate..."}
              className="h-10 rounded-xl bg-background text-xs sm:text-sm"
            />
          </div>
          <div className="sm:col-span-2 space-y-1">
            <span className="text-[11px] font-semibold text-muted-foreground block">
              {isRtl ? "دسته‌بندی" : "Category"}
            </span>
            <Combobox
              options={[
                { value: "Technical", label: "Technical" },
                { value: "Material", label: "Material / Supply" },
                { value: "Schedule", label: "Schedule" },
                { value: "Commercial", label: "Commercial" },
                { value: "Client", label: "Client / Approval" },
                { value: "HSE", label: "HSE / Quality" },
              ]}
              value={category}
              onChange={(v) => setCategory(v || "Technical")}
              className="w-full h-10 rounded-xl bg-background text-xs"
            />
          </div>
          <div className="sm:col-span-2 space-y-1">
            <span className="text-[11px] font-semibold text-muted-foreground block">
              {isRtl ? "شدت ریسک" : "Severity"}
            </span>
            <Combobox
              options={[
                { value: "critical", label: isRtl ? "بحرانی" : "Critical" },
                { value: "high", label: isRtl ? "بالا" : "High" },
                { value: "medium", label: isRtl ? "متوسط" : "Medium" },
                { value: "low", label: isRtl ? "کم" : "Low" },
              ]}
              value={severity}
              onChange={(v) => setSeverity((v as RiskSeverity) || "high")}
              className="w-full h-10 rounded-xl bg-background text-xs"
            />
          </div>
          <div className="sm:col-span-3 space-y-1">
            <span className="text-[11px] font-semibold text-muted-foreground block">
              {isRtl ? "مسئول پیگیری" : "Owner"}
            </span>
            <Input
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder={isRtl ? "نام مسئول..." : "Owner name..."}
              className="h-10 rounded-xl bg-background text-xs sm:text-sm"
            />
          </div>
          <div className="sm:col-span-10 space-y-1">
            <span className="text-[11px] font-semibold text-muted-foreground block">
              {isRtl ? "اقدام پیشگیرانه / برنامه کنترل ریسک" : "Mitigation Plan / Action"}
            </span>
            <Textarea
              value={mitigationPlan}
              onChange={(e) => setMitigationPlan(e.target.value)}
              placeholder={isRtl ? "راهکار کاهش یا رفع ریسک را بنویسید..." : "Describe how to mitigate or resolve this risk..."}
              className="rounded-xl bg-background text-xs min-h-[56px] resize-none"
            />
          </div>
          <div className="sm:col-span-2 flex items-end">
            <Button
              type="button"
              onClick={handleAddRisk}
              disabled={saving || !title.trim()}
              className="w-full h-10 rounded-xl gap-1.5 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white"
            >
              <Plus className="size-4" />
              <span>{isRtl ? "ثبت ریسک" : "Add Risk"}</span>
            </Button>
          </div>
        </div>

        {/* Risk List */}
        <div className="space-y-2.5 pt-2">
          {risks.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground border border-dashed rounded-2xl bg-muted/10">
              {isRtl ? "هنوز ریسکی برای این پروژه ثبت نشده است." : "No risks logged for this project."}
            </div>
          ) : (
            risks.map((r) => {
              const sev = SEVERITY_META[r.severity] || SEVERITY_META.medium;
              const st = RISK_STATUS_META[r.status] || RISK_STATUS_META.open;
              return (
                <div
                  key={r.id}
                  className={cn(
                    "p-3.5 rounded-2xl border bg-background flex flex-col sm:flex-row sm:items-start justify-between gap-3",
                    r.severity === "critical" && r.status !== "closed"
                      ? "border-rose-500/45 bg-rose-500/[0.03]"
                      : r.severity === "high" && r.status !== "closed"
                        ? "border-orange-500/35 bg-orange-500/[0.02]"
                        : "border-border/60"
                  )}
                >
                  <div className="space-y-1.5 min-w-0 text-start">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-bold border", sev.cls)}>
                        {isRtl ? sev.fa : sev.en}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-muted text-muted-foreground text-[10px] font-semibold">
                        {r.category}
                      </span>
                      {r.ownerName && (
                        <span className="text-[11px] text-muted-foreground">
                          {isRtl ? "مسئول:" : "Owner:"} <bdi className="font-semibold text-foreground">{r.ownerName}</bdi>
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm font-bold text-foreground">
                      <bdi>{r.title}</bdi>
                    </p>
                    {r.mitigationPlan && (
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        <bdi>{r.mitigationPlan}</bdi>
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-start">
                    <Combobox
                      options={[
                        { value: "open", label: isRtl ? "باز (Open)" : "Open" },
                        { value: "mitigating", label: isRtl ? "در حال کنترل (Mitigating)" : "Mitigating" },
                        { value: "closed", label: isRtl ? "بسته‌شده (Closed)" : "Closed" },
                      ]}
                      value={r.status}
                      onChange={(v) => v && handleChangeStatus(r.id, v as RiskStatus)}
                      showSearch={false}
                      allowClear={false}
                      fullWidth={false}
                      triggerClassName={cn("h-8 px-2.5 rounded-xl text-[11px] font-bold border min-w-[122px]", st.cls)}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteRisk(r.id)}
                      className="size-8 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// 3. SIMILAR PROJECTS TAB (Smart Weighted Matching + AI)
// ═══════════════════════════════════════════════════════════
interface SmartMatchResult extends SimilarProjectRef {
  score: number;
  tier: "exact" | "close" | "partial";
  specsSummary?: string;
  matchedFactors: string[];
  tagNo?: string;
  hasDrawing?: boolean;
  hasCalc?: boolean;
  aiReason?: string;
}

export function ProjectSimilarTab({ project, isRtl, locale, onProjectUpdated }: TabProps) {
  const profiles = useMemo(() => getProfilesForCategory(project.category), [project.category]);
  const extracted = useMemo(
    () => autoExtractMatchingParams(project),
    [project]
  );

  const [activeProfileId, setActiveProfileId] = useState<string>(extracted.profileId || profiles[0].id);
  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === activeProfileId) || profiles[0],
    [profiles, activeProfileId]
  );

  const [params, setParams] = useState<Record<string, string>>(extracted.params);
  const [autoExtractedCount, setAutoExtractedCount] = useState<number>(Object.keys(extracted.params).length);
  const [results, setResults] = useState<SmartMatchResult[]>([]);
  const [totalMatched, setTotalMatched] = useState(0);
  const [aiUsed, setAiUsed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingAi, setLoadingAi] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const pinned = project.similarProjects || [];

  const setField = (key: string, val: string) => {
    setParams((prev) => ({ ...prev, [key]: val }));
  };

  const runSmartMatchWith = async (
    profileIdToUse: string,
    paramsToUse: Record<string, string>,
    useAi: boolean,
    silentIfEmpty = false
  ) => {
    let effectiveProfileId = profileIdToUse;
    let effectiveParams: Record<string, string> = { ...paramsToUse };
    let filled = Object.values(effectiveParams).some((v) => String(v || "").trim() !== "");

    // Auto-extract from project data if form is empty (never block the user!)
    if (!filled) {
      const auto = autoExtractMatchingParams(project);
      effectiveProfileId = auto.profileId || profileIdToUse;
      effectiveParams = { ...auto.params };
      if (Object.keys(effectiveParams).length > 0) {
        setActiveProfileId(effectiveProfileId);
        setParams(effectiveParams);
        setAutoExtractedCount(Object.keys(effectiveParams).length);
        filled = true;
      }
    }

    // Fallback: derive sensible keyword hint from project name/service/category
    if (!filled) {
      const fallbackText = [project.name, project.service, project.description]
        .filter(Boolean)
        .join(" ")
        .trim();
      const targetProf = profiles.find((p) => p.id === effectiveProfileId) || profiles[0];
      const fallbackKey =
        targetProf.fields.find((f) => f.key === "plantUnit")?.key ||
        targetProf.fields.find((f) => f.key === "equipmentType")?.key ||
        targetProf.fields.find((f) => f.key === "trayType")?.key ||
        targetProf.fields[0]?.key;
      if (fallbackKey && fallbackText) {
        effectiveParams[fallbackKey] = fallbackText.split(/[\s,–—-]+/).slice(0, 3).join(" ");
        setParams(effectiveParams);
        filled = true;
      } else if (project.client) {
        effectiveParams = { plantUnit: project.client };
        filled = true;
      }
    }

    if (!filled && !silentIfEmpty) {
      toast.info(
        isRtl
          ? "اطلاعاتی در پروژه یافت نشد؛ با جستجوی عمومی دسته‌بندی اجرا شد."
          : "No specs found on project; running broad category match."
      );
    }

    if (useAi) setLoadingAi(true);
    else setLoading(true);
    setHasSearched(true);
    try {
      const res = await fetchWithTimeout("/api/projects/similar-match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profileId: effectiveProfileId,
          params: effectiveParams,
          projectContext: {
            espNumber: project.espNumber,
            name: project.name,
            category: project.category,
            service: project.service,
            client: project.client,
            endUser: project.endUser,
            description: project.description,
            tags: (project.tags || []).slice(0, 20).map((t) => ({
              tagNo: t.tagNo,
              equipmentType: t.equipmentType,
              service: t.service,
              material: t.material,
            })),
          },
          excludeEsp: project.espNumber,
          client: project.client,
          isRtl,
          useAi,
          limit: 18,
        }),
      }, 60000);
      const data = await res.json();
      setResults(Array.isArray(data?.results) ? data.results : []);
      setTotalMatched(Number(data?.totalMatched || 0));
      setAiUsed(Boolean(data?.aiUsed));
      if (data?.inferredParams && typeof data.inferredParams === "object") {
        setParams((prev) => ({ ...data.inferredParams, ...prev }));
        setAutoExtractedCount(Object.keys({ ...data.inferredParams, ...effectiveParams }).length);
      }
      if (useAi && !data?.aiUsed && !silentIfEmpty) {
        toast.info(
          isRtl
            ? "نتایج بر اساس امتیازدهی وزن‌دار مهندسی مرتب شدند (AI در حال حاضر در دسترس نبود)."
            : "Ranked by engineering weighted scoring (AI note unavailable right now)."
        );
      }
    } catch {
      if (!silentIfEmpty) {
        toast.error(isRtl ? "خطا در جستجوی پروژه‌های مشابه" : "Failed to run matching");
      }
      setResults([]);
    } finally {
      setLoading(false);
      setLoadingAi(false);
    }
  };

  const runSmartMatch = (useAi: boolean) =>
    runSmartMatchWith(activeProfile.id, params, useAi, false);

  // Automatically extract parameters & compare against past projects when opening this tab
  useEffect(() => {
    const next = autoExtractMatchingParams(project);
    setActiveProfileId(next.profileId);
    setParams(next.params);
    setAutoExtractedCount(Object.keys(next.params).length);
    if (Object.keys(next.params).length > 0) {
      runSmartMatchWith(next.profileId, next.params, false, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.id]);

  const togglePin = async (item: SimilarProjectRef) => {
    const exists = pinned.some((p) => p.espJobNo === item.espJobNo);
    const next = exists
      ? pinned.filter((p) => p.espJobNo !== item.espJobNo)
      : [
          {
            espJobNo: item.espJobNo,
            client: item.client,
            description: item.description,
            category: item.category,
            docRefUrl: item.docRefUrl,
            matchReason: item.matchReason,
          },
          ...pinned,
        ];
    await patchProject(
      project,
      { similarProjects: next },
      onProjectUpdated,
      exists
        ? isRtl ? "از لیست پروژه‌های مشابه حذف شد." : "Unpinned."
        : isRtl ? "به عنوان پروژه مشابه سنجاق شد." : "Pinned as similar project."
    );
  };

  const tierMeta = (tier: SmartMatchResult["tier"]) => {
    if (tier === "exact") {
      return {
        label: isRtl ? "بسیار نزدیک" : "Very Close",
        badge: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35",
        ring: "text-emerald-600 dark:text-emerald-400",
      };
    }
    if (tier === "close") {
      return {
        label: isRtl ? "مرجع خوب" : "Close Match",
        badge: "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/35",
        ring: "text-blue-600 dark:text-blue-400",
      };
    }
    return {
      label: isRtl ? "شباهت جزئی" : "Partial",
      badge: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35",
      ring: "text-amber-600 dark:text-amber-400",
    };
  };

  return (
    <div className="space-y-4">
      {/* Pinned similar projects */}
      {pinned.length > 0 && (
        <div className="p-4 rounded-2xl border border-primary/25 bg-primary/[0.04] space-y-2.5">
          <h4 className="text-xs sm:text-sm font-bold text-primary flex items-center gap-1.5">
            <PushPin className="size-4" weight="fill" />
            <span>{isRtl ? "پروژه‌های مشابه انتخاب‌شده (مرجع)" : "Pinned Reference Projects"}</span>
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {pinned.map((p) => (
              <div
                key={p.espJobNo}
                className="p-3 rounded-xl border border-primary/20 bg-background flex items-center justify-between gap-3"
              >
                <div className="min-w-0 text-start">
                  <div className="flex items-center gap-2">
                    <a
                      href={`/${locale}/projects/all-projects?search=${encodeURIComponent(p.espJobNo)}`}
                      dir="ltr"
                      className="font-mono text-xs font-extrabold text-primary hover:underline"
                      title={isRtl ? "باز کردن در جدول همه پروژه‌ها" : "Open in All Projects table"}
                    >
                      {p.espJobNo}
                    </a>
                    {p.category && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                        {p.category}
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-semibold text-foreground truncate">
                    <bdi>{p.client || "—"}</bdi>
                  </p>
                  {p.description && (
                    <p className="text-[11px] text-muted-foreground truncate">
                      <bdi>{p.description}</bdi>
                    </p>
                  )}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => togglePin(p)}
                  className="size-8 rounded-lg text-muted-foreground hover:text-destructive shrink-0"
                  title={isRtl ? "برداشتن پین" : "Unpin"}
                >
                  <PushPinSlash className="size-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Smart Parameter Matching Form */}
      <div className="p-4 sm:p-5 rounded-2xl border border-border/60 bg-card space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-foreground flex items-center gap-2">
              <Sparkle className="size-4.5 text-primary" />
              <span>
                {isRtl
                  ? "تطبیق هوشمند پروژه‌های مشابه (وزن‌دار + AI)"
                  : "Smart Technical Matching (Weighted + AI)"}
              </span>
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-2 flex-wrap">
              <span>
                {isRtl
                  ? `پارامترهای فنی اختصاصی دسته «${project.category}» از روی پروژه استخراج و با ۶,۹۸۵ رکورد آرشیو ESP مقایسه می‌شوند.`
                  : `Technical parameters for ${project.category} are auto-extracted and scored against 6,985 real ESP archive records.`}
              </span>
              {autoExtractedCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 text-[10px] font-bold fa-num">
                  {isRtl
                    ? `✓ ${autoExtractedCount} پارامتر خودکار استخراج شد`
                    : `✓ ${autoExtractedCount} auto-extracted`}
                </span>
              )}
            </p>
          </div>

          {profiles.length > 1 && (
            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-muted/60 border border-border/50 shrink-0">
              {profiles.map((prof) => (
                <button
                  key={prof.id}
                  type="button"
                  onClick={() => {
                    setActiveProfileId(prof.id);
                    setParams({});
                  }}
                  className={cn(
                    "px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap",
                    activeProfile.id === prof.id
                      ? "bg-background text-primary shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {isRtl ? prof.labelFa : prof.labelEn}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Dynamic Parameter Inputs with Weight % */}
        <div className="p-4 rounded-2xl bg-muted/20 border border-border/50 space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {activeProfile.fields.map((field) => (
              <div key={field.key} className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-foreground/85">
                    {isRtl ? field.labelFa : field.labelEn}
                    {field.unit ? (
                      <span className="text-muted-foreground font-mono ms-1">({field.unit})</span>
                    ) : null}
                  </span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-primary/10 text-primary">
                    {field.weight}%
                  </span>
                </div>
                {field.type === "combobox" ? (
                  <Combobox
                    options={(field.options || []).map((o) => ({ value: o.value, label: o.label }))}
                    value={params[field.key] || ""}
                    onChange={(v) => setField(field.key, v || "")}
                    placeholder={isRtl ? field.placeholderFa || "انتخاب..." : field.placeholderEn || "Select..."}
                    className="w-full h-9 rounded-xl bg-background text-xs"
                    allowClear
                    creatable
                  />
                ) : (
                  <Input
                    type={field.type === "number" ? "number" : "text"}
                    dir={field.type === "number" ? "ltr" : undefined}
                    value={params[field.key] || ""}
                    onChange={(e) => setField(field.key, e.target.value)}
                    placeholder={isRtl ? field.placeholderFa || "" : field.placeholderEn || ""}
                    className="h-9 rounded-xl bg-background text-xs"
                  />
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/40">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setParams({});
                setResults([]);
                setHasSearched(false);
              }}
              className="h-9 px-3 rounded-xl text-xs text-muted-foreground hover:text-foreground"
            >
              {isRtl ? "پاک کردن فیلترها" : "Clear Parameters"}
            </Button>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={loading || loadingAi}
                onClick={() => runSmartMatch(false)}
                className="h-9 px-4 rounded-xl text-xs font-bold gap-1.5"
              >
                {loading ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
                <span>{isRtl ? "تطبیق سریع وزن‌دار" : "Find Matches"}</span>
              </Button>
              <Button
                type="button"
                disabled={loading || loadingAi}
                onClick={() => runSmartMatch(true)}
                className="h-9 px-4 rounded-xl text-xs font-bold gap-1.5"
              >
                {loadingAi ? <Loader2 className="size-4 animate-spin" /> : <Sparkle className="size-4" weight="fill" />}
                <span>{isRtl ? "تحلیل هوشمند با AI" : "AI Smart Match"}</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Results */}
        {loading || loadingAi ? (
          <div className="py-10 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
            <Loader2 className="size-4 animate-spin text-primary" />
            <span>
              {loadingAi
                ? isRtl ? "در حال امتیازدهی و تحلیل با هوش مصنوعی..." : "Scoring & analyzing with AI..."
                : isRtl ? "در حال امتیازدهی در ۶,۹۸۵ رکورد آرشیو..." : "Scoring 6,985 archive records..."}
            </span>
          </div>
        ) : !hasSearched ? (
          <div className="py-8 text-center text-xs text-muted-foreground border border-dashed rounded-2xl bg-muted/10">
            {isRtl
              ? "حداقل یکی از فیلدهای بالا (مثل نوع سینی، قطر برج یا متریال) را پر کنید و روی «تطبیق سریع» یا «AI Smart Match» کلیک کنید."
              : "Fill in at least one parameter above and click Find Matches or AI Smart Match."}
          </div>
        ) : results.length === 0 ? (
          <div className="py-8 text-center text-xs text-muted-foreground border border-dashed rounded-2xl bg-muted/10">
            {isRtl
              ? "پروژه مشابهی با این مشخصات پیدا نشد. فیلترها را کمی عمومی‌تر کنید."
              : "No matching projects found. Try relaxing one or more parameters."}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="fa-num">
                {isRtl
                  ? `نمایش ${results.length} مورد برتر از ${totalMatched} پروژه منطبق`
                  : `Showing top ${results.length} of ${totalMatched} matching projects`}
              </span>
              {aiUsed && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 text-primary font-bold text-[10px]">
                  <Sparkle className="size-3" weight="fill" />
                  AI Ranked
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {results.map((item) => {
                const isPinned = pinned.some((p) => p.espJobNo === item.espJobNo);
                const t = tierMeta(item.tier);
                return (
                  <div
                    key={item.espJobNo}
                    className="p-4 rounded-2xl border border-border/60 bg-background hover:border-primary/40 transition-all flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 text-start">
                          <div className="flex items-center gap-2 flex-wrap">
                            <a
                              href={`/${locale}/projects/all-projects?search=${encodeURIComponent(item.espJobNo)}`}
                              dir="ltr"
                              className="font-mono text-xs font-extrabold text-primary hover:underline"
                              title={isRtl ? "باز کردن در جدول همه پروژه‌ها" : "Open in All Projects table"}
                            >
                              {item.espJobNo}
                            </a>
                            <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-bold border", t.badge)}>
                              {t.label}
                            </span>
                            {item.hasDrawing && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-foreground/80 font-semibold">
                                DWG
                              </span>
                            )}
                            {item.hasCalc && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-foreground/80 font-semibold">
                                Calc
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-bold text-foreground truncate mt-1">
                            <bdi>{item.client || "—"}</bdi>
                          </p>
                        </div>

                        <div className="shrink-0 text-center px-2.5 py-1 rounded-xl bg-muted/60 border border-border/50">
                          <span className={cn("text-sm font-extrabold fa-num leading-none block", t.ring)}>
                            {item.score}%
                          </span>
                          <span className="text-[9px] text-muted-foreground font-semibold">Match</span>
                        </div>
                      </div>

                      {item.specsSummary && (
                        <p dir="ltr" className="text-[11px] font-mono text-foreground/80 bg-muted/35 px-2.5 py-1 rounded-lg text-start">
                          {item.specsSummary}
                        </p>
                      )}

                      {item.description && (
                        <p className="text-[11px] text-muted-foreground line-clamp-2 text-start">
                          <bdi>{item.description}</bdi>
                        </p>
                      )}

                      {item.matchedFactors.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {item.matchedFactors.map((mf, i) => (
                            <span
                              key={i}
                              className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-[10px] font-semibold"
                            >
                              ✓ {mf}
                            </span>
                          ))}
                        </div>
                      )}

                      {item.aiReason && (
                        <p className="text-[11px] text-primary bg-primary/5 border border-primary/15 px-2.5 py-1.5 rounded-lg text-start">
                          <Sparkle className="size-3 inline me-1" weight="fill" />
                          <bdi>{item.aiReason}</bdi>
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/40 flex-wrap">
                      <div className="flex items-center gap-3">
                        <a
                          href={`/${locale}/projects/all-projects?search=${encodeURIComponent(item.espJobNo)}`}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline"
                        >
                          <ArrowUpRight className="size-3.5" />
                          <span>{isRtl ? "مشاهده در جدول پروژه‌ها" : "Open in All Projects"}</span>
                        </a>
                        {item.docRefUrl && (
                          <a
                            href={item.docRefUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-primary hover:underline"
                          >
                            <FileText className="size-3.5" />
                            <span>Doc Ref</span>
                          </a>
                        )}
                      </div>

                      <Button
                        type="button"
                        size="sm"
                        variant={isPinned ? "default" : "outline"}
                        onClick={() => togglePin(item)}
                        className="h-7 px-2.5 rounded-lg text-[11px] font-bold gap-1"
                      >
                        <PushPin className="size-3" weight={isPinned ? "fill" : "regular"} />
                        <span>{isPinned ? (isRtl ? "سنجاق‌شده" : "Pinned") : isRtl ? "سنجاق" : "Pin"}</span>
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// 4. PROJECT TAGS TAB (تگ‌های پروژه)
// ═══════════════════════════════════════════════════════════
export function ProjectTagsTab({ project, isRtl, onProjectUpdated }: TabProps) {
  const tags = project.tags || [];
  const [tagNo, setTagNo] = useState("");
  const [equipmentType, setEquipmentType] = useState("");
  const [service, setService] = useState("");
  const [material, setMaterial] = useState("");
  const [qty, setQty] = useState(1);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [serviceFilter, setServiceFilter] = useState<
    "all" | "3-11-9" | "3-12-9" | "3-15-7" | "h2" | "cyclic"
  >("all");

  const tagMetaList = useMemo(
    () => tags.map((t) => ({ tag: t, ...getTagH2Requirements(t) })),
    [tags]
  );

  const counts = useMemo(() => {
    let cs = 0;
    let las = 0;
    let ss = 0;
    let h2 = 0;
    let cyclic = 0;
    for (const item of tagMetaList) {
      if (item.info.governingSpec === "3-11-9") cs += 1;
      if (item.info.governingSpec === "3-12-9") las += 1;
      if (item.info.governingSpec === "3-15-7") ss += 1;
      if (item.info.isHydrogen) h2 += 1;
      if (item.info.isCyclic) cyclic += 1;
    }
    return { all: tags.length, cs, las, ss, h2, cyclic };
  }, [tagMetaList, tags.length]);

  const filteredList = useMemo(() => {
    if (serviceFilter === "3-11-9") return tagMetaList.filter((x) => x.info.governingSpec === "3-11-9");
    if (serviceFilter === "3-12-9") return tagMetaList.filter((x) => x.info.governingSpec === "3-12-9");
    if (serviceFilter === "3-15-7") return tagMetaList.filter((x) => x.info.governingSpec === "3-15-7");
    if (serviceFilter === "h2") return tagMetaList.filter((x) => x.info.isHydrogen);
    if (serviceFilter === "cyclic") return tagMetaList.filter((x) => x.info.isCyclic);
    return tagMetaList;
  }, [tagMetaList, serviceFilter]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const allFilteredExpanded =
    filteredList.length > 0 && filteredList.every((x) => !!expandedIds[x.tag.id]);

  const toggleExpandAll = () => {
    if (allFilteredExpanded) {
      setExpandedIds({});
      return;
    }
    const next: Record<string, boolean> = {};
    for (const item of filteredList) {
      next[item.tag.id] = true;
    }
    setExpandedIds(next);
  };

  const statusBadgeMeta = (status: H2RequirementStatus) => {
    if (status === "mandatory") {
      return {
        labelEn: "Mandatory",
        labelFa: "الزامی",
        cls: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
      };
    }
    if (status === "conditional") {
      return {
        labelEn: "Conditional",
        labelFa: "مشروط",
        cls: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
      };
    }
    return {
      labelEn: "N/A",
      labelFa: "عدم شمول",
      cls: "bg-muted text-muted-foreground border-border/60",
    };
  };

  const handleAdd = async () => {
    if (!tagNo.trim()) {
      toast.error(isRtl ? "شماره تگ الزامی است." : "Tag No. is required.");
      return;
    }
    const next: ProjectTagItem[] = [
      ...tags,
      {
        id: `tag_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        tagNo: tagNo.trim(),
        equipmentType: equipmentType.trim() || undefined,
        service: service.trim() || undefined,
        material: material.trim() || undefined,
        qty: Math.max(1, qty || 1),
        status: "engineering",
      },
    ];
    const ok = await patchProject(
      project,
      { tags: next },
      onProjectUpdated,
      isRtl ? "تگ جدید اضافه شد." : "Tag added."
    );
    if (ok) {
      setTagNo("");
      setEquipmentType("");
      setService("");
      setMaterial("");
      setQty(1);
    }
  };

  const handleStatusChange = async (id: string, status: ProjectTagItem["status"]) => {
    const next = tags.map((t) => (t.id === id ? { ...t, status } : t));
    await patchProject(project, { tags: next }, onProjectUpdated);
  };

  const handleDelete = async (id: string) => {
    await patchProject(
      project,
      { tags: tags.filter((t) => t.id !== id) },
      onProjectUpdated,
      isRtl ? "تگ حذف شد." : "Tag removed."
    );
  };

  return (
    <div className="p-4 sm:p-5 rounded-2xl border border-border/60 bg-card space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-foreground flex items-center gap-2">
            <Tag className="size-4.5 text-primary" />
            <span>{isRtl ? "تگ‌های تجهیزات پروژه" : "Project Equipment Tags"}</span>
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {isRtl
              ? "برای مشاهده‌ی شرایط عملیاتی و جدول الزامات اختصاصی سرویس هیدروژن (اسپک 3-11-9)، روی سرویس هر تگ کلیک کنید."
              : "Click any tag's service row to expand its operating conditions and tag-specific Hydrogen Service requirements (Spec 3-11-9)."}
          </p>
        </div>

        {tags.length > 0 && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={toggleExpandAll}
            className="h-8 rounded-xl text-[11px] font-semibold gap-1.5"
          >
            {allFilteredExpanded ? (
              <CaretDown className="size-3.5" />
            ) : (
              <CaretRight className="size-3.5" />
            )}
            <span>
              {allFilteredExpanded
                ? isRtl
                  ? "بستن همه"
                  : "Collapse All"
                : isRtl
                ? "باز کردن همه"
                : "Expand All"}
            </span>
          </Button>
        )}
      </div>

      <div className="p-3.5 rounded-2xl bg-muted/25 border border-border/50 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
        <div className="sm:col-span-2 space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground block">Tag No. *</span>
          <Input
            dir="ltr"
            value={tagNo}
            onChange={(e) => setTagNo(e.target.value)}
            placeholder="V-101"
            className="h-10 rounded-xl bg-background font-mono text-xs sm:text-sm"
          />
        </div>
        <div className="sm:col-span-3 space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground block">
            {isRtl ? "نوع تجهیز" : "Equipment Type"}
          </span>
          <Input
            value={equipmentType}
            onChange={(e) => setEquipmentType(e.target.value)}
            placeholder="Demister Pad"
            className="h-10 rounded-xl bg-background text-xs sm:text-sm"
          />
        </div>
        <div className="sm:col-span-2 space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground block">
            {isRtl ? "سرویس" : "Service"}
          </span>
          <Input
            value={service}
            onChange={(e) => setService(e.target.value)}
            placeholder="Gas / Vapor"
            className="h-10 rounded-xl bg-background text-xs sm:text-sm"
          />
        </div>
        <div className="sm:col-span-2 space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground block">
            {isRtl ? "متریال" : "Material"}
          </span>
          <Input
            dir="ltr"
            value={material}
            onChange={(e) => setMaterial(e.target.value)}
            placeholder="SS316L"
            className="h-10 rounded-xl bg-background font-mono text-xs sm:text-sm"
          />
        </div>
        <div className="sm:col-span-1 space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground block">Qty</span>
          <Input
            type="number"
            min={1}
            value={qty}
            onChange={(e) => setQty(Number(e.target.value) || 1)}
            className="h-10 rounded-xl bg-background text-center fa-num text-xs sm:text-sm"
          />
        </div>
        <div className="sm:col-span-2">
          <Button type="button" onClick={handleAdd} disabled={!tagNo.trim()} className="w-full h-10 rounded-xl gap-1.5 text-xs font-bold">
            <Plus className="size-4" />
            <span>{isRtl ? "افزودن" : "Add Tag"}</span>
          </Button>
        </div>
      </div>

      {tags.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: "all", labelEn: "All Tags", labelFa: "همه تگ‌ها", count: counts.all },
              { id: "3-11-9", labelEn: "3-11-9 Carbon Steel", labelFa: "3-11-9 کربن استیل", count: counts.cs },
              { id: "3-12-9", labelEn: "3-12-9 Low Alloy", labelFa: "3-12-9 کم‌آلیاژ", count: counts.las },
              { id: "3-15-7", labelEn: "3-15-7 Austenitic SS", labelFa: "3-15-7 استنلس استیل", count: counts.ss },
              { id: "h2", labelEn: "Hydrogen Service", labelFa: "سرویس هیدروژن", count: counts.h2 },
              { id: "cyclic", labelEn: "Cyclic Service", labelFa: "سرویس سیکلیک", count: counts.cyclic },
            ] as const
          ).map((f) => {
            const active = serviceFilter === f.id;
            return (
              <Button
                key={f.id}
                type="button"
                variant={active ? "default" : "outline"}
                size="sm"
                onClick={() => setServiceFilter(f.id)}
                className={cn(
                  "h-8 rounded-full text-[11px] font-semibold gap-1.5 px-3",
                  !active && f.id === "h2" && f.count > 0 && "border-amber-500/40 text-amber-700 dark:text-amber-300"
                )}
              >
                <span>{isRtl ? f.labelFa : f.labelEn}</span>
                <span className="fa-num opacity-80">({f.count})</span>
              </Button>
            );
          })}
        </div>
      )}

      {tags.length === 0 ? (
        <div className="py-8 text-center text-xs text-muted-foreground border border-dashed rounded-2xl bg-muted/10">
          {isRtl ? "هنوز تگی تعریف نشده است." : "No equipment tags added yet."}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border/60">
          <table className="w-full text-xs">
            <thead className="bg-muted/40 text-muted-foreground">
              <tr>
                <th className="px-2 py-2.5 w-9"></th>
                <th className="px-3 py-2.5 text-start font-bold">Tag No.</th>
                <th className="px-3 py-2.5 text-start font-bold">{isRtl ? "نوع تجهیز" : "Equipment"}</th>
                <th className="px-3 py-2.5 text-start font-bold">{isRtl ? "سرویس و الزامات" : "Service & Requirements"}</th>
                <th className="px-3 py-2.5 text-start font-bold">{isRtl ? "متریال" : "Material"}</th>
                <th className="px-3 py-2.5 text-center font-bold">Qty</th>
                <th className="px-3 py-2.5 text-start font-bold">{isRtl ? "وضعیت" : "Status"}</th>
                <th className="px-3 py-2.5 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40 bg-background">
              {filteredList.map(({ tag: t, info, rows }) => {
                const isOpen = !!expandedIds[t.id];
                const mandatoryCount = rows.filter((r) => r.status === "mandatory").length;
                const conditionalCount = rows.filter((r) => r.status === "conditional").length;

                return (
                  <React.Fragment key={t.id}>
                    <tr
                      className={cn(
                        "transition-colors hover:bg-muted/20",
                        isOpen && "bg-muted/15"
                      )}
                    >
                      <td className="px-2 py-2 text-center">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => toggleExpand(t.id)}
                          aria-label={isOpen ? "Collapse details" : "Expand details"}
                          className="size-7 rounded-lg text-muted-foreground hover:text-foreground"
                        >
                          {isOpen ? (
                            <CaretDown className="size-3.5" />
                          ) : (
                            <CaretRight className="size-3.5" />
                          )}
                        </Button>
                      </td>
                      <td className="px-3 py-2 font-mono font-bold text-primary whitespace-nowrap" dir="ltr">
                        {t.tagNo}
                      </td>
                      <td className="px-3 py-2 font-semibold">{t.equipmentType || "—"}</td>
                      <td className="px-3 py-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleExpand(t.id)}
                          className="h-auto p-1 -ms-1 rounded-lg flex flex-wrap items-center justify-start gap-1.5 text-start hover:bg-muted/50"
                        >
                          <span className="text-muted-foreground font-medium">
                            {t.service || "—"}
                          </span>
                          <span
                            dir="ltr"
                            className={cn(
                              "inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border",
                              info.governingSpec === "3-15-7"
                                ? "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30"
                                : info.governingSpec === "3-12-9"
                                ? "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30"
                                : "bg-muted text-foreground/80 border-border/60"
                            )}
                          >
                            {info.governingSpec}{" "}
                            {info.governingSpec === "3-15-7"
                              ? "SS"
                              : info.governingSpec === "3-12-9"
                              ? "LAS"
                              : "CS"}
                          </span>
                          {info.isHydrogen && (
                            <span
                              dir="ltr"
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30"
                            >
                              <ShieldWarning className="size-3" />
                              H₂ ({mandatoryCount})
                            </span>
                          )}
                          {info.isCyclic && (
                            <span
                              dir="ltr"
                              className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/30"
                            >
                              Cyclic
                            </span>
                          )}
                          {info.isHighTemp370 && (
                            <span
                              dir="ltr"
                              className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30"
                            >
                              {info.temperature || ">370°C"}
                            </span>
                          )}
                          {!info.isHydrogen && !info.isCyclic && (
                            <span className="text-[10px] text-muted-foreground/70 underline decoration-dotted">
                              {isRtl ? "جزئیات" : "Details"}
                            </span>
                          )}
                        </Button>
                      </td>
                      <td className="px-3 py-2 font-mono whitespace-nowrap" dir="ltr">
                        {t.material || "—"}
                      </td>
                      <td className="px-3 py-2 text-center fa-num font-bold">{t.qty || 1}</td>
                      <td className="px-3 py-2 min-w-[140px]">
                        <Combobox
                          options={[
                            { value: "pending", label: "Pending" },
                            { value: "engineering", label: "Engineering" },
                            { value: "fabrication", label: "Fabrication" },
                            { value: "ready", label: "Ready" },
                            { value: "delivered", label: "Delivered" },
                          ]}
                          value={t.status}
                          onChange={(v) =>
                            handleStatusChange(t.id, (v as ProjectTagItem["status"]) || "engineering")
                          }
                          className="h-8 rounded-lg text-[11px] bg-background"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(t.id)}
                          className="size-7 rounded-lg text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </td>
                    </tr>

                    {isOpen && (
                      <tr className="bg-muted/10">
                        <td colSpan={8} className="p-3 sm:p-4 animate-in fade-in duration-150">
                          <div className="space-y-3 rounded-xl border border-border/60 bg-card p-3.5">
                            {/* Operating conditions strip */}
                            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-border/50">
                              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                <span className="font-mono font-bold text-primary" dir="ltr">
                                  {t.tagNo}
                                </span>
                                {info.pressure && (
                                  <span className="px-2 py-0.5 rounded-md bg-muted font-mono" dir="ltr">
                                    P = {info.pressure}
                                  </span>
                                )}
                                {info.temperature && (
                                  <span
                                    className={cn(
                                      "px-2 py-0.5 rounded-md font-mono",
                                      info.isHighTemp370
                                        ? "bg-rose-500/15 text-rose-700 dark:text-rose-300 font-bold"
                                        : "bg-muted"
                                    )}
                                    dir="ltr"
                                  >
                                    T = {info.temperature}
                                  </span>
                                )}
                                {info.dimensions && (
                                  <span className="px-2 py-0.5 rounded-md bg-muted font-mono" dir="ltr">
                                    ID/TL = {info.dimensions}
                                  </span>
                                )}
                                {info.support && (
                                  <span className="px-2 py-0.5 rounded-md bg-muted" dir="ltr">
                                    Support: {info.support}
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-1.5 text-[10px] font-semibold">
                                <span
                                  dir="ltr"
                                  className="px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/25 font-mono"
                                >
                                  {isRtl ? info.governingSpecTitleFa : info.governingSpecTitleEn}
                                </span>
                                {mandatoryCount > 0 && (
                                  <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                                    {isRtl
                                      ? `${mandatoryCount} بند الزامی`
                                      : `${mandatoryCount} Mandatory`}
                                  </span>
                                )}
                                {conditionalCount > 0 && (
                                  <span className="px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30">
                                    {isRtl
                                      ? `${conditionalCount} بند مشروط`
                                      : `${conditionalCount} Conditional`}
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Specific requirements table */}
                            {rows.length > 0 ? (
                              <div className="overflow-x-auto rounded-lg border border-border/60">
                                <table className="w-full text-[11px]">
                                  <thead className="bg-muted/50 text-muted-foreground">
                                    <tr>
                                      <th className="px-2.5 py-2 text-start font-bold whitespace-nowrap">
                                        {isRtl ? "بند (صفحه)" : "Clause (p.)"}
                                      </th>
                                      <th className="px-2.5 py-2 text-start font-bold whitespace-nowrap">
                                        {isRtl ? "حوزه" : "Category"}
                                      </th>
                                      <th className="px-2.5 py-2 text-start font-bold min-w-[260px]">
                                        {isRtl ? "الزام دقیق و معیار پذیرش" : "Requirement & Acceptance Criteria"}
                                      </th>
                                      <th className="px-2.5 py-2 text-start font-bold min-w-[160px]">
                                        {isRtl ? "دلیل اعمال برای این تگ" : "Applicability Reason"}
                                      </th>
                                      <th className="px-2.5 py-2 text-center font-bold whitespace-nowrap">
                                        {isRtl ? "وضعیت" : "Status"}
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-border/40 bg-background">
                                    {rows.map((r) => {
                                      const st = statusBadgeMeta(r.status);
                                      return (
                                        <tr
                                          key={r.clause}
                                          className={cn(
                                            r.status === "na" && "opacity-60 bg-muted/10"
                                          )}
                                        >
                                          <td className="px-2.5 py-2 font-mono font-bold whitespace-nowrap" dir="ltr">
                                            <div className="text-primary">{r.spec} · {r.clause}</div>
                                            <div className="text-[10px] font-normal text-muted-foreground">
                                              p. {r.page}
                                            </div>
                                          </td>
                                          <td className="px-2.5 py-2 font-semibold whitespace-nowrap">
                                            {isRtl ? r.categoryFa : r.categoryEn}
                                          </td>
                                          <td className="px-2.5 py-2 leading-relaxed">
                                            <div className="font-bold text-foreground mb-0.5">
                                              {isRtl ? r.titleFa : r.titleEn}
                                            </div>
                                            <div className="text-muted-foreground">
                                              {isRtl ? r.requirementFa : r.requirementEn}
                                            </div>
                                          </td>
                                          <td className="px-2.5 py-2 text-muted-foreground">
                                            {isRtl ? r.reasonFa : r.reasonEn}
                                          </td>
                                          <td className="px-2.5 py-2 text-center whitespace-nowrap">
                                            <span
                                              className={cn(
                                                "inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border",
                                                st.cls
                                              )}
                                            >
                                              {isRtl ? st.labelFa : st.labelEn}
                                            </span>
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            ) : (
                              <div className="rounded-lg border border-dashed border-border/60 bg-muted/10 p-3 text-[11px] text-muted-foreground">
                                {isRtl
                                  ? `بند ویژه‌ی سرویس هیدروژن یا دمای بالا از اسپک ${info.governingSpec} روی این تگ ثبت نشده است.`
                                  : `No special Hydrogen or high-temperature clauses from Spec ${info.governingSpec} apply to this tag.`}
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// 5. VDIS TAB (Enterprise Tag-Grouped DCC Register & History)
// ═══════════════════════════════════════════════════════════
const REV_STATUS_META: Record<
  ProjectVdisRevision["status"],
  { labelEn: string; labelFa: string; cls: string }
> = {
  issued: {
    labelEn: "Issued",
    labelFa: "ارسال‌شده",
    cls: "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/30",
  },
  code1_approved: {
    labelEn: "Code 1 — Approved",
    labelFa: "کد ۱ — تایید",
    cls: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  },
  code2_comments: {
    labelEn: "Code 2 — Minor Comments",
    labelFa: "کد ۲ — تایید با کامنت جزئی",
    cls: "bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/30",
  },
  code3_commented: {
    labelEn: "Code 3 — Commented",
    labelFa: "کد ۳ — اصلاح و ارسال مجدد",
    cls: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30",
  },
  code4_rejected: {
    labelEn: "Code 4 — Rejected",
    labelFa: "کد ۴ — مردود",
    cls: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30",
  },
  info: {
    labelEn: "For Info",
    labelFa: "جهت اطلاع",
    cls: "bg-muted text-muted-foreground border-border/50",
  },
};

export function ProjectVdisTab({ project, isRtl, onProjectUpdated }: TabProps) {
  const vdis = project.vdis || [];
  const tags = project.tags || [];
  const dccDocs = project.dccDocuments || [];

  const [docNo, setDocNo] = useState("");
  const [title, setTitle] = useState("");
  const [discipline, setDiscipline] = useState("Mechanical");
  const [tagNo, setTagNo] = useState("");
  const [rev, setRev] = useState("0");
  const [purpose, setPurpose] = useState<ProjectVdisItem["purpose"]>("IFA");
  const [dueDate, setDueDate] = useState("");

  const [search, setSearch] = useState("");
  const [groupByTag, setGroupByTag] = useState(true);
  const [collapsedTags, setCollapsedTags] = useState<Record<string, boolean>>({});
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);

  // Add revision / transmittal form inside dialog
  const [revCode, setRevCode] = useState("00");
  const [revPurpose, setRevPurpose] = useState<ProjectVdisRevision["purpose"]>("IFA");
  const [revDirection, setRevDirection] = useState<"out" | "in">("out");
  const [revTransmittal, setRevTransmittal] = useState("");
  const [revSentDate, setRevSentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [revReceivedDate, setRevReceivedDate] = useState("");
  const [revStatus, setRevStatus] = useState<ProjectVdisRevision["status"]>("issued");
  const [revNotes, setRevNotes] = useState("");
  const [revFile, setRevFile] = useState<{ name: string; url: string } | null>(null);
  const revFileRef = useRef<HTMLInputElement>(null);

  const selectedDoc = useMemo(
    () => vdis.find((d) => d.id === selectedDocId) || null,
    [vdis, selectedDocId]
  );

  // Match DCC transmittals belonging to a VDIS document
  const getLinkedDcc = (item: ProjectVdisItem): ProjectDccDocument[] => {
    const cleanDoc = item.docNo.trim().toLowerCase();
    return dccDocs.filter((d) => {
      const ref = (d.docRef || "").trim().toLowerCase();
      return ref && (ref.includes(cleanDoc) || cleanDoc.includes(ref));
    });
  };

  // Merge logged revisions + linked DCC transmittals into one chronological DCC history table
  const getCombinedHistory = (item: ProjectVdisItem): ProjectVdisRevision[] => {
    const explicit = item.revisions || [];
    const linked = getLinkedDcc(item).map<ProjectVdisRevision>((d) => ({
      id: `dcc_link_${d.id}`,
      rev: d.rev || "00",
      purpose: "IFR",
      transmittalNo: d.transmittalNo,
      direction: d.direction,
      sentDate: d.direction === "out" ? d.date : undefined,
      receivedDate: d.direction === "in" ? d.date : undefined,
      status:
        d.status === "approved"
          ? "code1_approved"
          : d.status === "action_required"
            ? "code3_commented"
            : d.direction === "in"
              ? "info"
              : "issued",
      fileName: d.fileName,
      url: d.url,
      notes: d.title,
    }));
    const seen = new Set(explicit.map((r) => `${r.transmittalNo || ""}|${r.rev}|${r.direction}`));
    const merged = [...explicit];
    for (const l of linked) {
      const key = `${l.transmittalNo || ""}|${l.rev}|${l.direction}`;
      if (!seen.has(key)) merged.push(l);
    }
    return merged.sort((a, b) =>
      String(b.sentDate || b.receivedDate || "").localeCompare(String(a.sentDate || a.receivedDate || ""))
    );
  };

  const tagOptions = useMemo<ComboboxOption[]>(
    () => [
      { value: "ALL", label: isRtl ? "کل پروژه (General)" : "General (All Tags)" },
      ...tags.map((t) => ({ value: t.tagNo, label: t.tagNo, hint: t.equipmentType })),
    ],
    [tags, isRtl]
  );

  const filteredVdis = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return vdis;
    return vdis.filter((v) =>
      [v.docNo, v.title, v.tagNo || "", v.discipline, v.purpose]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [vdis, search]);

  const groupedEntries = useMemo(() => {
    const map = new Map<string, ProjectVdisItem[]>();
    for (const item of filteredVdis) {
      const key = (item.tagNo || "ALL").trim() || "ALL";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(item);
    }
    return Array.from(map.entries()).sort(([a], [b]) => {
      if (a === "ALL") return 1;
      if (b === "ALL") return -1;
      return a.localeCompare(b);
    });
  }, [filteredVdis]);

  const handleAdd = async () => {
    if (!docNo.trim() || !title.trim()) {
      toast.error(isRtl ? "شماره مدرک و عنوان الزامی است." : "Doc No. and Title are required.");
      return;
    }
    const next: ProjectVdisItem[] = [
      ...vdis,
      {
        id: `vdis_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        docNo: docNo.trim(),
        title: title.trim(),
        discipline,
        tagNo: tagNo || "ALL",
        rev: rev.trim() || "0",
        purpose,
        dueDate: dueDate || undefined,
        status: "pending",
        revisions: [],
      },
    ];
    const ok = await patchProject(
      project,
      { vdis: next },
      onProjectUpdated,
      isRtl ? "آیتم جدید به VDIS اضافه شد." : "VDIS item added."
    );
    if (ok) {
      setDocNo("");
      setTitle("");
      setRev("0");
      setDueDate("");
    }
  };

  const handleStatusChange = async (id: string, status: ProjectVdisItem["status"]) => {
    await patchProject(
      project,
      { vdis: vdis.map((v) => (v.id === id ? { ...v, status } : v)) },
      onProjectUpdated
    );
  };

  const handleDelete = async (id: string) => {
    await patchProject(project, { vdis: vdis.filter((v) => v.id !== id) }, onProjectUpdated);
    if (selectedDocId === id) setSelectedDocId(null);
  };

  const handlePickRevFile = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    try {
      const item = await readAttachmentFile(files[0]);
      setRevFile({ name: item.name, url: item.url || "" });
      toast.success(item.name);
    } catch (err: any) {
      toast.error(err?.message || "Failed to read file");
    } finally {
      if (revFileRef.current) revFileRef.current.value = "";
    }
  };

  const handleAddRevision = async () => {
    if (!selectedDoc) return;
    if (!revCode.trim()) {
      toast.error(isRtl ? "شماره رویژن الزامی است." : "Revision code is required.");
      return;
    }
    const newRev: ProjectVdisRevision = {
      id: `rev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      rev: revCode.trim(),
      purpose: revPurpose,
      transmittalNo: revTransmittal.trim() || undefined,
      direction: revDirection,
      sentDate: revSentDate || undefined,
      receivedDate: revReceivedDate || undefined,
      status: revStatus,
      fileName: revFile?.name,
      url: revFile?.url,
      notes: revNotes.trim() || undefined,
    };

    const nextVdis = vdis.map((item) => {
      if (item.id !== selectedDoc.id) return item;
      const autoStatus: ProjectVdisItem["status"] =
        revStatus === "code1_approved" || revStatus === "code2_comments"
          ? "approved"
          : revStatus === "code4_rejected"
            ? "rejected"
            : revStatus === "code3_commented"
              ? "under_review"
              : "submitted";
      return {
        ...item,
        rev: newRev.rev,
        purpose: newRev.purpose,
        status: autoStatus,
        revisions: [newRev, ...(item.revisions || [])],
      };
    });

    const ok = await patchProject(
      project,
      { vdis: nextVdis },
      onProjectUpdated,
      isRtl ? "رویژن و ترنسمیتال ثبت شد." : "Revision & transmittal logged."
    );
    if (ok) {
      setRevTransmittal("");
      setRevReceivedDate("");
      setRevNotes("");
      setRevFile(null);
    }
  };

  const handleDeleteRevision = async (docId: string, revId: string) => {
    const nextVdis = vdis.map((item) =>
      item.id === docId
        ? { ...item, revisions: (item.revisions || []).filter((r) => r.id !== revId) }
        : item
    );
    await patchProject(project, { vdis: nextVdis }, onProjectUpdated);
  };

  const approvedCount = vdis.filter((v) => v.status === "approved").length;
  const underReviewCount = vdis.filter((v) => v.status === "under_review" || v.status === "submitted").length;
  const withTransmittalCount = vdis.filter((v) => getCombinedHistory(v).length > 0).length;

  const renderRowsTable = (items: ProjectVdisItem[]) => (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead className="bg-muted/35 text-muted-foreground border-b border-border/50">
          <tr>
            <th className="px-3 py-2 text-start font-bold whitespace-nowrap">Doc No.</th>
            <th className="px-3 py-2 text-start font-bold">{isRtl ? "عنوان مدرک" : "Document Title"}</th>
            {!groupByTag && <th className="px-3 py-2 text-start font-bold whitespace-nowrap">Tag</th>}
            <th className="px-3 py-2 text-start font-bold whitespace-nowrap">{isRtl ? "دیسیپلین" : "Disc."}</th>
            <th className="px-3 py-2 text-center font-bold whitespace-nowrap">Rev</th>
            <th className="px-3 py-2 text-center font-bold whitespace-nowrap">Purpose</th>
            <th className="px-3 py-2 text-start font-bold whitespace-nowrap">{isRtl ? "آخرین ترنسمیتال" : "Latest Transmittal"}</th>
            <th className="px-3 py-2 text-start font-bold whitespace-nowrap">{isRtl ? "ارسال / دریافت" : "Sent / Recv."}</th>
            <th className="px-3 py-2 text-start font-bold whitespace-nowrap">{isRtl ? "وضعیت" : "Status"}</th>
            <th className="px-2 py-2 w-16 text-center font-bold">{isRtl ? "سوابق" : "Log"}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/40 bg-background">
          {items.map((item) => {
            const history = getCombinedHistory(item);
            const latest = history[0];
            return (
              <tr
                key={item.id}
                onClick={() => setSelectedDocId(item.id)}
                className="hover:bg-primary/[0.04] transition-colors cursor-pointer group"
              >
                <td className="px-3 py-2.5 font-mono font-bold text-primary whitespace-nowrap" dir="ltr">
                  <span className="group-hover:underline">{item.docNo}</span>
                </td>
                <td className="px-3 py-2.5 font-semibold text-foreground min-w-[200px]">
                  <bdi>{item.title}</bdi>
                </td>
                {!groupByTag && (
                  <td className="px-3 py-2.5 font-mono text-muted-foreground whitespace-nowrap" dir="ltr">
                    {item.tagNo || "ALL"}
                  </td>
                )}
                <td className="px-3 py-2.5 text-muted-foreground whitespace-nowrap">{item.discipline}</td>
                <td className="px-3 py-2.5 text-center font-mono font-bold whitespace-nowrap">{item.rev}</td>
                <td className="px-3 py-2.5 text-center whitespace-nowrap">
                  <span className="px-2 py-0.5 rounded bg-muted text-foreground font-mono text-[10px] font-bold">
                    {item.purpose}
                  </span>
                </td>
                <td className="px-3 py-2.5 whitespace-nowrap" dir="ltr">
                  {latest?.transmittalNo ? (
                    <span className="font-mono text-[11px] font-semibold text-foreground">
                      {latest.transmittalNo}
                    </span>
                  ) : (
                    <span className="text-muted-foreground text-[11px]">—</span>
                  )}
                </td>
                <td className="px-3 py-2.5 font-mono text-[10.5px] text-muted-foreground whitespace-nowrap" dir="ltr">
                  {latest ? (
                    <span>
                      {latest.sentDate || "—"} / {latest.receivedDate || "—"}
                    </span>
                  ) : item.dueDate ? (
                    <span>Due: {item.dueDate}</span>
                  ) : (
                    <span>—</span>
                  )}
                </td>
                <td
                  className="px-3 py-2 min-w-[138px]"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Combobox
                    options={[
                      { value: "pending", label: "Pending" },
                      { value: "submitted", label: "Submitted" },
                      { value: "under_review", label: "Under Review" },
                      { value: "approved", label: "Approved" },
                      { value: "rejected", label: "Rejected" },
                    ]}
                    value={item.status}
                    onChange={(v) => handleStatusChange(item.id, (v as ProjectVdisItem["status"]) || "pending")}
                    className="h-7 rounded-lg text-[11px] bg-background"
                  />
                </td>
                <td
                  className="px-2 py-2 whitespace-nowrap"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedDocId(item.id)}
                      className="h-7 px-1.5 rounded-lg text-primary hover:bg-primary/10 gap-1 text-[10px] font-bold fa-num"
                      title={isRtl ? "مشاهده تاریخچه رویژن و ترنسمیتال" : "View revisions & transmittals"}
                    >
                      <ClockCounterClockwise className="size-3.5" />
                      {history.length > 0 ? history.length : ""}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(item.id)}
                      className="size-7 rounded-lg text-muted-foreground hover:text-destructive"
                    >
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
  );

  return (
    <div className="space-y-4">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {[
          { label: isRtl ? "کل مدارک VDIS" : "Total Documents", val: vdis.length, cls: "bg-card border-border/60 text-foreground" },
          { label: isRtl ? "تاییدشده (Code 1/2)" : "Approved", val: approvedCount, cls: "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300" },
          { label: isRtl ? "در حال بررسی / ارسالی" : "Under Review", val: underReviewCount, cls: "bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300" },
          { label: isRtl ? "دارای ترنسمیتال" : "With Transmittals", val: withTransmittalCount, cls: "bg-sky-500/10 border-sky-500/30 text-sky-700 dark:text-sky-300" },
        ].map((k) => (
          <div key={k.label} className={cn("p-3 rounded-2xl border text-start", k.cls)}>
            <span className="text-[11px] font-semibold opacity-80 block">{k.label}</span>
            <span className="text-xl font-extrabold fa-num">{k.val}</span>
          </div>
        ))}
      </div>

      {/* Add Document Card */}
      <div className="p-4 sm:p-5 rounded-2xl border border-border/60 bg-card space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-foreground flex items-center gap-2">
              <ClipboardText className="size-4.5 text-primary" />
              <span>{isRtl ? "دفتر کنترل مدارک VDIS (دسته‌بندی‌شده بر اساس تگ)" : "VDIS Document Control Register"}</span>
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              {isRtl
                ? "روی هر مدرک کلیک کنید تا تمام رویژن‌ها، ترنسمیتال‌های ارسالی/دریافتی و تاریخ‌های آن را ببینید و ثبت کنید."
                : "Click any document row to view & log all revisions, transmittals, sent/received dates, and return codes."}
            </p>
          </div>
        </div>

        {/* Add Form */}
        <div className="p-3.5 rounded-2xl bg-muted/25 border border-border/50 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
          <div className="sm:col-span-3 space-y-1">
            <span className="text-[11px] font-semibold text-muted-foreground block">Doc No. *</span>
            <Input
              dir="ltr"
              value={docNo}
              onChange={(e) => setDocNo(e.target.value)}
              placeholder={`${project.espNumber}-MEC-DWG-001`}
              className="h-9 rounded-xl bg-background font-mono text-xs"
            />
          </div>
          <div className="sm:col-span-3 space-y-1">
            <span className="text-[11px] font-semibold text-muted-foreground block">
              {isRtl ? "عنوان مدرک *" : "Document Title *"}
            </span>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="General Arrangement Drawing"
              className="h-9 rounded-xl bg-background text-xs"
            />
          </div>
          <div className="sm:col-span-2 space-y-1">
            <span className="text-[11px] font-semibold text-muted-foreground block">Tag</span>
            <Combobox
              options={tagOptions}
              value={tagNo}
              onChange={(v) => setTagNo(v || "")}
              placeholder="ALL"
              className="h-9 rounded-xl bg-background text-xs"
              creatable
            />
          </div>
          <div className="sm:col-span-1 space-y-1">
            <span className="text-[11px] font-semibold text-muted-foreground block">Rev</span>
            <Input
              dir="ltr"
              value={rev}
              onChange={(e) => setRev(e.target.value)}
              className="h-9 rounded-xl bg-background text-center font-mono text-xs"
            />
          </div>
          <div className="sm:col-span-1 space-y-1">
            <span className="text-[11px] font-semibold text-muted-foreground block">Purpose</span>
            <Combobox
              options={[
                { value: "IFA", label: "IFA" },
                { value: "IFR", label: "IFR" },
                { value: "IFC", label: "IFC" },
                { value: "IFI", label: "IFI" },
                { value: "As-Built", label: "As-Built" },
              ]}
              value={purpose}
              onChange={(v) => setPurpose((v as ProjectVdisItem["purpose"]) || "IFA")}
              className="h-9 rounded-xl bg-background text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <Button type="button" onClick={handleAdd} disabled={!docNo.trim() || !title.trim()} className="w-full h-9 rounded-xl gap-1.5 text-xs font-bold">
              <Plus className="size-4" />
              <span>{isRtl ? "افزودن" : "Add VDIS"}</span>
            </Button>
          </div>
        </div>

        {/* Search + Group Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="size-4 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isRtl ? "جستجو در شماره مدرک، عنوان یا تگ..." : "Search Doc No., title, or tag..."}
              className="h-9 rounded-xl ps-9 bg-background text-xs"
            />
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant={groupByTag ? "default" : "outline"}
              onClick={() => setGroupByTag((v) => !v)}
              className="h-9 px-3 rounded-xl text-xs font-bold gap-1.5"
            >
              <Tag className="size-3.5" />
              <span>{isRtl ? "دسته‌بندی بر اساس تگ" : "Group by Tag"}</span>
            </Button>
          </div>
        </div>

        {/* Register Output */}
        {filteredVdis.length === 0 ? (
          <div className="py-10 text-center text-xs text-muted-foreground border border-dashed rounded-2xl bg-muted/10">
            {isRtl ? "مدرکی در VDIS یافت نشد." : "No VDIS entries found."}
          </div>
        ) : groupByTag ? (
          <div className="space-y-3">
            {groupedEntries.map(([tagKey, items]) => {
              const isCollapsed = Boolean(collapsedTags[tagKey]);
              const tagApproved = items.filter((i) => i.status === "approved").length;
              const pct = items.length > 0 ? Math.round((tagApproved / items.length) * 100) : 0;
              const tagMeta = tags.find((t) => t.tagNo.toUpperCase() === tagKey.toUpperCase());
              return (
                <div key={tagKey} className="rounded-2xl border border-border/60 overflow-hidden bg-background">
                  <button
                    type="button"
                    onClick={() =>
                      setCollapsedTags((prev) => ({ ...prev, [tagKey]: !prev[tagKey] }))
                    }
                    className="w-full px-4 py-2.5 bg-muted/30 hover:bg-muted/50 transition-colors flex items-center justify-between gap-3 cursor-pointer text-start"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {isCollapsed ? (
                        <CaretRight className="size-4 text-muted-foreground shrink-0" />
                      ) : (
                        <CaretDown className="size-4 text-primary shrink-0" />
                      )}
                      <span dir="ltr" className="font-mono text-xs sm:text-sm font-extrabold text-primary shrink-0">
                        {tagKey === "ALL" ? (isRtl ? "General (All Tags)" : "General (All Tags)") : tagKey}
                      </span>
                      {tagMeta?.equipmentType && (
                        <span className="text-[11px] text-muted-foreground truncate hidden sm:inline">
                          — {tagMeta.equipmentType}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 shrink-0 fa-num">
                      <div className="hidden sm:flex items-center gap-1.5">
                        <div className="w-20 h-1.5 rounded-full bg-muted overflow-hidden">
                          <div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-[10px] font-bold text-emerald-600">{pct}%</span>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold">
                        {items.length} {isRtl ? "مدرک" : "docs"}
                      </span>
                    </div>
                  </button>
                  {!isCollapsed && renderRowsTable(items)}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-border/60 overflow-hidden bg-background">
            {renderRowsTable(filteredVdis)}
          </div>
        )}
      </div>

      {/* ── Document Revision & Transmittal History Dialog (DCC Style) ── */}
      <Dialog open={Boolean(selectedDoc)} onOpenChange={(o) => !o && setSelectedDocId(null)}>
        <DialogContent className="sm:max-w-4xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
          {selectedDoc && (() => {
            const history = getCombinedHistory(selectedDoc);
            return (
              <>
                <DialogHeader className="px-5 py-4 border-b border-border/60 bg-muted/25 text-start shrink-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span dir="ltr" className="font-mono text-xs font-extrabold px-2.5 py-0.5 rounded-lg bg-primary/10 text-primary border border-primary/20">
                      {selectedDoc.docNo}
                    </span>
                    <span dir="ltr" className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-muted text-foreground">
                      Tag: {selectedDoc.tagNo || "ALL"}
                    </span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-muted text-muted-foreground">
                      Rev {selectedDoc.rev} · {selectedDoc.purpose}
                    </span>
                  </div>
                  <DialogTitle className="text-base font-extrabold text-foreground mt-1.5 text-start">
                    <bdi>{selectedDoc.title}</bdi>
                  </DialogTitle>
                  <DialogDescription className="text-xs text-start">
                    {isRtl
                      ? "تاریخچه کامل رویژن‌ها، ترنسمیتال‌های ارسالی/دریافتی و کد وضعیت بازگشت کارفرما"
                      : "Complete revision log, outgoing/incoming transmittals, sent/received dates, and client return codes."}
                  </DialogDescription>
                </DialogHeader>

                <div className="flex-1 overflow-y-auto p-5 space-y-4">
                  {/* Log New Revision / Transmittal Form */}
                  <div className="p-4 rounded-2xl border border-border/60 bg-muted/20 space-y-3">
                    <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5">
                      <Plus className="size-4 text-primary" />
                      <span>{isRtl ? "ثبت رویژن / ترنسمیتال جدید" : "Log New Revision / Transmittal"}</span>
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                      <div className="sm:col-span-1 space-y-1">
                        <span className="text-[10.5px] font-semibold text-muted-foreground block">Rev</span>
                        <Input dir="ltr" value={revCode} onChange={(e) => setRevCode(e.target.value)} className="h-9 rounded-lg bg-background font-mono text-xs text-center" />
                      </div>
                      <div className="sm:col-span-2 space-y-1">
                        <span className="text-[10.5px] font-semibold text-muted-foreground block">Purpose</span>
                        <Combobox
                          options={[
                            { value: "IFR", label: "IFR" },
                            { value: "IFA", label: "IFA" },
                            { value: "IFC", label: "IFC" },
                            { value: "IFI", label: "IFI" },
                            { value: "As-Built", label: "As-Built" },
                          ]}
                          value={revPurpose}
                          onChange={(v) => setRevPurpose((v as ProjectVdisRevision["purpose"]) || "IFA")}
                          className="h-9 rounded-lg bg-background text-xs"
                        />
                      </div>
                      <div className="sm:col-span-2 space-y-1">
                        <span className="text-[10.5px] font-semibold text-muted-foreground block">{isRtl ? "جهت" : "Direction"}</span>
                        <Combobox
                          options={[
                            { value: "out", label: "OUT (Sent)" },
                            { value: "in", label: "IN (Received)" },
                          ]}
                          value={revDirection}
                          onChange={(v) => setRevDirection((v as "out" | "in") || "out")}
                          className="h-9 rounded-lg bg-background text-xs"
                        />
                      </div>
                      <div className="sm:col-span-3 space-y-1">
                        <span className="text-[10.5px] font-semibold text-muted-foreground block">Transmittal No.</span>
                        <Input dir="ltr" value={revTransmittal} onChange={(e) => setRevTransmittal(e.target.value)} placeholder="DPLL-ES1-EH-T-0005" className="h-9 rounded-lg bg-background font-mono text-xs" />
                      </div>
                      <div className="sm:col-span-2 space-y-1">
                        <span className="text-[10.5px] font-semibold text-muted-foreground block">{isRtl ? "تاریخ ارسال" : "Sent Date"}</span>
                        <Input type="date" dir="ltr" value={revSentDate} onChange={(e) => setRevSentDate(e.target.value)} className="h-9 rounded-lg bg-background text-xs" />
                      </div>
                      <div className="sm:col-span-2 space-y-1">
                        <span className="text-[10.5px] font-semibold text-muted-foreground block">{isRtl ? "تاریخ دریافت" : "Received Date"}</span>
                        <Input type="date" dir="ltr" value={revReceivedDate} onChange={(e) => setRevReceivedDate(e.target.value)} className="h-9 rounded-lg bg-background text-xs" />
                      </div>
                      <div className="sm:col-span-4 space-y-1">
                        <span className="text-[10.5px] font-semibold text-muted-foreground block">{isRtl ? "کد وضعیت / بازگشت" : "Return Code / Status"}</span>
                        <Combobox
                          options={Object.entries(REV_STATUS_META).map(([k, m]) => ({
                            value: k,
                            label: isRtl ? m.labelFa : m.labelEn,
                          }))}
                          value={revStatus}
                          onChange={(v) => setRevStatus((v as ProjectVdisRevision["status"]) || "issued")}
                          className="h-9 rounded-lg bg-background text-xs"
                        />
                      </div>
                      <div className="sm:col-span-5 space-y-1">
                        <span className="text-[10.5px] font-semibold text-muted-foreground block">{isRtl ? "توضیح / کامنت" : "Notes"}</span>
                        <Input value={revNotes} onChange={(e) => setRevNotes(e.target.value)} placeholder={isRtl ? "توضیحات مختصر..." : "Optional notes..."} className="h-9 rounded-lg bg-background text-xs" />
                      </div>
                      <div className="sm:col-span-3 flex gap-1.5">
                        <input ref={revFileRef} type="file" className="hidden" onChange={(e) => handlePickRevFile(e.target.files)} />
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => revFileRef.current?.click()}
                          className={cn("h-9 w-9 rounded-lg shrink-0", revFile && "border-emerald-500 text-emerald-600")}
                          title={revFile?.name || (isRtl ? "پیوست فایل" : "Attach file")}
                        >
                          <UploadCloud className="size-4" />
                        </Button>
                        <Button type="button" onClick={handleAddRevision} className="flex-1 h-9 rounded-lg text-xs font-bold gap-1">
                          <Plus className="size-3.5" />
                          <span>{isRtl ? "ثبت" : "Log"}</span>
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Revision & Transmittal Table */}
                  <div className="rounded-2xl border border-border/60 overflow-hidden">
                    <table className="w-full text-xs">
                      <thead className="bg-muted/40 text-muted-foreground border-b border-border/50">
                        <tr>
                          <th className="px-3 py-2 text-center font-bold">Rev</th>
                          <th className="px-3 py-2 text-center font-bold">Dir</th>
                          <th className="px-3 py-2 text-start font-bold">Transmittal</th>
                          <th className="px-3 py-2 text-center font-bold">Purpose</th>
                          <th className="px-3 py-2 text-start font-bold">{isRtl ? "ارسال" : "Sent"}</th>
                          <th className="px-3 py-2 text-start font-bold">{isRtl ? "دریافت" : "Received"}</th>
                          <th className="px-3 py-2 text-start font-bold">{isRtl ? "وضعیت" : "Code / Status"}</th>
                          <th className="px-2 py-2 w-16"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/40 bg-background">
                        {history.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="py-8 text-center text-xs text-muted-foreground">
                              {isRtl
                                ? "هنوز هیچ رویژن یا ترنسمیتالی برای این مدرک ثبت نشده است."
                                : "No revisions or transmittals recorded for this document yet."}
                            </td>
                          </tr>
                        ) : (
                          history.map((r) => {
                            const sm = REV_STATUS_META[r.status] || REV_STATUS_META.issued;
                            const isExplicit = !r.id.startsWith("dcc_link_");
                            return (
                              <tr key={r.id} className="hover:bg-muted/20">
                                <td className="px-3 py-2.5 text-center font-mono font-extrabold">{r.rev}</td>
                                <td className="px-3 py-2.5 text-center">
                                  <span
                                    className={cn(
                                      "inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold border",
                                      r.direction === "in"
                                        ? "bg-sky-500/10 text-sky-700 border-sky-500/30"
                                        : "bg-emerald-500/10 text-emerald-700 border-emerald-500/30"
                                    )}
                                  >
                                    {r.direction === "in" ? <ArrowDownLeft className="size-3" /> : <ArrowUpRight className="size-3" />}
                                    {r.direction.toUpperCase()}
                                  </span>
                                </td>
                                <td className="px-3 py-2.5 font-mono font-semibold text-primary" dir="ltr">
                                  {r.transmittalNo || "—"}
                                  {r.notes && (
                                    <span className="block font-sans text-[10.5px] font-normal text-muted-foreground mt-0.5">
                                      <bdi>{r.notes}</bdi>
                                    </span>
                                  )}
                                </td>
                                <td className="px-3 py-2.5 text-center font-mono text-[10px] font-bold">{r.purpose}</td>
                                <td className="px-3 py-2.5 font-mono text-[11px]" dir="ltr">{r.sentDate || "—"}</td>
                                <td className="px-3 py-2.5 font-mono text-[11px]" dir="ltr">{r.receivedDate || "—"}</td>
                                <td className="px-3 py-2.5">
                                  <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap", sm.cls)}>
                                    {isRtl ? sm.labelFa : sm.labelEn}
                                  </span>
                                </td>
                                <td className="px-2 py-2.5 flex items-center justify-end gap-1">
                                  {r.url && (
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      onClick={() => r.url && downloadAttachment({ name: r.fileName || r.rev, url: r.url })}
                                      className="size-7 rounded-lg text-primary"
                                    >
                                      <Download className="size-3.5" />
                                    </Button>
                                  )}
                                  {isExplicit && (
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      onClick={() => handleDeleteRevision(selectedDoc.id, r.id)}
                                      className="size-7 rounded-lg text-muted-foreground hover:text-destructive"
                                    >
                                      <Trash2 className="size-3.5" />
                                    </Button>
                                  )}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// 6. DCC DOCUMENTS TAB (کنترل مدارک و ترنسمیتال)
// ═══════════════════════════════════════════════════════════
export function ProjectDccTab({ project, isRtl, onProjectUpdated }: TabProps) {
  const docs = project.dccDocuments || [];
  const [transmittalNo, setTransmittalNo] = useState("");
  const [docRef, setDocRef] = useState("");
  const [title, setTitle] = useState("");
  const [rev, setRev] = useState("0");
  const [direction, setDirection] = useState<"in" | "out">("out");
  const [docType, setDocType] = useState("Transmittal");
  const [attachedFile, setAttachedFile] = useState<{ name: string; url: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handlePickFile = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    try {
      const item = await readAttachmentFile(files[0]);
      setAttachedFile({ name: item.name, url: item.url || "" });
      toast.success(item.name);
    } catch (err: any) {
      toast.error(err?.message || "Failed to read file");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handleAdd = async () => {
    if (!transmittalNo.trim() || !title.trim()) {
      toast.error(isRtl ? "شماره ترنسمیتال و عنوان مدرک الزامی است." : "Transmittal No. and Title are required.");
      return;
    }
    const next: ProjectDccDocument[] = [
      {
        id: `dcc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        transmittalNo: transmittalNo.trim(),
        docRef: docRef.trim() || undefined,
        title: title.trim(),
        rev: rev.trim() || "0",
        direction,
        docType,
        date: new Date().toISOString().slice(0, 10),
        status: direction === "in" ? "received" : "sent",
        fileName: attachedFile?.name,
        url: attachedFile?.url,
      },
      ...docs,
    ];
    const ok = await patchProject(
      project,
      { dccDocuments: next },
      onProjectUpdated,
      isRtl ? "مدرک در دفتر DCC ثبت شد." : "DCC record added."
    );
    if (ok) {
      setTransmittalNo("");
      setDocRef("");
      setTitle("");
      setRev("0");
      setAttachedFile(null);
    }
  };

  const handleDelete = async (id: string) => {
    await patchProject(
      project,
      { dccDocuments: docs.filter((d) => d.id !== id) },
      onProjectUpdated
    );
  };

  return (
    <div className="p-4 sm:p-5 rounded-2xl border border-border/60 bg-card space-y-4">
      <div>
        <h3 className="text-sm sm:text-base font-bold text-foreground flex items-center gap-2">
          <FolderOpen className="size-4.5 text-primary" />
          <span>{isRtl ? "کنترل مدارک پروژه (DCC & Transmittals)" : "DCC Documents & Transmittals"}</span>
        </h3>
        <p className="text-xs text-muted-foreground mt-0.5">
          {isRtl
            ? "ثبت تمام مدارک ورودی و خروجی، ترنسمیتال‌ها، ریویژن‌ها و پیوست فایل اصلی."
            : "Log incoming & outgoing transmittals, document references, revisions, and controlled files."}
        </p>
      </div>

      <div className="p-3.5 rounded-2xl bg-muted/25 border border-border/50 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
        <div className="sm:col-span-2 space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground block">Transmittal *</span>
          <Input
            dir="ltr"
            value={transmittalNo}
            onChange={(e) => setTransmittalNo(e.target.value)}
            placeholder="TR-001"
            className="h-10 rounded-xl bg-background font-mono text-xs"
          />
        </div>
        <div className="sm:col-span-2 space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground block">Doc Ref</span>
          <Input
            dir="ltr"
            value={docRef}
            onChange={(e) => setDocRef(e.target.value)}
            placeholder="DOC-001"
            className="h-10 rounded-xl bg-background font-mono text-xs"
          />
        </div>
        <div className="sm:col-span-3 space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground block">
            {isRtl ? "عنوان مدرک *" : "Title *"}
          </span>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={isRtl ? "توضیح یا موضوع..." : "Subject / Document title..."}
            className="h-10 rounded-xl bg-background text-xs"
          />
        </div>
        <div className="sm:col-span-1 space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground block">Rev</span>
          <Input
            dir="ltr"
            value={rev}
            onChange={(e) => setRev(e.target.value)}
            className="h-10 rounded-xl bg-background text-center font-mono text-xs"
          />
        </div>
        <div className="sm:col-span-2 space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground block">
            {isRtl ? "جهت" : "Direction"}
          </span>
          <Combobox
            options={[
              { value: "out", label: isRtl ? "خروجی (Sent)" : "Outgoing (OUT)" },
              { value: "in", label: isRtl ? "ورودی (Received)" : "Incoming (IN)" },
            ]}
            value={direction}
            onChange={(v) => setDirection((v as "in" | "out") || "out")}
            className="h-10 rounded-xl bg-background text-xs"
          />
        </div>
        <div className="sm:col-span-2 flex gap-1.5">
          <input ref={fileRef} type="file" className="hidden" onChange={(e) => handlePickFile(e.target.files)} />
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => fileRef.current?.click()}
            className={cn("h-10 w-10 rounded-xl shrink-0", attachedFile && "border-emerald-500 text-emerald-600")}
            title={attachedFile?.name || (isRtl ? "پیوست فایل" : "Attach file")}
          >
            <UploadCloud className="size-4" />
          </Button>
          <Button
            type="button"
            onClick={handleAdd}
            disabled={!transmittalNo.trim() || !title.trim()}
            className="flex-1 h-10 rounded-xl text-xs font-bold gap-1"
          >
            <Plus className="size-4" />
            <span>{isRtl ? "ثبت" : "Log"}</span>
          </Button>
        </div>
      </div>

      {docs.length === 0 ? (
        <div className="py-8 text-center text-xs text-muted-foreground border border-dashed rounded-2xl bg-muted/10">
          {isRtl ? "هنوز رکورد DCC ثبت نشده است." : "No DCC documents logged yet."}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border/60">
          <table className="w-full text-xs">
            <thead className="bg-muted/40 text-muted-foreground">
              <tr>
                <th className="px-3 py-2.5 text-start font-bold">Direction</th>
                <th className="px-3 py-2.5 text-start font-bold">Transmittal</th>
                <th className="px-3 py-2.5 text-start font-bold">Doc Ref</th>
                <th className="px-3 py-2.5 text-start font-bold">{isRtl ? "عنوان" : "Title"}</th>
                <th className="px-3 py-2.5 text-center font-bold">Rev</th>
                <th className="px-3 py-2.5 text-start font-bold">{isRtl ? "تاریخ" : "Date"}</th>
                <th className="px-3 py-2.5 w-20"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40 bg-background">
              {docs.map((d) => (
                <tr key={d.id} className="hover:bg-muted/20">
                  <td className="px-3 py-2">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border",
                        d.direction === "in"
                          ? "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/30"
                          : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                      )}
                    >
                      {d.direction === "in" ? (
                        <ArrowDownLeft className="size-3" />
                      ) : (
                        <ArrowUpRight className="size-3" />
                      )}
                      {d.direction === "in" ? "IN" : "OUT"}
                    </span>
                  </td>
                  <td className="px-3 py-2 font-mono font-bold text-primary" dir="ltr">{d.transmittalNo}</td>
                  <td className="px-3 py-2 font-mono text-muted-foreground" dir="ltr">{d.docRef || "—"}</td>
                  <td className="px-3 py-2 font-semibold">{d.title}</td>
                  <td className="px-3 py-2 text-center font-mono font-bold">{d.rev}</td>
                  <td className="px-3 py-2 font-mono text-muted-foreground">{d.date}</td>
                  <td className="px-2 py-2 flex items-center gap-1 justify-end">
                    {d.url && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => d.url && downloadAttachment({ name: d.fileName || d.title, url: d.url })}
                        className="size-7 rounded-lg text-primary"
                      >
                        <Download className="size-3.5" />
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(d.id)}
                      className="size-7 rounded-lg text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
