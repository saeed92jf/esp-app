"use client";

import React, { useState, useMemo } from "react";
import { useLocale } from "next-intl";
import {
  Network,
  Users,
  Search,
  UserCheck,
  ShieldCheck,
  Building2,
  ChevronDown,
  ChevronUp,
  Briefcase,
  Sparkles,
  UserPlus,
  RefreshCw,
  GitFork,
  LayoutGrid,
  ListFilter,
  CheckCircle2,
  Crown,
  Scale,
  FileSearch,
  Layers,
  ExternalLink,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAdmin } from "../hooks/useAdmin";
import { User } from "../types/admin.types";
import {
  ORGANIZATION_DEPARTMENTS,
  type OrganizationDepartmentDefinition,
  type OrganizationRoleDefinition,
  type OrgRoleLevel,
  getOrganizationDepartmentOptions,
  getOrganizationRoleOptions,
  resolveOrganizationDepartment,
  resolveOrganizationRole,
} from "@/config/organization";
import {
  BOARD_NODE,
  CEO_NODE,
  CORPORATE_DIVISIONS,
  ORG_CHART_METADATA,
  OrgCategoryColor,
  OrgDivision,
  OrgPositionNode,
  getTotalCorporatePositionsCount,
  matchUsersForKeywords,
} from "../data/corporate-org-chart";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Combobox } from "@/components/ui/combobox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { formatPersonName } from "@/lib/person-names";

const DIVISION_COLOR_STYLES: Record<
  OrgCategoryColor,
  {
    border: string;
    bg: string;
    badge: string;
    accent: string;
  }
> = {
  rose: {
    border: "border-rose-500/35",
    bg: "bg-rose-500/5",
    badge: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25",
    accent: "bg-rose-500",
  },
  slate: {
    border: "border-slate-500/35",
    bg: "bg-slate-500/5",
    badge: "bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/25",
    accent: "bg-slate-500",
  },
  amber: {
    border: "border-amber-500/35",
    bg: "bg-amber-500/5",
    badge: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25",
    accent: "bg-amber-500",
  },
  blue: {
    border: "border-blue-500/35",
    bg: "bg-blue-500/5",
    badge: "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/25",
    accent: "bg-blue-500",
  },
  emerald: {
    border: "border-emerald-500/35",
    bg: "bg-emerald-500/5",
    badge: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
    accent: "bg-emerald-500",
  },
  violet: {
    border: "border-violet-500/35",
    bg: "bg-violet-500/5",
    badge: "bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/25",
    accent: "bg-violet-500",
  },
  teal: {
    border: "border-teal-500/35",
    bg: "bg-teal-500/5",
    badge: "bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/25",
    accent: "bg-teal-500",
  },
  indigo: {
    border: "border-indigo-500/35",
    bg: "bg-indigo-500/5",
    badge: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/25",
    accent: "bg-indigo-500",
  },
  cyan: {
    border: "border-cyan-500/35",
    bg: "bg-cyan-500/5",
    badge: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/25",
    accent: "bg-cyan-500",
  },
};

function getRoleLevelBadge(level: OrgRoleLevel, isRtl: boolean) {
  switch (level) {
    case "executive":
      return {
        label: isRtl ? "مدیریت ارشد" : "Executive",
        color: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25",
      };
    case "management":
      return {
        label: isRtl ? "مدیر دپارتمان" : "Management",
        color: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/25",
      };
    case "supervisor":
      return {
        label: isRtl ? "سرپرست واحد" : "Supervisor",
        color: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
      };
    case "specialist":
      return {
        label: isRtl ? "کارشناس" : "Specialist",
        color: "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/25",
      };
    case "technician":
      return {
        label: isRtl ? "تکنسین" : "Technician",
        color: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25",
      };
    case "operator":
      return {
        label: isRtl ? "اپراتور" : "Operator",
        color: "bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/25",
      };
    default:
      return {
        label: isRtl ? "عمومی" : "General",
        color: "bg-muted text-muted-foreground border-border/40",
      };
  }
}

export function AdminOrgChart() {
  const locale = useLocale();
  const isRtl = locale === "fa";
  const { users, setUsers, fetchData } = useAdmin();

  // Filters & View State
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDivisionId, setSelectedDivisionId] = useState<string>("all");
  const [selectedLiveDeptId, setSelectedLiveDeptId] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"tree" | "live" | "departments" | "list">("tree");
  const [expandedDivisions, setExpandedDivisions] = useState<Record<string, boolean>>({
    "factory-manager": true,
    engineering: true,
    "admin-finance": true,
    procurement: true,
    hseq: true,
    "market-dev": true,
    "project-manager": true,
    audit: true,
    advisors: true,
  });

  // Corporate Position Assignment Modal State
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [assignUser, setAssignUser] = useState<User | null>(null);
  const [targetDept, setTargetDept] = useState<string>("مهندسی و طراحی");
  const [targetPosition, setTargetPosition] = useState<string>("کارشناس مهندسی مکانیک");
  const [customManagerName, setCustomManagerName] = useState<string>("");
  const [autoCascade, setAutoCascade] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const toggleDivision = (divId: string) => {
    setExpandedDivisions((prev) => ({
      ...prev,
      [divId]: prev[divId] === undefined ? false : !prev[divId],
    }));
  };

  const allExpanded = useMemo(
    () => CORPORATE_DIVISIONS.every((d) => expandedDivisions[d.id] ?? true),
    [expandedDivisions]
  );

  const toggleAllExpanded = () => {
    const nextState = !allExpanded;
    const next: Record<string, boolean> = {};
    CORPORATE_DIVISIONS.forEach((d) => {
      next[d.id] = nextState;
    });
    setExpandedDivisions(next);
  };

  // Match personnel strictly by corporate position/jobTitle (never system role)
  const boardMembers = useMemo(() => matchUsersForKeywords(users, BOARD_NODE.matchKeywords), [users]);
  const ceoMembers = useMemo(() => matchUsersForKeywords(users, CEO_NODE.matchKeywords), [users]);
  const totalPositions = useMemo(() => getTotalCorporatePositionsCount(), []);

  const supportDivisions = useMemo(
    () => CORPORATE_DIVISIONS.filter((d) => d.group === "support"),
    []
  );
  const vpDivisions = useMemo(
    () => CORPORATE_DIVISIONS.filter((d) => d.group === "vp"),
    []
  );

  // Filter divisions by searchQuery & selectedDivisionId
  const matchesDivisionFilter = (div: OrgDivision) => {
    if (selectedDivisionId !== "all" && div.id !== selectedDivisionId) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.trim().toLowerCase();

    if (
      div.titleFa.toLowerCase().includes(q) ||
      div.titleEn.toLowerCase().includes(q) ||
      div.code.toLowerCase().includes(q)
    ) {
      return true;
    }

    const headMatched = matchUsersForKeywords(users, div.headKeywords).some((u) =>
      `${u.fullNameFa || ""} ${u.name || ""} ${u.fullName || ""}`.toLowerCase().includes(q)
    );
    if (headMatched) return true;

    const allPositions = [
      ...div.directPositions,
      ...div.subUnits.flatMap((s) => s.positions),
    ];

    return allPositions.some((pos) => {
      if (pos.titleFa.toLowerCase().includes(q) || pos.titleEn.toLowerCase().includes(q)) {
        return true;
      }
      return matchUsersForKeywords(users, pos.matchKeywords).some((u) =>
        `${u.fullNameFa || ""} ${u.name || ""} ${u.fullName || ""}`.toLowerCase().includes(q)
      );
    });
  };

  const filteredSupportDivisions = useMemo(
    () => supportDivisions.filter(matchesDivisionFilter),
    [supportDivisions, selectedDivisionId, searchQuery, users]
  );

  const filteredVpDivisions = useMemo(
    () => vpDivisions.filter(matchesDivisionFilter),
    [vpDivisions, selectedDivisionId, searchQuery, users]
  );

  // Filtered Users for List View (purely corporate attributes, no system role)
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (selectedDivisionId !== "all") {
        const div = CORPORATE_DIVISIONS.find((d) => d.id === selectedDivisionId);
        if (div) {
          const allKw = [
            ...div.headKeywords,
            ...div.directPositions.flatMap((p) => p.matchKeywords),
            ...div.subUnits.flatMap((s) => s.positions.flatMap((p) => p.matchKeywords)),
          ];
          const matchedByTitle = matchUsersForKeywords([u], allKw).length > 0;
          const uDept = (u.department || "").toLowerCase();
          const matchedByDept =
            uDept.includes(div.departmentNameFa.toLowerCase()) ||
            div.departmentNameFa.toLowerCase().includes(uDept);
          if (!matchedByTitle && !matchedByDept) return false;
        }
      }

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = `${u.fullNameFa || ""} ${u.name || ""} ${u.fullName || ""} ${u.employeeId || ""} ${u.personnelCode || ""} ${u.jobTitle || ""} ${u.department || ""} ${u.manager || u.directManager || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [users, searchQuery, selectedDivisionId]);

  // Open Assign Position Modal
  const handleOpenAssignModal = (opts?: { user?: User; department?: string; position?: string }) => {
    const u = opts?.user || users[0] || null;
    setAssignUser(u);
    const dept = opts?.department || u?.department || "مهندسی و طراحی";
    setTargetDept(dept);
    const deptObj = resolveOrganizationDepartment(dept);
    const defaultPos = opts?.position || u?.jobTitle || deptObj.roles[0]?.titleFa || "کارشناس مهندسی مکانیک";
    setTargetPosition(defaultPos);
    setCustomManagerName(u?.manager || u?.directManager || "");
    setAutoCascade(true);
    setIsAssignModalOpen(true);
  };

  // Group / Department Intelligence
  const currentDeptObj = useMemo(
    () => resolveOrganizationDepartment(targetDept),
    [targetDept]
  );

  const currentDeptRoles = useMemo(
    () => currentDeptObj.roles,
    [currentDeptObj]
  );

  const currentDeptPersonnel = useMemo(
    () => users.filter((u) => resolveOrganizationDepartment(u.department).id === currentDeptObj.id),
    [users, currentDeptObj.id]
  );

  const currentDeptManagers = useMemo(() => {
    return currentDeptPersonnel.filter((u) => {
      const r = resolveOrganizationRole(u.jobTitle, currentDeptObj.nameFa);
      return (
        r.isManagerial ||
        r.level === "management" ||
        r.level === "executive" ||
        Boolean(u.jobTitle?.includes("مدیر")) ||
        Boolean(u.jobTitle?.includes("معاون"))
      );
    });
  }, [currentDeptPersonnel, currentDeptObj.nameFa]);

  const primaryDeptManager = currentDeptManagers[0] || null;

  const selectedRoleDef = useMemo(
    () => resolveOrganizationRole(targetPosition, currentDeptObj.nameFa),
    [targetPosition, currentDeptObj.nameFa]
  );

  const isTargetManagerial = useMemo(() => {
    return (
      selectedRoleDef.isManagerial ||
      selectedRoleDef.level === "management" ||
      selectedRoleDef.level === "supervisor" ||
      selectedRoleDef.level === "executive" ||
      targetPosition.includes("مدیر") ||
      targetPosition.includes("سرپرست") ||
      targetPosition.includes("معاون") ||
      targetPosition.includes("مسئول")
    );
  }, [selectedRoleDef, targetPosition]);

  const affectedSubordinates = useMemo(() => {
    if (!assignUser || !isTargetManagerial) return [];
    const deptNorm = currentDeptObj.nameFa.trim().toLowerCase();
    return users.filter(
      (u) =>
        u.id !== assignUser.id &&
        (u.department?.trim().toLowerCase() === deptNorm ||
          u.department?.trim().includes(currentDeptObj.nameFa.trim()) ||
          currentDeptObj.nameFa.trim().includes(u.department?.trim() || "---"))
    );
  }, [assignUser, isTargetManagerial, currentDeptObj.nameFa, users]);

  const suggestedManager = useMemo(() => {
    if (isTargetManagerial) {
      return "مدیر عامل";
    }
    if (primaryDeptManager && primaryDeptManager.id !== assignUser?.id) {
      return formatPersonName(primaryDeptManager.fullNameFa || primaryDeptManager.name, locale);
    }
    return "مدیر دپارتمان";
  }, [isTargetManagerial, primaryDeptManager, assignUser, locale]);

  const handleSelectDepartment = (deptNameOrCode: string) => {
    setTargetDept(deptNameOrCode);
    const deptObj = resolveOrganizationDepartment(deptNameOrCode);
    if (deptObj.roles.length > 0) {
      setTargetPosition(deptObj.roles[0].titleFa);
    }
    setCustomManagerName("");
  };

  const handleSelectRoleInRoster = (role: OrganizationRoleDefinition) => {
    setTargetPosition(role.titleFa);
    setCustomManagerName("");
  };

  const handleSelectOccupant = (u: User, roleTitle: string) => {
    setAssignUser(u);
    setTargetPosition(roleTitle);
    setCustomManagerName(u.manager || u.directManager || "");
  };

  const handleConfirmAssignment = async () => {
    if (!assignUser) {
      toast.warning(isRtl ? "لطفاً پرسنل مورد نظر را انتخاب کنید." : "Please select a person.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/org-chart/assign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: assignUser.id,
          department: currentDeptObj.nameFa,
          jobTitle: targetPosition,
          manager: customManagerName.trim() || suggestedManager,
          directManager: customManagerName.trim() || suggestedManager,
          autoCascadeSubordinates: autoCascade,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || (isRtl ? "خطا در انتصاب جایگاه سازمانی" : "Failed to assign position"));
      }

      const resData = await res.json();
      const updatedUserMap = new Map<string, User>();
      (resData.updatedUsers || []).forEach((u: User) => {
        updatedUserMap.set(u.id, u);
      });

      setUsers((prevUsers) =>
        prevUsers.map((u) => (updatedUserMap.has(u.id) ? { ...u, ...updatedUserMap.get(u.id)! } : u))
      );

      const assignedDisplayName = formatPersonName(assignUser.fullNameFa || assignUser.name, locale);
      toast.success(
        resData.message ||
          (isRtl
            ? `جایگاه «${targetPosition}» با موفقیت برای «${assignedDisplayName}» ثبت شد.`
            : `Position "${targetPosition}" assigned to "${assignedDisplayName}".`)
      );

      if (fetchData) {
        fetchData().catch(() => {});
      }

      const updatedUser = updatedUserMap.get(assignUser.id);
      if (updatedUser) {
        setAssignUser(updatedUser);
      }
    } catch (err: any) {
      toast.error(err?.message || (isRtl ? "خطا در ثبت جایگاه" : "Assignment failed"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col gap-5 pb-12 animate-in fade-in duration-150">
      {/* 1. Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 rounded-3xl bg-slate-100/90 dark:bg-slate-800/40 border border-border/40 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="size-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20 shadow-inner">
            <Network className="size-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-bold text-foreground">
                {isRtl ? "چارت سازمانی شرکت یورواسلات پارس" : "ESP Organizational Hierarchy"}
              </h1>
              <Badge variant="outline" className="text-[10px] font-mono bg-primary/10 text-primary border-primary/20">
                {ORG_CHART_METADATA.documentCode} • Rev {ORG_CHART_METADATA.revision}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-2 flex-wrap">
              <span>
                {isRtl
                  ? "ساختار رسمی هیئت مدیره، مدیرعامل، معاونت‌ها، دپارتمان‌ها و واحدهای عملیاتی (مستقل از دسترسی سیستمی)"
                  : "Official corporate structure: Board of Directors, CEO, VPs, Departments & Units (independent of system roles)"}
              </span>
              <a
                href={ORG_CHART_METADATA.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-primary hover:underline font-medium"
              >
                <span>euroslotpars.com</span>
                <ExternalLink className="size-3" />
              </a>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1 p-0.5 bg-background border border-border/50 rounded-xl shadow-2xs">
            <Button
              type="button"
              size="xs"
              variant={viewMode === "tree" ? "default" : "ghost"}
              onClick={() => setViewMode("tree")}
              className="h-8 px-2.5 rounded-lg text-xs font-semibold gap-1.5 cursor-pointer"
            >
              <GitFork className="size-3.5" />
              <span>{isRtl ? "نمودار چارت" : "Org Chart"}</span>
            </Button>
            <Button
              type="button"
              size="xs"
              variant={viewMode === "live" ? "default" : "ghost"}
              onClick={() => setViewMode("live")}
              className="h-8 px-2.5 rounded-lg text-xs font-semibold gap-1.5 cursor-pointer"
            >
              <Network className="size-3.5" />
              <span>{isRtl ? "گراف دپارتمان‌ها (سورس واقعی)" : "Live Dept Graph"}</span>
            </Button>
            <Button
              type="button"
              size="xs"
              variant={viewMode === "departments" ? "default" : "ghost"}
              onClick={() => setViewMode("departments")}
              className="h-8 px-2.5 rounded-lg text-xs font-semibold gap-1.5 cursor-pointer"
            >
              <LayoutGrid className="size-3.5" />
              <span>{isRtl ? "معاونت‌ها و دپارتمان‌ها" : "Divisions"}</span>
            </Button>
            <Button
              type="button"
              size="xs"
              variant={viewMode === "list" ? "default" : "ghost"}
              onClick={() => setViewMode("list")}
              className="h-8 px-2.5 rounded-lg text-xs font-semibold gap-1.5 cursor-pointer"
            >
              <ListFilter className="size-3.5" />
              <span>{isRtl ? "لیست پرسنل" : "Personnel"}</span>
            </Button>
          </div>

          <Button
            type="button"
            size="sm"
            onClick={() => handleOpenAssignModal()}
            className="h-9 px-4 rounded-xl text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5 shadow-sm cursor-pointer"
          >
            <UserPlus className="size-3.5" />
            <span>{isRtl ? "انتصاب جایگاه سازمانی" : "Assign Position"}</span>
          </Button>
        </div>
      </div>

      {/* 2. Corporate Structure KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-2xl bg-slate-100/80 dark:bg-slate-800/30 border border-border/40 flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="text-[11px] text-muted-foreground block">
              {isRtl ? "هیئت مدیره و مدیرعامل" : "Board & CEO"}
            </span>
            <span className="text-lg font-bold text-rose-600 dark:text-rose-400 font-mono fa-num">
              {boardMembers.length + ceoMembers.length}
            </span>
          </div>
          <div className="size-8 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center">
            <Crown className="size-4" />
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-100/80 dark:bg-slate-800/30 border border-border/40 flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="text-[11px] text-muted-foreground block">
              {isRtl ? "معاونت‌ها و ستاد عالی" : "VPs & Executive Support"}
            </span>
            <span className="text-lg font-bold text-indigo-600 dark:text-indigo-400 font-mono fa-num">
              {CORPORATE_DIVISIONS.length}
            </span>
          </div>
          <div className="size-8 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Building2 className="size-4" />
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-100/80 dark:bg-slate-800/30 border border-border/40 flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="text-[11px] text-muted-foreground block">
              {isRtl ? "جایگاه‌های چارت رسمی" : "Official Positions"}
            </span>
            <span className="text-lg font-bold text-sky-600 dark:text-sky-400 font-mono fa-num">
              {totalPositions}
            </span>
          </div>
          <div className="size-8 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center">
            <Layers className="size-4" />
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-100/80 dark:bg-slate-800/30 border border-border/40 flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="text-[11px] text-muted-foreground block">
              {isRtl ? "کل پرسنل سازمان" : "Total Personnel"}
            </span>
            <span className="text-lg font-bold text-foreground font-mono fa-num">{users.length}</span>
          </div>
          <div className="size-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <Users className="size-4" />
          </div>
        </div>
      </div>

      {/* 3. Search & Division Filter Bar */}
      <div className="p-3.5 rounded-2xl bg-slate-100/90 dark:bg-slate-800/40 border border-border/40 flex flex-col md:flex-row items-center gap-3">
        <div className="relative w-full md:flex-1">
          <Search className="size-4 absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground/60 pointer-events-none" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isRtl
                ? "جستجو در جایگاه‌های چارت، واحدها یا نام پرسنل..."
                : "Search positions, units, divisions or personnel..."
            }
            className="ps-9 h-9 bg-background border-border/60 rounded-xl text-xs"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto flex-wrap">
          <Combobox
            options={[
              { value: "all", label: isRtl ? "همه معاونت‌ها و واحدها" : "All Divisions & Support" },
              ...CORPORATE_DIVISIONS.map((d) => ({
                value: d.id,
                label: isRtl ? d.titleFa : d.titleEn,
                hint: d.code,
              })),
            ]}
            value={selectedDivisionId}
            onChange={(val) => setSelectedDivisionId(val)}
            allowClear={false}
            size="sm"
            triggerClassName="w-full md:w-64 justify-between h-9 rounded-xl bg-background border-border/60 text-xs"
          />

          {viewMode === "tree" && (
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={toggleAllExpanded}
              className="h-9 px-3 rounded-xl text-[11px] font-semibold gap-1.5 cursor-pointer"
            >
              {allExpanded ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
              <span>
                {allExpanded
                  ? isRtl ? "بستن همه" : "Collapse All"
                  : isRtl ? "باز کردن همه" : "Expand All"}
              </span>
            </Button>
          )}
        </div>
      </div>

      {/* 4. Corporate Hierarchy Tree View */}
      {viewMode === "tree" && (
        <div className="flex flex-col items-center gap-0">
          {/* Tier 1: Board of Directors */}
          <CorporateTopNode
            node={BOARD_NODE}
            members={boardMembers}
            isRtl={isRtl}
            locale={locale}
            icon={Crown}
            accentClass="border-rose-500/50 bg-rose-500/5"
            badgeClass="bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30"
            tierLabel={isRtl ? "رکن عالی شرکت" : "BOARD OF DIRECTORS"}
            onAssign={() =>
              handleOpenAssignModal({
                department: "مدیریت ارشد و هیئت مدیره",
                position: "عضو هیئت مدیره",
              })
            }
          />

          <div className="w-0.5 h-6 bg-border" />

          {/* Tier 2: Chief Executive Officer */}
          <CorporateTopNode
            node={CEO_NODE}
            members={ceoMembers}
            isRtl={isRtl}
            locale={locale}
            icon={ShieldCheck}
            accentClass="border-slate-500/50 bg-slate-500/5"
            badgeClass="bg-slate-500/15 text-slate-700 dark:text-slate-200 border-slate-500/30"
            tierLabel={isRtl ? "مدیریت ارشد اجرایی" : "EXECUTIVE MANAGEMENT"}
            onAssign={() =>
              handleOpenAssignModal({
                department: "مدیریت ارشد و هیئت مدیره",
                position: "مدیر عامل",
              })
            }
          />

          <div className="w-0.5 h-6 bg-border" />

          {/* Tier 3: Executive Support (Audit Institute | Vice Presidents Hub | Advisors) */}
          <div className="w-full">
            <div className="hidden lg:block w-2/3 h-0.5 bg-border mx-auto" />
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch pt-0 lg:pt-4">
              {/* Audit Institute */}
              <div className="order-2 lg:order-1">
                {filteredSupportDivisions
                  .filter((d) => d.id === "audit")
                  .map((div) => (
                    <DivisionTreeCard
                      key={div.id}
                      division={div}
                      users={users}
                      isRtl={isRtl}
                      locale={locale}
                      isExpanded={expandedDivisions[div.id] ?? true}
                      onToggle={() => toggleDivision(div.id)}
                      onAssignPosition={(pos) =>
                        handleOpenAssignModal({
                          department: div.departmentNameFa,
                          position: pos.titleFa,
                        })
                      }
                      icon={FileSearch}
                    />
                  ))}
              </div>

              {/* Vice Presidents Hub */}
              <div className="order-1 lg:order-2 flex flex-col items-center">
                <div className="w-full p-4 rounded-2xl border-2 border-primary/40 bg-primary/5 text-center shadow-xs">
                  <Badge variant="outline" className="text-[10px] mb-1.5 bg-primary/10 text-primary border-primary/25">
                    {isRtl ? "بدنه اجرایی" : "EXECUTIVE SUPPORT"}
                  </Badge>
                  <h3 className="text-sm font-bold text-foreground">
                    {isRtl ? "معاونین و مدیریت کارخانه" : "Vice Presidents"}
                  </h3>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    {isRtl ? "۷ معاونت و مدیریت کلیدی تحت نظر مدیرعامل" : "7 Core Divisions Reporting to CEO"}
                  </p>
                </div>
                <div className="w-0.5 h-6 bg-border hidden lg:block" />
              </div>

              {/* Advisors */}
              <div className="order-3">
                {filteredSupportDivisions
                  .filter((d) => d.id === "advisors")
                  .map((div) => (
                    <DivisionTreeCard
                      key={div.id}
                      division={div}
                      users={users}
                      isRtl={isRtl}
                      locale={locale}
                      isExpanded={expandedDivisions[div.id] ?? true}
                      onToggle={() => toggleDivision(div.id)}
                      onAssignPosition={(pos) =>
                        handleOpenAssignModal({
                          department: div.departmentNameFa,
                          position: pos.titleFa,
                        })
                      }
                      icon={Scale}
                    />
                  ))}
              </div>
            </div>
          </div>

          {/* Tier 4: 7 Vice Presidents & Their Departments / Sub-units */}
          {filteredVpDivisions.length > 0 && (
            <div className="w-full mt-4 lg:mt-0">
              <div className="hidden lg:block w-[88%] h-0.5 bg-border mx-auto mb-5" />
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
                {filteredVpDivisions.map((div) => (
                  <DivisionTreeCard
                    key={div.id}
                    division={div}
                    users={users}
                    isRtl={isRtl}
                    locale={locale}
                    isExpanded={expandedDivisions[div.id] ?? true}
                    onToggle={() => toggleDivision(div.id)}
                    onAssignPosition={(pos) =>
                      handleOpenAssignModal({
                        department: div.departmentNameFa,
                        position: pos.titleFa,
                      })
                    }
                    icon={Briefcase}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4b. Live Source Department Navigation & Graphical Hierarchy */}
      {viewMode === "live" && (
        <div className="flex flex-col gap-5 animate-in fade-in duration-150">
          {/* Source Banner + Department Navigation Bar */}
          <div className="p-4 rounded-2xl bg-slate-100/90 dark:bg-slate-800/40 border border-border/50 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-[10px] font-mono bg-primary/10 text-primary border-primary/25">
                  SOURCE: @/config/organization.ts
                </Badge>
                <span className="text-xs font-bold text-foreground">
                  {isRtl
                    ? "نویگیشن دپارتمان‌های واقعی و سورس نقش‌های سازمانی"
                    : "Live Department Navigation & Official Role Source"}
                </span>
              </div>
              <span className="text-[11px] text-muted-foreground font-mono fa-num">
                {ORGANIZATION_DEPARTMENTS.length} {isRtl ? "دپارتمان رسمی" : "Official Departments"} • {users.length} {isRtl ? "پرسنل فعال" : "Personnel"}
              </span>
            </div>

            {/* Department Navigation Pills */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <Button
                type="button"
                size="xs"
                variant={selectedLiveDeptId === "all" ? "default" : "outline"}
                onClick={() => setSelectedLiveDeptId("all")}
                className="h-7 px-2.5 rounded-xl text-[11px] font-semibold cursor-pointer gap-1.5"
              >
                <span>{isRtl ? "همه دپارتمان‌ها" : "All Departments"}</span>
                <Badge variant="secondary" className="text-[9px] h-4 px-1 font-mono fa-num">
                  {users.length}
                </Badge>
              </Button>
              {ORGANIZATION_DEPARTMENTS.map((dept) => {
                const count = users.filter((u) => {
                  const resolved = resolveOrganizationDepartment(u.department);
                  return resolved.id === dept.id;
                }).length;
                const isActive = selectedLiveDeptId === dept.id;
                return (
                  <Button
                    key={dept.id}
                    type="button"
                    size="xs"
                    variant={isActive ? "default" : "outline"}
                    onClick={() => setSelectedLiveDeptId(dept.id)}
                    className={cn(
                      "h-7 px-2.5 rounded-xl text-[11px] font-semibold cursor-pointer gap-1.5",
                      !isActive && "bg-background/80 hover:bg-muted"
                    )}
                  >
                    <span className="font-mono text-[10px] opacity-75">{dept.code}</span>
                    <span>{isRtl ? dept.nameFa : dept.nameEn}</span>
                    <Badge variant="secondary" className="text-[9px] h-4 px-1 font-mono fa-num">
                      {count}
                    </Badge>
                  </Button>
                );
              })}
            </div>
          </div>

          {/* Root Executive Connector */}
          <div className="flex flex-col items-center">
            <CorporateTopNode
              node={CEO_NODE}
              members={ceoMembers}
              isRtl={isRtl}
              locale={locale}
              icon={ShieldCheck}
              accentClass="border-primary/40 bg-primary/5"
              badgeClass="bg-primary/10 text-primary border-primary/25"
              tierLabel={isRtl ? "راس هرم دپارتمان‌ها" : "ORGANIZATION ROOT"}
              onAssign={() =>
                handleOpenAssignModal({
                  department: "مدیریت ارشد و هیئت مدیره",
                  position: "مدیر عامل",
                })
              }
            />
            <div className="w-0.5 h-6 bg-border" />
          </div>

          {/* Graphical Department Trees */}
          <div
            className={cn(
              "grid gap-4 items-stretch",
              selectedLiveDeptId === "all" ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1 max-w-3xl mx-auto w-full"
            )}
          >
            {ORGANIZATION_DEPARTMENTS.filter((dept) => {
              if (selectedLiveDeptId !== "all" && dept.id !== selectedLiveDeptId) return false;
              if (!searchQuery.trim()) return true;
              const q = searchQuery.trim().toLowerCase();
              const deptMatch =
                dept.nameFa.toLowerCase().includes(q) ||
                dept.nameEn.toLowerCase().includes(q) ||
                dept.code.toLowerCase().includes(q);
              const roleMatch = dept.roles.some(
                (r) => r.titleFa.toLowerCase().includes(q) || r.titleEn.toLowerCase().includes(q)
              );
              const userMatch = users.some(
                (u) =>
                  resolveOrganizationDepartment(u.department).id === dept.id &&
                  `${u.fullNameFa || ""} ${u.name || ""} ${u.jobTitle || ""}`.toLowerCase().includes(q)
              );
              return deptMatch || roleMatch || userMatch;
            }).map((dept) => (
              <LiveDepartmentGraphCard
                key={dept.id}
                dept={dept}
                users={users}
                isRtl={isRtl}
                locale={locale}
                onAssign={(posTitle, targetUser) =>
                  handleOpenAssignModal({
                    user: targetUser,
                    department: dept.nameFa,
                    position: posTitle,
                  })
                }
              />
            ))}
          </div>
        </div>
      )}

      {/* 5. Divisions & Departments Matrix View */}
      {viewMode === "departments" && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[...filteredSupportDivisions, ...filteredVpDivisions].map((div) => (
            <DivisionTreeCard
              key={div.id}
              division={div}
              users={users}
              isRtl={isRtl}
              locale={locale}
              isExpanded={true}
              onToggle={() => {}}
              alwaysExpanded
              onAssignPosition={(pos) =>
                handleOpenAssignModal({
                  department: div.departmentNameFa,
                  position: pos.titleFa,
                })
              }
              icon={div.id === "audit" ? FileSearch : div.id === "advisors" ? Scale : Building2}
            />
          ))}
        </div>
      )}

      {/* 6. Personnel List View (Strictly corporate jobTitle & department, no system role) */}
      {viewMode === "list" && (
        <div className="p-4 rounded-3xl bg-slate-100/90 dark:bg-slate-800/40 border border-border/40 shadow-xs overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead>
              <tr className="border-b border-border/40 text-muted-foreground font-semibold">
                <th className="py-2.5 px-3 text-start">{isRtl ? "نام پرسنل" : "Personnel Name"}</th>
                <th className="py-2.5 px-3 text-start">{isRtl ? "دپارتمان سازمانی" : "Department"}</th>
                <th className="py-2.5 px-3 text-start">{isRtl ? "جایگاه / سمت سازمانی" : "Corporate Position"}</th>
                <th className="py-2.5 px-3 text-start">{isRtl ? "مدیر مستقیم" : "Direct Manager"}</th>
                <th className="py-2.5 px-3 text-end">{isRtl ? "عملیات" : "Action"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/30">
              {filteredUsers.slice(0, 60).map((u) => {
                const displayName = formatPersonName(u.fullNameFa || u.name, locale);
                return (
                  <tr key={u.id} className="hover:bg-muted/40 transition-colors">
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar className="size-7 rounded-xl border border-border/60 shrink-0">
                          <AvatarImage src={u.avatar} />
                          <AvatarFallback className="text-[10px] font-bold bg-primary/10 text-primary">
                            {displayName.slice(0, 2)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <span className="font-bold text-foreground block">{displayName}</span>
                          <span className="text-[10px] text-muted-foreground font-mono fa-num">
                            {u.employeeId || u.personnelCode || "---"}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-muted-foreground font-medium">
                      {u.department || (isRtl ? "ثبت نشده" : "Unassigned")}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-foreground">
                      {u.jobTitle || u.jobPosition || (isRtl ? "ثبت نشده" : "Unassigned")}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <UserCheck className="size-3.5 text-primary" />
                        <span className="font-semibold text-foreground">
                          {u.manager || u.directManager || (isRtl ? "مدیر عامل" : "CEO")}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-end">
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => handleOpenAssignModal({ user: u })}
                        className="rounded-lg text-[11px] gap-1 cursor-pointer"
                      >
                        <Sparkles className="size-3 text-amber-500" />
                        <span>{isRtl ? "تغییر جایگاه" : "Reassign"}</span>
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filteredUsers.length > 60 && (
            <p className="text-[11px] text-muted-foreground text-center pt-3 border-t border-border/30">
              {isRtl
                ? `نمایش ۶۰ مورد از ${filteredUsers.length} نفر پرسنل منطبق با فیلترها`
                : `Showing 60 of ${filteredUsers.length} matching personnel`}
            </p>
          )}
        </div>
      )}

      {/* 7. Assign Corporate Position Modal */}
      <Dialog open={isAssignModalOpen} onOpenChange={(open) => !open && setIsAssignModalOpen(false)}>
        <DialogContent className="w-[calc(100vw-2rem)] sm:w-full max-w-4xl max-h-[calc(100vh-2.5rem)] p-0 rounded-3xl border border-border/60 bg-background shadow-2xl flex flex-col overflow-hidden">
          <DialogHeader className="px-6 py-4.5 border-b border-border/40 bg-muted/20 shrink-0 pe-12">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
                <Network className="size-5" />
              </div>
              <div>
                <DialogTitle className="text-base font-bold text-foreground">
                  {isRtl ? "انتصاب هوشمند و مدیریت ساختار سازمانی" : "Corporate Position & Team Assignment"}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  {isRtl
                    ? "مشاهده نقش‌های هر گروه، مدیر دپارتمان و تعریف تک‌تک پرسنل برای هر جایگاه"
                    : "Inspect group roles, identify department manager, and assign staff one by one"}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="p-6 space-y-4 flex-1 min-h-0 overflow-y-auto">
            {/* 1. Group / Department Switcher */}
            <div className="space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <Building2 className="size-3.5 text-primary" />
                  <span>{isRtl ? "انتخاب گروه / دپارتمان سازمانی:" : "Select Corporate Group / Department:"}</span>
                </Label>
                <span className="text-[10px] text-muted-foreground font-mono">
                  {ORGANIZATION_DEPARTMENTS.length} {isRtl ? "دپارتمان رسمی" : "Departments"}
                </span>
              </div>

              {/* Department Dropdown Combobox */}
              <Combobox
                options={getOrganizationDepartmentOptions(isRtl)}
                value={currentDeptObj.nameFa}
                onChange={(val) => handleSelectDepartment(val)}
                allowClear={false}
                size="sm"
                triggerClassName="w-full justify-between h-9.5 rounded-xl bg-background border-border/60 text-xs font-semibold"
              />

              {/* Quick Department Switcher Chips */}
              <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                {ORGANIZATION_DEPARTMENTS.slice(0, 8).map((dept) => {
                  const isDeptActive = currentDeptObj.id === dept.id;
                  return (
                    <Button
                      key={dept.id}
                      type="button"
                      size="xs"
                      variant={isDeptActive ? "default" : "outline"}
                      onClick={() => handleSelectDepartment(dept.nameFa)}
                      className={cn(
                        "h-6.5 px-2.5 rounded-lg text-[10px] font-semibold cursor-pointer gap-1 transition-all",
                        !isDeptActive && "bg-background/80 hover:bg-muted text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <span className="font-mono text-[9px] opacity-75">{dept.code}</span>
                      <span>{isRtl ? dept.nameFa : dept.nameEn}</span>
                    </Button>
                  );
                })}
              </div>
            </div>

            {/* 2. Group Intelligence Summary Banner */}
            <div className="p-3.5 rounded-2xl bg-muted/25 border border-border/60 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center font-mono font-bold text-xs shrink-0">
                  {currentDeptObj.code}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-xs sm:text-sm font-bold text-foreground">
                      {isRtl ? currentDeptObj.nameFa : currentDeptObj.nameEn}
                    </h4>
                    <Badge variant="outline" className={cn("text-[10px] font-mono fa-num", currentDeptObj.badgeClass)}>
                      {currentDeptPersonnel.length} {isRtl ? "نفر پرسنل شاغل" : "active personnel"}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-0.5 font-mono">
                    {currentDeptRoles.length} {isRtl ? "سمت شغلی رسمی" : "official roles"} • ID: {currentDeptObj.id}
                  </p>
                </div>
              </div>

              {/* Department Manager Spotlight */}
              <div className="flex items-center gap-2 p-2 rounded-xl bg-background border border-border/40 shrink-0">
                {primaryDeptManager ? (
                  <div className="flex items-center gap-2">
                    <Avatar className="size-7 rounded-lg shrink-0">
                      <AvatarImage src={primaryDeptManager.avatar} />
                      <AvatarFallback className="text-[9px] font-bold bg-indigo-500/10 text-indigo-600">
                        {mName(primaryDeptManager).slice(0, 2)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[9px] font-bold text-indigo-600 dark:text-indigo-400">
                          {isRtl ? "مدیر دپارتمان:" : "Manager:"}
                        </span>
                        <span className="text-[11px] font-bold text-foreground truncate max-w-[130px]">
                          {formatPersonName(mName(primaryDeptManager), locale)}
                        </span>
                      </div>
                      <span className="text-[10px] text-muted-foreground block truncate max-w-[140px]">
                        {primaryDeptManager.jobTitle}
                      </span>
                    </div>
                    <Button
                      type="button"
                      size="xs"
                      variant="ghost"
                      onClick={() => {
                        const mgrRole = currentDeptRoles.find((r) => r.isManagerial || r.level === "management");
                        if (mgrRole) setTargetPosition(mgrRole.titleFa);
                      }}
                      className="h-6.5 px-2 text-[10px] text-primary hover:bg-primary/10 rounded-lg cursor-pointer ms-1"
                    >
                      {isRtl ? "تغییر" : "Change"}
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                      {isRtl ? "مدیر دپارتمان مشخص نشده" : "No manager assigned"}
                    </span>
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      onClick={() => {
                        const mgrRole = currentDeptRoles.find((r) => r.isManagerial || r.level === "management");
                        if (mgrRole) setTargetPosition(mgrRole.titleFa);
                      }}
                      className="h-6.5 px-2 text-[10px] border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 rounded-lg cursor-pointer"
                    >
                      {isRtl ? "انتصاب مدیر" : "Assign Manager"}
                    </Button>
                  </div>
                )}
              </div>
            </div>

            {/* 3. Main Grid: Left Roster of Roles + Right Assignment Cockpit */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* Left Column: Group Roles Roster */}
              <div className="lg:col-span-7 flex flex-col gap-2.5">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-1.5">
                    <Briefcase className="size-3.5 text-primary" />
                    <span className="text-xs font-bold text-foreground">
                      {isRtl ? "نقش‌های سازمانی این گروه" : "Group Official Roles"}
                    </span>
                    <Badge variant="secondary" className="text-[10px] font-mono h-4.5 px-1.5">
                      {currentDeptRoles.length}
                    </Badge>
                  </div>
                  <span className="text-[10px] text-muted-foreground">
                    {isRtl ? "برای انتصاب، روی نقش کلیک کنید" : "Click role to assign"}
                  </span>
                </div>

                <div className="space-y-2 max-h-[360px] overflow-y-auto pe-1">
                  {currentDeptRoles.map((role) => {
                    const isSelected = targetPosition === role.titleFa;
                    const roleBadge = getRoleLevelBadge(role.level, isRtl);
                    const assigned = currentDeptPersonnel.filter(
                      (u) => resolveOrganizationRole(u.jobTitle, currentDeptObj.nameFa).id === role.id
                    );

                    return (
                      <div
                        key={role.id}
                        onClick={() => handleSelectRoleInRoster(role)}
                        className={cn(
                          "p-3 rounded-2xl border transition-all cursor-pointer flex flex-col gap-2",
                          isSelected
                            ? "border-primary bg-primary/5 ring-2 ring-primary/25 shadow-xs"
                            : "border-border/50 bg-background hover:bg-muted/30 hover:border-border/80"
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            {role.isManagerial && (
                              <Crown className="size-3.5 text-amber-500 shrink-0" />
                            )}
                            <span className="text-xs font-bold text-foreground truncate">
                              {isRtl ? role.titleFa : role.titleEn}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <Badge variant="outline" className={cn("text-[9px] h-5 px-1.5 font-medium", roleBadge.color)}>
                              {roleBadge.label}
                            </Badge>
                            <Badge variant="secondary" className="text-[9px] h-5 px-1.5 font-mono fa-num">
                              {assigned.length}
                            </Badge>
                          </div>
                        </div>

                        {/* Assigned Staff Chips */}
                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/30">
                          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                            {assigned.length > 0 ? (
                              assigned.map((u) => (
                                <div
                                  key={u.id}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleSelectOccupant(u, role.titleFa);
                                  }}
                                  className={cn(
                                    "inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg border text-[10px] transition-colors cursor-pointer",
                                    assignUser?.id === u.id
                                      ? "bg-primary text-primary-foreground border-primary font-bold shadow-2xs"
                                      : "bg-muted/60 hover:bg-muted border-border/40 text-foreground"
                                  )}
                                  title={isRtl ? "انتخاب این شخص برای ویرایش" : "Select this occupant"}
                                >
                                  <Avatar className="size-3.5 rounded-full">
                                    <AvatarImage src={u.avatar} />
                                    <AvatarFallback className="text-[7px]">
                                      {mName(u).slice(0, 1)}
                                    </AvatarFallback>
                                  </Avatar>
                                  <span className="truncate max-w-[110px]">{formatPersonName(mName(u), locale)}</span>
                                </div>
                              ))
                            ) : (
                              <span className="text-[10px] text-muted-foreground/60 italic">
                                {isRtl ? "خالی (بدون پرسنل)" : "Vacant"}
                              </span>
                            )}
                          </div>

                          <Button
                            type="button"
                            size="xs"
                            variant={isSelected ? "default" : "outline"}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectRoleInRoster(role);
                            }}
                            className={cn(
                              "h-6 px-2 text-[10px] font-semibold rounded-lg shrink-0 cursor-pointer",
                              isSelected && "bg-primary text-primary-foreground"
                            )}
                          >
                            {isSelected ? (
                              <>
                                <CheckCircle2 className="size-3 me-1" />
                                <span>{isRtl ? "جایگاه فعال" : "Active"}</span>
                              </>
                            ) : (
                              <>
                                <UserPlus className="size-3 me-1" />
                                <span>{isRtl ? "انتصاب نیرو" : "Assign"}</span>
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: Active Role Assignment Form */}
              <div className="lg:col-span-5 flex flex-col gap-3.5 p-4 rounded-2xl border border-primary/25 bg-primary/5 shadow-xs">
                <div className="flex items-center justify-between pb-2 border-b border-primary/20">
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold text-primary block uppercase tracking-wider">
                      {isRtl ? "جایگاه هدف جهت انتصاب:" : "Target Role:"}
                    </span>
                    <h3 className="text-xs sm:text-sm font-extrabold text-foreground truncate mt-0.5">
                      {targetPosition}
                    </h3>
                  </div>
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-[10px] font-semibold shrink-0",
                      getRoleLevelBadge(selectedRoleDef.level, isRtl).color
                    )}
                  >
                    {getRoleLevelBadge(selectedRoleDef.level, isRtl).label}
                  </Badge>
                </div>

                {/* Select Person */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-foreground flex items-center justify-between">
                    <span>{isRtl ? "انتخاب پرسنل مورد نظر:" : "Select Employee:"}</span>
                    {assignUser && (
                      <span className="text-[10px] text-muted-foreground font-mono">
                        ID: {assignUser.employeeId || assignUser.personnelCode || "ESP"}
                      </span>
                    )}
                  </Label>
                  <Combobox
                    options={users.map((u) => ({
                      value: u.id,
                      label: `${formatPersonName(mName(u), locale)} (${u.employeeId || u.personnelCode || "ESP"})`,
                      hint: `${u.jobTitle || "بدون سمت"} • ${u.department || "بدون دپارتمان"}`,
                    }))}
                    value={assignUser?.id || ""}
                    onChange={(val) => {
                      const found = users.find((u) => u.id === val);
                      if (found) {
                        setAssignUser(found);
                        setCustomManagerName(found.manager || found.directManager || "");
                      }
                    }}
                    allowClear={false}
                    size="sm"
                    placeholder={isRtl ? "جستجو و انتخاب پرسنل..." : "Search employee..."}
                    triggerClassName="w-full justify-between h-9.5 rounded-xl bg-background border-border/60 text-xs"
                  />
                </div>

                {/* Direct Manager */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold text-foreground">
                      {isRtl ? "مدیر مستقیم این پرسنل:" : "Direct Manager:"}
                    </Label>
                    <span className="text-[10px] text-muted-foreground font-mono">
                      {isTargetManagerial
                        ? (isRtl ? "مدیریتی ➔ مدیرعامل" : "Executive ➔ CEO")
                        : (isRtl ? `پیش‌فرض: ${suggestedManager}` : `Default: ${suggestedManager}`)}
                    </span>
                  </div>
                  <Input
                    value={customManagerName}
                    onChange={(e) => setCustomManagerName(e.target.value)}
                    placeholder={suggestedManager}
                    className="h-9 bg-background border-border/60 rounded-xl text-xs"
                  />
                </div>

                {/* Auto-cascade for Manager */}
                {isTargetManagerial && affectedSubordinates.length > 0 && (
                  <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/25 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <Checkbox
                        id="autoCascade"
                        checked={autoCascade}
                        onCheckedChange={(checked) => setAutoCascade(Boolean(checked))}
                      />
                      <Label htmlFor="autoCascade" className="text-[11px] font-semibold text-foreground cursor-pointer leading-tight">
                        {isRtl
                          ? `تنظیم خودکار این شخص به عنوان مدیر مستقیم برای ${affectedSubordinates.length} نفر اعضای دپارتمان`
                          : `Set as direct manager for ${affectedSubordinates.length} department team members`}
                      </Label>
                    </div>
                  </div>
                )}

                {/* Confirm Button inside panel with comfortable margins */}
                <div className="pt-2">
                  <Button
                    type="button"
                    size="sm"
                    disabled={isSubmitting || !assignUser}
                    onClick={handleConfirmAssignment}
                    className="w-full h-9.5 rounded-xl text-xs font-bold bg-primary hover:bg-primary/90 text-primary-foreground gap-2 shadow-sm cursor-pointer"
                  >
                    {isSubmitting ? (
                      <RefreshCw className="size-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="size-3.5" />
                    )}
                    <span>
                      {isSubmitting
                        ? (isRtl ? "در حال ثبت انتصاب..." : "Saving...")
                        : (isRtl
                            ? `ثبت انتصاب این جایگاه برای ${assignUser ? formatPersonName(mName(assignUser), locale) : "پرسنل"}`
                            : "Confirm Position Assignment")}
                    </span>
                  </Button>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="m-0 px-6 py-4.5 border-t border-border/40 bg-muted/15 shrink-0 flex flex-row items-center justify-between gap-4 rounded-b-3xl">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-[11px] font-mono fa-num bg-background">
                {currentDeptPersonnel.length} {isRtl ? "نفر پرسنل در این گروه" : "staff in this group"}
              </Badge>
              <Badge variant="secondary" className="text-[11px] font-mono fa-num">
                {currentDeptRoles.length} {isRtl ? "نقش رسمی" : "official roles"}
              </Badge>
            </div>

            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsAssignModalOpen(false)}
                className="rounded-xl text-xs px-5 h-9 cursor-pointer hover:bg-muted font-semibold"
              >
                {isRtl ? "بستن / اتمام انتصاب‌ها" : "Done / Close"}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Subcomponent: Top-level Board / CEO Card
// ─────────────────────────────────────────────────────────────────────────────
interface CorporateTopNodeProps {
  node: OrgPositionNode;
  members: User[];
  isRtl: boolean;
  locale: string;
  icon: React.ComponentType<{ className?: string }>;
  accentClass: string;
  badgeClass: string;
  tierLabel: string;
  onAssign: () => void;
}

function CorporateTopNode({
  node,
  members,
  isRtl,
  locale,
  icon: Icon,
  accentClass,
  badgeClass,
  tierLabel,
  onAssign,
}: CorporateTopNodeProps) {
  return (
    <div className={cn("w-full max-w-md p-4 rounded-2xl border-2 shadow-xs", accentClass)}>
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <Badge variant="outline" className={cn("text-[10px] font-bold gap-1", badgeClass)}>
          <Icon className="size-3" />
          <span>{tierLabel}</span>
        </Badge>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          onClick={onAssign}
          className="h-6 px-2 rounded-lg text-[10px] gap-1 text-muted-foreground hover:text-foreground cursor-pointer"
        >
          <UserPlus className="size-3" />
          <span>{isRtl ? "انتصاب" : "Assign"}</span>
        </Button>
      </div>

      <div className="text-center">
        <h2 className="text-base font-bold text-foreground">{isRtl ? node.titleFa : node.titleEn}</h2>
        <p className="text-[11px] text-muted-foreground">
          {isRtl ? node.subtitleFa : node.subtitleEn}
        </p>
      </div>

      {members.length > 0 && (
        <div className="mt-3 pt-2.5 border-t border-border/40 flex flex-wrap items-center justify-center gap-1.5">
          {members.map((m) => (
            <div
              key={m.id}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-background/90 border border-border/50 text-[11px] font-medium"
            >
              <Avatar className="size-5 rounded-full">
                <AvatarImage src={m.avatar} />
                <AvatarFallback className="text-[9px] font-bold bg-primary/10 text-primary">
                  {(m.fullNameFa || m.name).slice(0, 2)}
                </AvatarFallback>
              </Avatar>
              <span>{formatPersonName(m.fullNameFa || m.name, locale)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Subcomponent: Division / Department Card with Direct Units & Sub-unit Teams
// ─────────────────────────────────────────────────────────────────────────────
interface DivisionTreeCardProps {
  division: OrgDivision;
  users: User[];
  isRtl: boolean;
  locale: string;
  isExpanded: boolean;
  alwaysExpanded?: boolean;
  onToggle: () => void;
  onAssignPosition: (pos: OrgPositionNode) => void;
  icon: React.ComponentType<{ className?: string }>;
}

function DivisionTreeCard({
  division,
  users,
  isRtl,
  locale,
  isExpanded,
  alwaysExpanded = false,
  onToggle,
  onAssignPosition,
  icon: Icon,
}: DivisionTreeCardProps) {
  const styles = DIVISION_COLOR_STYLES[division.color];
  const headUsers = useMemo(
    () => matchUsersForKeywords(users, division.headKeywords),
    [users, division.headKeywords]
  );

  const open = alwaysExpanded || isExpanded;

  return (
    <div
      className={cn(
        "h-full rounded-2xl border bg-card shadow-xs overflow-hidden flex flex-col",
        styles.border
      )}
    >
      {/* Division Header */}
      <div className={cn("p-3.5 border-b border-border/40", styles.bg)}>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={cn("size-8 rounded-xl border flex items-center justify-center shrink-0", styles.badge)}>
              <Icon className="size-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="text-xs font-bold text-foreground truncate">
                  {isRtl ? division.titleFa : division.titleEn}
                </h3>
                <Badge variant="outline" className={cn("text-[9px] font-mono px-1.5 py-0", styles.badge)}>
                  {division.code}
                </Badge>
              </div>
              <p className="text-[10px] text-muted-foreground truncate">
                {isRtl ? division.subtitleFa : division.subtitleEn}
              </p>
            </div>
          </div>

          {!alwaysExpanded && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={onToggle}
              className="size-7 rounded-lg text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
              title={open ? (isRtl ? "بستن" : "Collapse") : (isRtl ? "باز کردن" : "Expand")}
            >
              {open ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
            </Button>
          )}
        </div>

        {/* Matched Division Head(s) */}
        {headUsers.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {headUsers.map((u) => (
              <div
                key={u.id}
                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-background/90 border border-border/50 text-[10px] font-semibold"
              >
                <Avatar className="size-4 rounded-full">
                  <AvatarImage src={u.avatar} />
                  <AvatarFallback className="text-[8px] font-bold bg-primary/10 text-primary">
                    {(u.fullNameFa || u.name).slice(0, 2)}
                  </AvatarFallback>
                </Avatar>
                <span>{formatPersonName(u.fullNameFa || u.name, locale)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Expandable Units & Sub-units */}
      {open && (
        <div className="p-3 space-y-3 text-xs animate-in fade-in duration-150">
          {/* Direct Positions / Units */}
          {division.directPositions.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-[10px] font-semibold text-muted-foreground block px-1">
                {isRtl ? "واحدها و جایگاه‌های مستقیم:" : "Direct Units & Positions:"}
              </span>
              <div className="space-y-1">
                {division.directPositions.map((pos) => (
                  <PositionRow
                    key={pos.id}
                    position={pos}
                    users={users}
                    isRtl={isRtl}
                    locale={locale}
                    onAssign={() => onAssignPosition(pos)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Sub-unit Teams */}
          {division.subUnits.map((sub) => (
            <div
              key={sub.id}
              className="p-2.5 rounded-xl bg-muted/35 border border-border/40 space-y-1.5"
            >
              <span className="text-[10px] font-bold text-foreground/80 flex items-center gap-1.5">
                <span className={cn("size-1.5 rounded-full shrink-0", styles.accent)} />
                <span>{isRtl ? sub.titleFa : sub.titleEn}</span>
              </span>
              <div className="space-y-1">
                {sub.positions.map((pos) => (
                  <PositionRow
                    key={pos.id}
                    position={pos}
                    users={users}
                    isRtl={isRtl}
                    locale={locale}
                    onAssign={() => onAssignPosition(pos)}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Subcomponent: Single Corporate Position Row
// ─────────────────────────────────────────────────────────────────────────────
function PositionRow({
  position,
  users,
  isRtl,
  locale,
  onAssign,
}: {
  position: OrgPositionNode;
  users: User[];
  isRtl: boolean;
  locale: string;
  onAssign: () => void;
}) {
  const matched = useMemo(
    () => matchUsersForKeywords(users, position.matchKeywords),
    [users, position.matchKeywords]
  );

  return (
    <div
      onClick={onAssign}
      className="group flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-background/70 hover:bg-muted/70 border border-border/30 transition-colors cursor-pointer"
      title={isRtl ? "کلیک برای انتصاب پرسنل به این جایگاه" : "Click to assign personnel to this position"}
    >
      <div className="min-w-0 flex-1">
        <span className="text-[11px] font-semibold text-foreground block truncate">
          {isRtl ? position.titleFa : position.titleEn}
        </span>
        {matched.length > 0 ? (
          <div className="flex flex-wrap gap-1 mt-0.5">
            {matched.slice(0, 3).map((u) => (
              <span
                key={u.id}
                className="text-[10px] text-primary font-medium bg-primary/10 px-1.5 py-0.2 rounded"
              >
                {formatPersonName(mName(u), locale)}
              </span>
            ))}
            {matched.length > 3 && (
              <span className="text-[10px] text-muted-foreground font-mono fa-num">
                +{matched.length - 3}
              </span>
            )}
          </div>
        ) : (
          <span className="text-[10px] text-muted-foreground/70 block">
            {isRtl ? position.subtitleFa : position.subtitleEn}
          </span>
        )}
      </div>

      <UserPlus className="size-3 text-muted-foreground/40 group-hover:text-primary shrink-0 transition-colors" />
    </div>
  );
}

function mName(u: User): string {
  return u.fullNameFa || u.name || u.fullName || "";
}

// ─────────────────────────────────────────────────────────────────────────────
// Subcomponent: Live Source Graphical Department Tree Card
// ─────────────────────────────────────────────────────────────────────────────
function LiveDepartmentGraphCard({
  dept,
  users,
  isRtl,
  locale,
  onAssign,
}: {
  dept: OrganizationDepartmentDefinition;
  users: User[];
  isRtl: boolean;
  locale: string;
  onAssign: (positionTitle: string, user?: User) => void;
}) {
  const deptUsers = useMemo(
    () => users.filter((u) => resolveOrganizationDepartment(u.department).id === dept.id),
    [users, dept.id]
  );

  const managers = useMemo(
    () =>
      deptUsers.filter((u) => {
        const r = resolveOrganizationRole(u.jobTitle, dept.nameFa);
        return (
          r.level === "executive" ||
          r.level === "management" ||
          Boolean(u.jobTitle?.includes("مدیر")) ||
          Boolean(u.jobTitle?.includes("معاون"))
        );
      }),
    [deptUsers, dept.nameFa]
  );

  const supervisors = useMemo(
    () =>
      deptUsers.filter((u) => {
        if (managers.some((m) => m.id === u.id)) return false;
        const r = resolveOrganizationRole(u.jobTitle, dept.nameFa);
        return (
          r.level === "supervisor" ||
          Boolean(u.jobTitle?.includes("سرپرست")) ||
          Boolean(u.jobTitle?.includes("فورمن")) ||
          Boolean(u.jobTitle?.includes("رئیس"))
        );
      }),
    [deptUsers, managers, dept.nameFa]
  );

  return (
    <div className="h-full rounded-2xl border border-border/60 bg-card shadow-xs overflow-hidden flex flex-col">
      {/* Department Node Header */}
      <div className="p-4 border-b border-border/40 bg-muted/25 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="size-9 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center font-mono font-bold text-xs shrink-0">
            {dept.code}
          </div>
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-bold text-foreground truncate">
              {isRtl ? dept.nameFa : dept.nameEn}
            </h3>
            <span className="text-[10px] text-muted-foreground font-mono">
              id: {dept.id} • {dept.roles.length} {isRtl ? "نقش رسمی" : "official roles"}
            </span>
          </div>
        </div>
        <Badge variant="outline" className={cn("text-[10px] font-mono fa-num shrink-0", dept.badgeClass)}>
          {deptUsers.length} {isRtl ? "نفر" : "pax"}
        </Badge>
      </div>

      {/* Graphical Hierarchy Body */}
      <div className="p-4 flex-1 flex flex-col gap-3">
        {/* Level 1: Department Manager(s) */}
        <div className="p-3 rounded-xl border border-indigo-500/30 bg-indigo-500/5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
              <Briefcase className="size-3" />
              <span>{isRtl ? "مدیر دپارتمان" : "Department Manager"}</span>
            </span>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => onAssign(dept.roles[0]?.titleFa || "مدیر دپارتمان")}
              className="h-5 px-1.5 text-[10px] text-indigo-600 dark:text-indigo-400 cursor-pointer"
            >
              <UserPlus className="size-3 me-1" />
              <span>{isRtl ? "انتصاب" : "Assign"}</span>
            </Button>
          </div>

          {managers.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {managers.map((m) => (
                <div
                  key={m.id}
                  onClick={() => onAssign(m.jobTitle || dept.roles[0]?.titleFa || "", m)}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-background border border-border/50 shadow-2xs cursor-pointer hover:border-primary/50 transition-colors"
                >
                  <Avatar className="size-6 rounded-lg">
                    <AvatarImage src={m.avatar} />
                    <AvatarFallback className="text-[9px] font-bold bg-indigo-500/10 text-indigo-600">
                      {mName(m).slice(0, 2)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold text-foreground block truncate">
                      {formatPersonName(mName(m), locale)}
                    </span>
                    <span className="text-[10px] text-muted-foreground block truncate max-w-[160px]">
                      {m.jobTitle}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <span className="text-[11px] text-amber-600 dark:text-amber-400 block">
              {isRtl ? "مدیر دپارتمان هنوز منتسب نشده است" : "No manager assigned yet"}
            </span>
          )}
        </div>

        {/* Connector Stem */}
        <div className="w-0.5 h-3 bg-border mx-auto" />

        {/* Level 2: Supervisors (if any) */}
        {supervisors.length > 0 && (
          <>
            <div className="p-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/5 space-y-1.5">
              <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                <UserCheck className="size-3" />
                <span>{isRtl ? `سرپرستان واحد (${supervisors.length})` : `Supervisors (${supervisors.length})`}</span>
              </span>
              <div className="flex flex-wrap gap-1.5">
                {supervisors.map((s) => (
                  <div
                    key={s.id}
                    onClick={() => onAssign(s.jobTitle || "", s)}
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-background border border-border/40 text-[10px] cursor-pointer hover:border-emerald-500/50"
                  >
                    <span className="font-bold text-foreground">{formatPersonName(mName(s), locale)}</span>
                    <span className="text-muted-foreground">({s.jobTitle})</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="w-0.5 h-3 bg-border mx-auto" />
          </>
        )}

        {/* Level 3: Official Roles from Source + Matched Personnel */}
        <div className="space-y-1.5">
          <span className="text-[10px] font-semibold text-muted-foreground block px-0.5">
            {isRtl ? "نقش‌های سازمانی دپارتمان و اعضای فعلی:" : "Official Department Roles & Assigned Staff:"}
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {dept.roles.map((roleDef) => {
              const roleUsers = deptUsers.filter((u) => {
                const resolved = resolveOrganizationRole(u.jobTitle, dept.nameFa);
                return resolved.id === roleDef.id;
              });
              return (
                <div
                  key={roleDef.id}
                  onClick={() => onAssign(roleDef.titleFa, roleUsers[0])}
                  className="p-2 rounded-xl bg-muted/35 hover:bg-muted/60 border border-border/40 transition-colors cursor-pointer flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-semibold text-foreground truncate" title={roleDef.titleFa}>
                      {isRtl ? roleDef.titleFa : roleDef.titleEn}
                    </span>
                    <Badge variant="outline" className="text-[9px] h-4 px-1 font-mono shrink-0">
                      {roleUsers.length}
                    </Badge>
                  </div>
                  {roleUsers.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {roleUsers.slice(0, 2).map((u) => (
                        <span key={u.id} className="text-[10px] text-primary bg-primary/10 px-1.5 rounded truncate max-w-[120px]">
                          {formatPersonName(mName(u), locale)}
                        </span>
                      ))}
                      {roleUsers.length > 2 && (
                        <span className="text-[9px] text-muted-foreground font-mono fa-num">
                          +{roleUsers.length - 2}
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="text-[9px] text-muted-foreground/60">
                      {roleDef.level} • {isRtl ? "خالی" : "Vacant"}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
