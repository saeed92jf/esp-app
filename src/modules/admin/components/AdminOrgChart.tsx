"use client";

import React, { useState, useMemo } from "react";
import { useLocale } from "next-intl";
import { motion } from "framer-motion";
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
  UserMinus,
  RefreshCw,
  GitFork,
  LayoutGrid,
  CheckCircle2,
  Crown,
  Scale,
  FileSearch,
  Layers,
  ExternalLink,
  HelpCircle,
  FileText,
  BadgeCheck,
  FolderTree,
  Wrench,
  Factory,
  Compass,
  Cpu,
  GraduationCap,
  HardHat,
  Plus,
  Edit3,
  Trash2,
  Tag,
  Check,
  X,
  AlertTriangle,
  FolderPlus,
  UserCog,
  SlidersHorizontal,
  GripVertical,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAdmin } from "../hooks/useAdmin";
import { useOrganizationStructure } from "@/lib/hooks/use-organization";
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
  CHAIRMAN_NODE,
  CEO_NODE,
  ADVISORY_STAFF_UNITS,
  COO_NODE,
  BOARD_NODE,
  CORPORATE_DIVISIONS,
  ORGANIZATIONAL_TIERS,
  ORG_CHART_METADATA,
  OrgCategoryColor,
  OrgDivision,
  OrgPositionNode,
  OrgTierDefinition,
  OrgTierLevel,
  getTotalCorporatePositionsCount,
  matchUsersForKeywords,
  isOrgUserActive,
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

const AVATAR_PALETTE = ['#0284c7', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899', '#3b82f6', '#14b8a6', '#6366f1'];
function getUserAvatarColor(user: User): string {
  if (user.avatarColor && user.avatarColor.startsWith('#')) return user.avatarColor;
  let hash = 0;
  for (let i = 0; i < user.id.length; i++) hash = user.id.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_PALETTE[Math.abs(hash) % AVATAR_PALETTE.length];
}

export function getChartUserInitial(u: User | undefined | null, isRtl: boolean): string {
  if (!u) return "?";
  if (!isRtl) {
    // English initial: strictly English initial letter of their name/first name
    const enName = u.firstName || u.fullName || u.name || "";
    const match = enName.match(/[a-zA-Z]/);
    if (match) return match[0].toUpperCase();
    if (u.email) {
      const emMatch = u.email.match(/[a-zA-Z]/);
      if (emMatch) return emMatch[0].toUpperCase();
    }
  } else {
    // Persian initial: first Persian letter
    if (u.firstNameFa?.trim()) return u.firstNameFa.trim().charAt(0);
    if (u.fullNameFa?.trim()) {
      const match = u.fullNameFa.match(/[\u0600-\u06FF]/);
      if (match) return match[0];
    }
  }
  const anyName = u.fullNameFa || u.name || u.fullName || "U";
  return anyName.trim().charAt(0).toUpperCase();
}

const DIVISION_COLOR_STYLES: Record<
  OrgCategoryColor,
  {
    border: string;
    bg: string;
    badge: string;
    accent: string;
    text: string;
  }
> = {
  rose: {
    border: "border-rose-500/35",
    bg: "bg-rose-500/5",
    badge: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25",
    accent: "bg-rose-500",
    text: "text-rose-600 dark:text-rose-400",
  },
  slate: {
    border: "border-slate-500/35",
    bg: "bg-slate-500/5",
    badge: "bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/25",
    accent: "bg-slate-500",
    text: "text-slate-600 dark:text-slate-400",
  },
  amber: {
    border: "border-amber-500/35",
    bg: "bg-amber-500/5",
    badge: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25",
    accent: "bg-amber-500",
    text: "text-amber-600 dark:text-amber-400",
  },
  blue: {
    border: "border-blue-500/35",
    bg: "bg-blue-500/5",
    badge: "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/25",
    accent: "bg-blue-500",
    text: "text-blue-600 dark:text-blue-400",
  },
  emerald: {
    border: "border-emerald-500/35",
    bg: "bg-emerald-500/5",
    badge: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
    accent: "bg-emerald-500",
    text: "text-emerald-600 dark:text-emerald-400",
  },
  violet: {
    border: "border-violet-500/35",
    bg: "bg-violet-500/5",
    badge: "bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/25",
    accent: "bg-violet-500",
    text: "text-violet-600 dark:text-violet-400",
  },
  teal: {
    border: "border-teal-500/35",
    bg: "bg-teal-500/5",
    badge: "bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/25",
    accent: "bg-teal-500",
    text: "text-teal-600 dark:text-teal-400",
  },
  indigo: {
    border: "border-indigo-500/35",
    bg: "bg-indigo-500/5",
    badge: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/25",
    accent: "bg-indigo-500",
    text: "text-indigo-600 dark:text-indigo-400",
  },
  cyan: {
    border: "border-cyan-500/35",
    bg: "bg-cyan-500/5",
    badge: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/25",
    accent: "bg-cyan-500",
    text: "text-cyan-600 dark:text-cyan-400",
  },
  yellow: {
    border: "border-amber-600/35 dark:border-amber-500/35",
    bg: "bg-amber-500/5",
    badge: "bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/25",
    accent: "bg-amber-600 dark:bg-amber-500",
    text: "text-amber-700 dark:text-amber-400",
  },
  orange: {
    border: "border-orange-600/35 dark:border-orange-500/35",
    bg: "bg-orange-500/5",
    badge: "bg-orange-500/10 text-orange-800 dark:text-orange-300 border-orange-500/25",
    accent: "bg-orange-600 dark:bg-orange-500",
    text: "text-orange-700 dark:text-orange-400",
  },
};

function getTierStyle(tier: OrgTierLevel) {
  switch (tier) {
    case 1:
      return {
        labelFa: "سطح ۱: مدیریت ارشد",
        labelEn: "Tier 1: Top Management",
        short: "Tier 1",
        badge: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
        border: "border-rose-500/40",
        bg: "bg-rose-500/5",
        text: "text-rose-600 dark:text-rose-400",
      };
    case 2:
      return {
        labelFa: "سطح ۲: مدیریت و سرپرستی",
        labelEn: "Tier 2: Management & Supervision",
        short: "Tier 2",
        badge: "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30",
        border: "border-blue-500/40",
        bg: "bg-blue-500/5",
        text: "text-blue-600 dark:text-blue-400",
      };
    case 3:
      return {
        labelFa: "سطح ۳: کارشناسی",
        labelEn: "Tier 3: Specialists / Experts",
        short: "Tier 3",
        badge: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
        border: "border-emerald-500/40",
        bg: "bg-emerald-500/5",
        text: "text-emerald-600 dark:text-emerald-400",
      };
    case 4:
      return {
        labelFa: "سطح ۴: کارگری",
        labelEn: "Tier 4: Blue-Collar / Operations",
        short: "Tier 4",
        badge: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
        border: "border-amber-500/40",
        bg: "bg-amber-500/5",
        text: "text-amber-600 dark:text-amber-400",
      };
    default:
      return {
        labelFa: "سازمانی",
        labelEn: "Corporate",
        short: "Tier",
        badge: "bg-muted text-muted-foreground border-border/40",
        border: "border-border/40",
        bg: "bg-muted/10",
        text: "text-muted-foreground",
      };
  }
}

export function AdminOrgChart() {
  const locale = useLocale();
  const isRtl = locale === "fa";
  const { users, setUsers, fetchData } = useAdmin();

  // Active personnel only (strictly exclude terminated/inactive users from org chart and assignments)
  const activeUsers = useMemo(() => users.filter(isOrgUserActive), [users]);

  // Dynamic Persistent Organization Structure (Single Source of Truth)
  const {
    departments: liveDepartments,
    roles: liveRoles,
    isLoading: isOrgLoading,
    refresh: refreshOrg,
    addDepartment,
    updateDepartment,
    deleteDepartment,
    addRole,
    updateRole,
    deleteRole,
  } = useOrganizationStructure();

  // Filters & View State
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDivisionId, setSelectedDivisionId] = useState<string>("engineering");
  const [viewAllDepts, setViewAllDepts] = useState<boolean>(false);
  const [selectedLiveDeptId, setSelectedLiveDeptId] = useState<string>("engineering");
  const [viewMode, setViewMode] = useState<"tree" | "live">("tree");
  const [expandedDivisions, setExpandedDivisions] = useState<Record<string, boolean>>({
    planning_control: true,
    admin_finance: true,
    commercial: true,
    rnd: true,
    plant_operations: true,
    engineering: true,
    quality_control: true,
    market_development: true,
    quality_assurance: true,
    hse: true,
  });

  // Corporate Position Assignment Modal State
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [assignUser, setAssignUser] = useState<User | null>(null);
  const [targetDept, setTargetDept] = useState<string>("مهندسی و طراحی");
  const [targetPosition, setTargetPosition] = useState<string>("کارشناس مهندسی مکانیک");
  const [customManagerName, setCustomManagerName] = useState<string>("");
  const [autoCascade, setAutoCascade] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Registry Studio Search & CRUD Modals State
  const [registrySearch, setRegistrySearch] = useState<string>("");

  const [isDeptModalOpen, setIsDeptModalOpen] = useState<boolean>(false);
  const [deptModalMode, setDeptModalMode] = useState<"add" | "edit">("add");
  const [editingDeptId, setEditingDeptId] = useState<string>("");
  const [deptFormData, setDeptFormData] = useState<{
    id: string;
    code: string;
    nameFa: string;
    nameEn: string;
    badgeClass: string;
  }>({
    id: "",
    code: "",
    nameFa: "",
    nameEn: "",
    badgeClass: "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/25",
  });

  const [isRoleModalOpen, setIsRoleModalOpen] = useState<boolean>(false);
  const [roleModalMode, setRoleModalMode] = useState<"add" | "edit">("add");
  const [editingRoleId, setEditingRoleId] = useState<string>("");
  const [roleFormData, setRoleFormData] = useState<{
    id: string;
    departmentId: string;
    titleFa: string;
    titleEn: string;
    level: OrgRoleLevel;
    isManagerial: boolean;
    parentRoleId: string;
  }>({
    id: "",
    departmentId: "engineering",
    titleFa: "",
    titleEn: "",
    level: "specialist",
    isManagerial: false,
    parentRoleId: "",
  });
  const [modalDropTargetId, setModalDropTargetId] = useState<string | null>(null);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState<boolean>(false);
  const [deleteTarget, setDeleteTarget] = useState<{
    type: "department" | "role";
    deptId: string;
    roleId?: string;
    title: string;
  } | null>(null);

  const [isSubmittingOrg, setIsSubmittingOrg] = useState(false);
  const [orgActionError, setOrgActionError] = useState<string | null>(null);

  // CRUD Handlers for Department
  const handleOpenAddDeptModal = () => {
    setDeptModalMode("add");
    setEditingDeptId("");
    setDeptFormData({
      id: "",
      code: "",
      nameFa: "",
      nameEn: "",
      badgeClass: "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/25",
    });
    setOrgActionError(null);
    setIsDeptModalOpen(true);
  };

  const handleOpenEditDeptModal = (dept: OrganizationDepartmentDefinition) => {
    setDeptModalMode("edit");
    setEditingDeptId(dept.id);
    setDeptFormData({
      id: dept.id,
      code: dept.code,
      nameFa: dept.nameFa,
      nameEn: dept.nameEn,
      badgeClass: dept.badgeClass,
    });
    setOrgActionError(null);
    setIsDeptModalOpen(true);
  };

  const handleSaveDepartment = async () => {
    if (!deptFormData.nameFa.trim()) {
      setOrgActionError(isRtl ? "نام فارسی دپارتمان الزامی است." : "Persian department name is required.");
      return;
    }
    const finalCode = (deptFormData.code || deptFormData.nameEn.slice(0, 4) || "DEPT").toUpperCase().trim();
    const finalId = deptModalMode === "add"
      ? (deptFormData.id.trim() || finalCode.toLowerCase().replace(/[^a-z0-9]/g, "_"))
      : editingDeptId;

    try {
      setIsSubmittingOrg(true);
      setOrgActionError(null);
      if (deptModalMode === "add") {
        await addDepartment({
          id: finalId,
          code: finalCode,
          nameFa: deptFormData.nameFa.trim(),
          nameEn: (deptFormData.nameEn || deptFormData.nameFa).trim(),
          badgeClass: deptFormData.badgeClass,
          roles: [],
        });
      } else {
        await updateDepartment(editingDeptId, {
          code: finalCode,
          nameFa: deptFormData.nameFa.trim(),
          nameEn: (deptFormData.nameEn || deptFormData.nameFa).trim(),
          badgeClass: deptFormData.badgeClass,
        });
      }
      setIsDeptModalOpen(false);
    } catch (err: any) {
      setOrgActionError(err.message || "خطا در ذخیره دپارتمان");
    } finally {
      setIsSubmittingOrg(false);
    }
  };

  // CRUD Handlers for Role
  const handleOpenAddRoleModal = (deptId?: string, parentRoleId?: string) => {
    setRoleModalMode("add");
    setEditingRoleId("");
    const targetDeptId = deptId || (selectedLiveDeptId !== "all" ? selectedLiveDeptId : liveDepartments[0]?.id || "engineering");
    setRoleFormData({
      id: "",
      departmentId: targetDeptId,
      titleFa: "",
      titleEn: "",
      level: "specialist",
      isManagerial: false,
      parentRoleId: parentRoleId || "",
    });
    setModalDropTargetId(null);
    setOrgActionError(null);
    setIsRoleModalOpen(true);
  };

  const handleOpenEditRoleModal = (deptId: string, role: OrganizationRoleDefinition) => {
    setRoleModalMode("edit");
    setEditingRoleId(role.id);
    setRoleFormData({
      id: role.id,
      departmentId: deptId,
      titleFa: role.titleFa,
      titleEn: role.titleEn,
      level: role.level,
      isManagerial: Boolean(role.isManagerial),
      parentRoleId: role.parentRoleId || "",
    });
    setModalDropTargetId(null);
    setOrgActionError(null);
    setIsRoleModalOpen(true);
  };

  const handleSaveRole = async () => {
    if (!roleFormData.titleFa.trim()) {
      setOrgActionError(isRtl ? "عنوان فارسی سمت سازمانی الزامی است." : "Persian role title is required.");
      return;
    }
    const finalId = roleModalMode === "add"
      ? (roleFormData.id.trim() || `role_${Date.now()}`)
      : editingRoleId;

    try {
      setIsSubmittingOrg(true);
      setOrgActionError(null);
      if (roleModalMode === "add") {
        await addRole(roleFormData.departmentId, {
          id: finalId,
          titleFa: roleFormData.titleFa.trim(),
          titleEn: (roleFormData.titleEn || roleFormData.titleFa).trim(),
          level: roleFormData.level,
          isManagerial: roleFormData.isManagerial,
          parentRoleId: roleFormData.parentRoleId || undefined,
        });
      } else {
        await updateRole(roleFormData.departmentId, editingRoleId, {
          titleFa: roleFormData.titleFa.trim(),
          titleEn: (roleFormData.titleEn || roleFormData.titleFa).trim(),
          level: roleFormData.level,
          isManagerial: roleFormData.isManagerial,
          parentRoleId: roleFormData.parentRoleId || undefined,
        });
      }
      setIsRoleModalOpen(false);
    } catch (err: any) {
      setOrgActionError(err.message || "خطا در ذخیره سمت سازمانی");
    } finally {
      setIsSubmittingOrg(false);
    }
  };

  const handleMoveRoleParent = async (deptId: string, roleId: string, newParentRoleId?: string) => {
    try {
      await updateRole(deptId, roleId, {
        parentRoleId: newParentRoleId || undefined,
      });
      toast.success(
        isRtl ? "جایگاه نقش در درخت سازمانی به‌روزرسانی شد." : "Role hierarchy position updated."
      );
    } catch (err: any) {
      toast.error(err.message || (isRtl ? "خطا در جابجایی نقش" : "Failed to move role"));
    }
  };

  // Delete Handler
  const handleOpenDeleteModal = (target: { type: "department" | "role"; deptId: string; roleId?: string; title: string }) => {
    setDeleteTarget(target);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setIsSubmittingOrg(true);
      if (deleteTarget.type === "department") {
        await deleteDepartment(deleteTarget.deptId);
        if (selectedLiveDeptId === deleteTarget.deptId) {
          setSelectedLiveDeptId("all");
        }
      } else if (deleteTarget.type === "role" && deleteTarget.roleId) {
        await deleteRole(deleteTarget.deptId, deleteTarget.roleId);
      }
      setIsDeleteModalOpen(false);
      setDeleteTarget(null);
    } catch (err: any) {
      alert(err.message || "خطا در حذف");
    } finally {
      setIsSubmittingOrg(false);
    }
  };

  const toggleDivision = (divId: string) => {
    setExpandedDivisions((prev) => ({
      ...prev,
      [divId]: prev[divId] === undefined ? false : !prev[divId],
    }));
  };

  // Single Source of Truth: Sync 4-Tier Org Chart divisions dynamically from liveDepartments
  const syncedCorporateDivisions = useMemo<OrgDivision[]>(() => {
    if (!liveDepartments || liveDepartments.length === 0) return CORPORATE_DIVISIONS;

    const DIVISION_TO_LIVE_IDS: Record<string, string[]> = {
      planning_control: ["project_control"],
      admin_finance: ["admin_hr", "finance"],
      commercial: ["procurement"],
      rnd: ["rnd"],
      plant_operations: ["factory_manufacturing", "factory_detail", "warehouse_logistics"],
      engineering: ["engineering"],
      quality_control: ["factory_qc"],
      market_development: ["market_development"],
      hse: ["hseq"],
      quality_assurance: ["qa"],
    };

    const roleLevelToTier = (level: OrgRoleLevel): OrgTierLevel => {
      if (level === "executive") return 1;
      if (level === "management" || level === "supervisor") return 2;
      if (level === "specialist") return 3;
      return 4;
    };

    const toPosNode = (role: OrganizationRoleDefinition, existingNodes: OrgPositionNode[]): OrgPositionNode => {
      const existing = existingNodes.find(
        (n) => n.id === role.id || n.titleFa === role.titleFa || n.titleEn.toLowerCase() === (role.titleEn || "").toLowerCase()
      );
      const baseKeywords = [role.titleFa, role.titleEn].filter(Boolean);
      const mergedKeywords = Array.from(new Set([...(existing?.matchKeywords || []), ...baseKeywords]));
      return {
        id: role.id,
        titleFa: role.titleFa,
        titleEn: role.titleEn || role.titleFa,
        subtitleFa: existing?.subtitleFa,
        subtitleEn: existing?.subtitleEn,
        tier: roleLevelToTier(role.level),
        reportingLine: existing?.reportingLine || "solid",
        matchKeywords: mergedKeywords,
      };
    };

    return CORPORATE_DIVISIONS.map((div) => {
      const targetIds = DIVISION_TO_LIVE_IDS[div.id] || [div.id];
      const matchedLiveDepts = liveDepartments.filter((ld) => targetIds.includes(ld.id));
      const allLiveRoles = matchedLiveDepts.flatMap((ld) => ld.roles || []);
      if (allLiveRoles.length === 0) return div;

      const existingNodes: OrgPositionNode[] = [
        ...(div.managerNode ? [div.managerNode] : []),
        ...div.directPositions,
        ...div.subUnits.flatMap((su) => su.positions),
      ];

      const primaryMgrRole =
        allLiveRoles.find((r) => r.level === "management" && !r.parentRoleId) ||
        allLiveRoles.find((r) => r.level === "management");
      const managerNode = primaryMgrRole ? toPosNode(primaryMgrRole, existingNodes) : div.managerNode;

      const roleIds = new Set(allLiveRoles.map((r) => r.id));
      const subUnitLeadRoles = allLiveRoles.filter(
        (r) =>
          r.id !== primaryMgrRole?.id &&
          (r.level === "supervisor" || (r.level === "management" && allLiveRoles.some((c) => c.parentRoleId === r.id)))
      );

      const assignedRoleIds = new Set<string>(primaryMgrRole ? [primaryMgrRole.id] : []);
      const subUnits = subUnitLeadRoles.map((lead) => {
        assignedRoleIds.add(lead.id);
        const collectDescendants = (parentId: string): OrganizationRoleDefinition[] => {
          const direct = allLiveRoles.filter((r) => r.parentRoleId === parentId && r.id !== primaryMgrRole?.id);
          return direct.flatMap((c) => [c, ...collectDescendants(c.id)]);
        };
        const descendants = collectDescendants(lead.id);
        descendants.forEach((d) => assignedRoleIds.add(d.id));
        const unitPositions = [lead, ...descendants].map((r) => toPosNode(r, existingNodes));
        return {
          id: `${lead.id}_sub`,
          titleFa: lead.titleFa,
          titleEn: lead.titleEn || lead.titleFa,
          tier: roleLevelToTier(lead.level),
          reportingLine: "solid" as const,
          positions: unitPositions,
        };
      });

      const directPositions = allLiveRoles
        .filter((r) => !assignedRoleIds.has(r.id) && (!r.parentRoleId || !roleIds.has(r.parentRoleId) || r.parentRoleId === primaryMgrRole?.id))
        .map((r) => toPosNode(r, existingNodes));

      return {
        ...div,
        departmentNameFa: matchedLiveDepts[0]?.nameFa || div.departmentNameFa,
        departmentNameEn: matchedLiveDepts[0]?.nameEn || div.departmentNameEn,
        managerNode,
        directPositions,
        subUnits,
      };
    });
  }, [liveDepartments]);

  const allExpanded = useMemo(
    () => syncedCorporateDivisions.every((d) => expandedDivisions[d.id] ?? true),
    [expandedDivisions, syncedCorporateDivisions]
  );

  const toggleAllExpanded = () => {
    const nextState = !allExpanded;
    const next: Record<string, boolean> = {};
    syncedCorporateDivisions.forEach((d) => {
      next[d.id] = nextState;
    });
    setExpandedDivisions(next);
  };

  // Match personnel strictly by corporate position/jobTitle among ACTIVE personnel only
  const chairmanMembers = useMemo(() => matchUsersForKeywords(activeUsers, CHAIRMAN_NODE.matchKeywords), [activeUsers]);
  const ceoMembers = useMemo(() => matchUsersForKeywords(activeUsers, CEO_NODE.matchKeywords), [activeUsers]);
  const cooMembers = useMemo(() => matchUsersForKeywords(activeUsers, COO_NODE.matchKeywords), [activeUsers]);
  const totalPositions = useMemo(() => getTotalCorporatePositionsCount(), []);

  // Active selected division for focused view
  const activeDivision = useMemo(() => {
    return syncedCorporateDivisions.find((d) => d.id === selectedDivisionId) || syncedCorporateDivisions[0];
  }, [selectedDivisionId, syncedCorporateDivisions]);

  // Filter divisions by searchQuery
  const matchesDivisionFilter = (div: OrgDivision) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.trim().toLowerCase();

    if (
      div.titleFa.toLowerCase().includes(q) ||
      div.titleEn.toLowerCase().includes(q) ||
      div.code.toLowerCase().includes(q) ||
      (div.letter && div.letter.toLowerCase().includes(q))
    ) {
      return true;
    }

    const headMatched = matchUsersForKeywords(activeUsers, div.headKeywords).some((u) =>
      `${u.fullNameFa || ""} ${u.name || ""} ${u.fullName || ""}`.toLowerCase().includes(q)
    );
    if (headMatched) return true;

    const allPositions = [
      ...(div.managerNode ? [div.managerNode] : []),
      ...div.directPositions,
      ...div.subUnits.flatMap((s) => s.positions),
    ];

    return allPositions.some((pos) => {
      if (pos.titleFa.toLowerCase().includes(q) || pos.titleEn.toLowerCase().includes(q)) {
        return true;
      }
      return matchUsersForKeywords(activeUsers, pos.matchKeywords).some((u) =>
        `${u.fullNameFa || ""} ${u.name || ""} ${u.fullName || ""}`.toLowerCase().includes(q)
      );
    });
  };

  const filteredCorporateDivisions = useMemo(
    () => syncedCorporateDivisions.filter(matchesDivisionFilter),
    [searchQuery, activeUsers, syncedCorporateDivisions]
  );

  // Open Assign Position Modal
  const handleOpenAssignModal = (opts?: { user?: User; department?: string; position?: string }) => {
    if (opts?.user) {
      const u = opts.user;
      setAssignUser(u);
      const dept = opts.department || u.department || "مهندسی و طراحی";
      setTargetDept(dept);
      const deptObj = resolveOrganizationDepartment(dept, liveDepartments);
      const defaultPos = opts.position || u.jobTitle || deptObj.roles[0]?.titleFa || "کارشناس مهندسی مکانیک";
      setTargetPosition(defaultPos);
      setCustomManagerName(u.manager || u.directManager || "");
    } else {
      // Opening to add a new person: all fields start completely empty and clean!
      setAssignUser(null);
      const dept = opts?.department || "";
      setTargetDept(dept);
      setTargetPosition(opts?.position || "");
      setCustomManagerName("");
    }
    setAutoCascade(true);
    setIsAssignModalOpen(true);
  };

  // Group / Department Intelligence
  const currentDeptObj = useMemo(
    () => resolveOrganizationDepartment(targetDept || "مهندسی و طراحی", liveDepartments),
    [targetDept, liveDepartments]
  );

  const currentDeptRoles = useMemo(
    () => currentDeptObj.roles || [],
    [currentDeptObj]
  );

  const roleCategories = useMemo(() => {
    const managerial = currentDeptRoles.filter(
      (r) =>
        r.isManagerial ||
        r.level === "executive" ||
        r.level === "management" ||
        r.level === "supervisor"
    );
    const specialists = currentDeptRoles.filter((r) => r.level === "specialist");
    const others = currentDeptRoles.filter(
      (r) => !managerial.some((m) => m.id === r.id) && !specialists.some((s) => s.id === r.id)
    );

    const cats: Array<{ title: string; roles: OrganizationRoleDefinition[] }> = [];
    if (managerial.length > 0) {
      cats.push({
        title: isRtl ? "سمت‌های مدیریتی و سرپرستی" : "Management & Supervisors",
        roles: managerial,
      });
    }
    if (specialists.length > 0) {
      cats.push({
        title: isRtl ? "کارشناسان و مهندسان" : "Specialists & Engineers",
        roles: specialists,
      });
    }
    if (others.length > 0) {
      cats.push({
        title: isRtl ? "تکنسین‌ها و پرسنل عملیاتی" : "Technicians & Operations",
        roles: others,
      });
    }
    return cats;
  }, [currentDeptRoles, isRtl]);

  const currentDeptPersonnel = useMemo(
    () => activeUsers.filter((u) => resolveOrganizationDepartment(u.department).id === currentDeptObj.id),
    [activeUsers, currentDeptObj.id]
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
    () => resolveOrganizationRole(targetPosition, currentDeptObj.nameFa, liveDepartments),
    [targetPosition, currentDeptObj.nameFa, liveDepartments]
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
    return activeUsers.filter(
      (u) =>
        u.id !== assignUser.id &&
        (u.department?.trim().toLowerCase() === deptNorm ||
          u.department?.trim().includes(currentDeptObj.nameFa.trim()) ||
          currentDeptObj.nameFa.trim().includes(u.department?.trim() || "---"))
    );
  }, [assignUser, isTargetManagerial, currentDeptObj.nameFa, activeUsers]);

  const suggestedManager = useMemo(() => {
    if (isTargetManagerial) {
      return "معاونت اجرایی";
    }
    if (primaryDeptManager && primaryDeptManager.id !== assignUser?.id) {
      return formatPersonName(primaryDeptManager.fullNameFa || primaryDeptManager.name, locale);
    }
    return "مدیر دپارتمان";
  }, [isTargetManagerial, primaryDeptManager, assignUser, locale]);

  const directManagerRoleOptions = useMemo(() => {
    const seen = new Set<string>();
    const managerialOpts: Array<{ value: string; label: string; hint: string; searchTerms: string[] }> = [];
    const otherOpts: Array<{ value: string; label: string; hint: string; searchTerms: string[] }> = [];

    for (const dept of liveDepartments) {
      for (const role of dept.roles || []) {
        const val = role.titleFa?.trim();
        if (!val || seen.has(val)) continue;
        seen.add(val);
        const opt = {
          value: val,
          label: isRtl ? role.titleFa : role.titleEn || role.titleFa,
          hint: isRtl ? dept.nameFa : dept.nameEn,
          searchTerms: [role.titleFa, role.titleEn, dept.nameFa, dept.nameEn].filter(Boolean),
        };
        if (
          role.isManagerial ||
          role.level === "executive" ||
          role.level === "management" ||
          role.level === "supervisor"
        ) {
          managerialOpts.push(opt);
        } else {
          otherOpts.push(opt);
        }
      }
    }

    const combined = [...managerialOpts, ...otherOpts];
    if (customManagerName.trim() && !seen.has(customManagerName.trim())) {
      combined.unshift({
        value: customManagerName.trim(),
        label: customManagerName.trim(),
        hint: isRtl ? "مقدار فعلی" : "Current",
        searchTerms: [customManagerName.trim()],
      });
    }
    return combined;
  }, [liveDepartments, isRtl, customManagerName]);

  const handleSelectDepartment = (deptNameOrCode: string) => {
    setTargetDept(deptNameOrCode);
    const deptObj = resolveOrganizationDepartment(deptNameOrCode, liveDepartments);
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

  // Save Assignment
  const handleConfirmAssignment = async () => {
    if (!assignUser) {
      toast.error(isRtl ? "لطفاً ابتدا پرسنل مورد نظر را انتخاب نمایید." : "Please select an employee.");
      return;
    }

    setIsSubmitting(true);
    try {
      const finalManager = customManagerName.trim() || suggestedManager;
      const updatedUser: User = {
        ...assignUser,
        department: currentDeptObj.nameFa,
        jobTitle: targetPosition,
        manager: finalManager,
        directManager: finalManager,
      };

      const res = await fetch(`/api/admin/users/${assignUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          department: updatedUser.department,
          jobTitle: updatedUser.jobTitle,
          manager: updatedUser.manager,
          directManager: updatedUser.directManager,
        }),
      });

      if (!res.ok) {
        throw new Error(isRtl ? "خطا در برقراری ارتباط با سرور" : "Server response failed");
      }

      setUsers((prev) => prev.map((u) => (u.id === assignUser.id ? updatedUser : u)));

      if (autoCascade && isTargetManagerial && affectedSubordinates.length > 0) {
        const managerDisplayName = formatPersonName(assignUser.fullNameFa || assignUser.name, locale);
        const subUpdates = affectedSubordinates.map((sub) =>
          fetch(`/api/admin/users/${sub.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              manager: managerDisplayName,
              directManager: managerDisplayName,
            }),
          }).catch((err) => console.error("Subordinate cascade update failed:", err))
        );
        await Promise.allSettled(subUpdates);

        setUsers((prev) =>
          prev.map((u) => {
            if (affectedSubordinates.some((s) => s.id === u.id)) {
              return { ...u, manager: managerDisplayName, directManager: managerDisplayName };
            }
            return u;
          })
        );
      }

      toast.success(
        isRtl
          ? `انتصاب سازمانی ${formatPersonName(assignUser.fullNameFa || assignUser.name, locale)} به عنوان «${targetPosition}» با موفقیت ذخیره گردید.`
          : `Position "${targetPosition}" assigned successfully.`
      );

      setIsAssignModalOpen(false);
      fetchData();
    } catch (err: any) {
      toast.error(err.message || (isRtl ? "خطا در ذخیره انتصاب سازمانی" : "Failed to save position assignment"));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Remove User from Department & Position
  const handleRemoveUserFromDepartment = async () => {
    if (!assignUser) return;
    const userName = formatPersonName(assignUser.fullNameFa || assignUser.name, locale);
    const confirmMsg = isRtl
      ? `آیا از حذف «${userName}» از دپارتمان «${assignUser.department || targetDept}» اطمینان دارید؟`
      : `Are you sure you want to remove ${userName} from this department?`;

    if (!window.confirm(confirmMsg)) return;

    setIsSubmitting(true);
    try {
      const updatedFields = {
        department: "",
        jobTitle: "",
        manager: "",
        directManager: "",
      };

      const res = await fetch(`/api/admin/users/${assignUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedFields),
      });

      if (!res.ok) {
        throw new Error(isRtl ? "خطا در برقراری ارتباط با سرور" : "Server response failed");
      }

      const clearedUser: User = { ...assignUser, ...updatedFields };
      setUsers((prev) => prev.map((u) => (u.id === assignUser.id ? clearedUser : u)));

      toast.success(
        isRtl
          ? `پرسنل «${userName}» با موفقیت از دپارتمان حذف شد.`
          : `${userName} was successfully removed from department.`
      );

      setIsAssignModalOpen(false);
      fetchData();
    } catch (err: any) {
      toast.error(err.message || (isRtl ? "خطا در حذف پرسنل از دپارتمان" : "Failed to remove staff from department"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1360px] mx-auto w-full space-y-4 animate-in fade-in duration-150">
      {/* ── 1. Document Controlled Metadata Box (شناسنامه مدرک رسمی) ── */}
      <div className="p-4 sm:p-5 rounded-3xl bg-card border-2 border-primary/20 shadow-xs relative overflow-hidden">
        <div className="absolute top-0 end-0 size-48 bg-primary/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Title & Organization Meta */}
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="size-11 sm:size-12 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shrink-0 shadow-sm mt-0.5">
              <Network className="size-6" />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold uppercase tracking-wider text-primary">
                  {ORG_CHART_METADATA.companyNameEn} | {ORG_CHART_METADATA.companyNameFa}
                </span>
                <Badge variant="outline" className="text-[10px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25">
                  <BadgeCheck className="size-3 me-1" />
                  <span>{isRtl ? ORG_CHART_METADATA.controlStatusFa : ORG_CHART_METADATA.controlStatusEn}</span>
                </Badge>
              </div>

              <h1 className="text-base sm:text-xl font-extrabold text-foreground tracking-tight">
                {isRtl ? "چارت سازمانی رسمی شرکت یوروسلات پارس" : "Official Organizational Chart & Architecture"}
              </h1>

              {/* Exact Metadata Grid */}
              <div className="flex items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground flex-wrap font-medium">
                <span className="inline-flex items-center gap-1 font-semibold text-foreground/90">
                  <FileText className="size-3 text-primary" />
                  <span>Doc. No:</span>
                  <span className="text-primary font-bold font-mono">{ORG_CHART_METADATA.documentNo}</span>
                </span>
                <span className="text-border">•</span>
                <span>Code No: <strong className="text-foreground font-mono">{ORG_CHART_METADATA.codeNo}</strong></span>
                <span className="text-border">•</span>
                <span>Rev: <strong className="text-foreground font-mono">{ORG_CHART_METADATA.revision}</strong></span>
                <span className="text-border">•</span>
                <span>Issue Date: <strong className="text-foreground">{ORG_CHART_METADATA.issueDateGregorian}</strong> <span className="opacity-80">({ORG_CHART_METADATA.issueDateJalali})</span></span>
              </div>
            </div>
          </div>

          {/* Action & View Switches */}
          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <div className="flex items-center gap-1 p-0.5 bg-background border border-border/60 rounded-2xl shadow-2xs">
              <Button
                type="button"
                size="xs"
                variant={viewMode === "tree" ? "default" : "ghost"}
                onClick={() => setViewMode("tree")}
                className="h-8 px-3 rounded-xl text-xs font-semibold gap-1.5 cursor-pointer"
              >
                <GitFork className="size-3.5" />
                <span>{isRtl ? "نمودار چارت ۴ سطحی" : "4-Tier Org Chart"}</span>
              </Button>
              <Button
                type="button"
                size="xs"
                variant={viewMode === "live" ? "default" : "ghost"}
                onClick={() => setViewMode("live")}
                className="h-8 px-3 rounded-xl text-xs font-semibold gap-1.5 cursor-pointer"
              >
                <Network className="size-3.5" />
                <span>{isRtl ? "گراف دپارتمان‌ها" : "Live Dept Graph"}</span>
              </Button>
            </div>

            <Button
              type="button"
              size="sm"
              onClick={() => handleOpenAssignModal()}
              className="h-9 px-4 rounded-xl text-xs font-bold bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5 shadow-sm cursor-pointer"
            >
              <UserPlus className="size-3.5" />
              <span>{isRtl ? "انتصاب جایگاه سازمانی" : "Assign Position"}</span>
            </Button>
          </div>
        </div>
      </div>

      {/* ── 2. Filters & Search Control Bar ── */}
      <div className="p-3.5 rounded-2xl bg-card border border-border/50 flex flex-col md:flex-row items-center gap-3">
        <div className="relative w-full md:flex-1">
          <Search className="size-4 absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground/60 pointer-events-none" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isRtl
                ? "جستجو در جایگاه‌های چارت، واحدها، سطوح یا نام پرسنل..."
                : "Search positions, units, tiers or staff..."
            }
            className="ps-9 h-9 bg-background border-border/60 rounded-xl text-xs"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto flex-wrap">
          {/* Department Filter */}
          <Combobox
            options={[
              { value: "all", label: isRtl ? "همه دپارتمان‌های عملیاتی" : "All Departments" },
              ...syncedCorporateDivisions.map((d) => ({
                value: d.id,
                label: `[${d.letter}] ${isRtl ? d.titleFa : d.titleEn}`,
                hint: d.code,
              })),
            ]}
            value={selectedDivisionId}
            onChange={(val) => setSelectedDivisionId(val)}
            allowClear={false}
            size="sm"
            triggerClassName="w-full md:w-60 justify-between h-9 rounded-xl bg-background border-border/60 text-xs"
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
                  ? isRtl ? "بستن همه دپارتمان‌ها" : "Collapse All"
                  : isRtl ? "باز کردن همه دپارتمان‌ها" : "Expand All"}
              </span>
            </Button>
          )}
        </div>
      </div>

      {/* ── 3. Main Workspace Canvas ── */}
      <div className="w-full">
        {/* Main Chart Canvas */}
        <div className="w-full">
          {/* VIEW A: Hierarchical 4-Tier Org Chart Tree */}
          {viewMode === "tree" && (
            <div className="flex flex-col items-center gap-0 w-full">
              {/* ── Tier 1: Chairman of the Board ── */}
              <CorporateTopNode
                node={CHAIRMAN_NODE}
                members={chairmanMembers}
                isRtl={isRtl}
                locale={locale}
                icon={Crown}
                accentClass="border-rose-500/50 bg-rose-500/5"
                badgeClass="bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30"
                tierLabel={isRtl ? "رئیس هیئت مدیره" : "CHAIRMAN OF THE BOARD"}
                reportingNote={isRtl ? "خط گزارش‌دهی مستقیم (Solid Line)" : "Direct Reporting (Solid Line)"}
                onAssign={() =>
                  handleOpenAssignModal({
                    department: "هیئت مدیره",
                    position: "رئیس هیئت مدیره",
                  })
                }
                onSelectUser={(u) =>
                  handleOpenAssignModal({
                    user: u,
                    department: "هیئت مدیره",
                    position: "رئیس هیئت مدیره",
                  })
                }
              />

              {/* Direct Reporting Solid Stem */}
              <div className="w-0.5 h-6 bg-border" />

              {/* ── Tier 1: Managing Director (CEO) + Lateral Advisory / Staff Units ── */}
              <div className="relative flex items-center justify-center w-full">
                <div className="relative z-10">
                  <CorporateTopNode
                    node={CEO_NODE}
                    members={ceoMembers}
                    isRtl={isRtl}
                    locale={locale}
                    icon={ShieldCheck}
                    accentClass="border-slate-500/50 bg-slate-500/5"
                    badgeClass="bg-slate-500/15 text-slate-700 dark:text-slate-200 border-slate-500/30"
                    tierLabel={isRtl ? "مدیر عامل" : "MANAGING DIRECTOR (CEO)"}
                    reportingNote={isRtl ? "گزارش‌دهی مستقیم به رئیس هیئت مدیره" : "Reports to Chairman"}
                    onAssign={() =>
                      handleOpenAssignModal({
                        department: "دفتر مدیر عامل",
                        position: "مدیر عامل",
                      })
                    }
                    onSelectUser={(u) =>
                      handleOpenAssignModal({
                        user: u,
                        department: "دفتر مدیر عامل",
                        position: "مدیر عامل",
                      })
                    }
                  />

                  {/* ── Physical LEFT side of CEO: Head of CEO Office + Auditing Firm + Consultants ── */}
                  {(() => {
                    const leftUnits = ADVISORY_STAFF_UNITS;
                    return (
                      <div
                        dir="ltr"
                        className="hidden lg:flex items-center absolute top-1/2 -translate-y-1/2 right-full z-20 select-none"
                      >
                        <div className="relative flex flex-col justify-between gap-2 py-1">
                          <div className="absolute top-[42px] bottom-[42px] right-0 w-0 border-r-2 border-dashed border-slate-400 dark:border-slate-500" />
                          {leftUnits.map((unit) => {
                            const matched = matchUsersForKeywords(activeUsers, unit.matchKeywords);
                            return (
                              <div key={unit.id} className="relative flex items-center">
                                <div
                                  dir={isRtl ? "rtl" : "ltr"}
                                  onClick={() =>
                                    handleOpenAssignModal({
                                      department: "دفتر مدیر عامل",
                                      position: unit.titleFa,
                                    })
                                  }
                                  className="w-[210px] p-2 rounded-2xl bg-card/95 hover:bg-card border-2 border-slate-300/80 dark:border-slate-700/70 shadow-2xs hover:shadow-md hover:border-primary/60 transition-all duration-200 cursor-pointer flex flex-col justify-between"
                                >
                                  <div>
                                    <div className="flex items-center justify-between gap-1 mb-0.5">
                                      <span className="text-[11px] font-bold text-foreground truncate" title={isRtl ? unit.titleFa : unit.titleEn}>
                                        {isRtl ? unit.titleFa : unit.titleEn}
                                      </span>
                                    </div>
                                    <p className="text-[10px] text-muted-foreground line-clamp-1">
                                      {isRtl ? unit.subtitleFa : unit.subtitleEn}
                                    </p>
                                  </div>
                                  <div className="mt-1.5 pt-1.5 border-t border-border/30 flex items-center justify-between text-[10px]">
                                    {matched.length > 0 ? (
                                      <div
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleOpenAssignModal({
                                            user: matched[0],
                                            department: "دفتر مدیر عامل",
                                            position: unit.titleFa,
                                          });
                                        }}
                                        className="inline-flex items-center gap-1.5 ps-1 pe-2 py-0.5 h-5.5 rounded-full bg-background border border-border/60 hover:border-primary/60 text-[10px] font-semibold text-primary shadow-2xs cursor-pointer transition-all hover:scale-[1.02]"
                                      >
                                        <Avatar className="size-4 rounded-full shrink-0">
                                          {matched[0].avatar && <AvatarImage src={matched[0].avatar} />}
                                          <AvatarFallback className="text-[8px] font-bold text-white uppercase" style={{ backgroundColor: getUserAvatarColor(matched[0]) }}>
                                            {getChartUserInitial(matched[0], isRtl)}
                                          </AvatarFallback>
                                        </Avatar>
                                        <span className="truncate max-w-[125px] font-bold">{formatChartPersonName(matched[0], locale, isRtl)}</span>
                                      </div>
                                    ) : (
                                      <span className="text-muted-foreground/60 italic text-[10px]">{isRtl ? "خالی" : "Vacant"}</span>
                                    )}
                                    <UserPlus className="size-3 text-muted-foreground/40 hover:text-primary transition-colors" />
                                  </div>
                                </div>
                                <div className="w-4 h-0 border-t-2 border-dashed border-slate-400 dark:border-slate-500 shrink-0" />
                              </div>
                            );
                          })}
                        </div>
                        {/* Horizontal stem connecting bus to CEO left edge */}
                        <div className="w-7 h-0 border-t-2 border-dashed border-slate-400 dark:border-slate-500 shrink-0" />
                      </div>
                    );
                  })()}

                  {/* ── Physical RIGHT side of CEO: Executive Deputy (COO) + VP of Engineering & Research ── */}
                  {(() => {
                    const executiveDeputies: OrgPositionNode[] = [
                      COO_NODE,
                      {
                        id: "vp_engineering",
                        titleFa: "معاونت مهندسی و پژوهش",
                        titleEn: "VP of Engineering & Research",
                        subtitleFa: "راهبری مهندسی، طراحی و تحقیق و توسعه",
                        subtitleEn: "Engineering, Design & R&D Leadership",
                        tier: 1,
                        reportingLine: "solid",
                        matchKeywords: [
                          "معاونت مهندسی و پژوهش",
                          "معاون مهندسی و پژوهش",
                          "معاون مهندسی",
                          "vp of engineering",
                          "vp engineering",
                        ],
                      },
                    ];
                    return (
                      <div
                        dir="ltr"
                        className="hidden lg:flex items-center absolute top-1/2 -translate-y-1/2 left-full z-20 select-none"
                      >
                        {/* Horizontal connection stem from CEO right edge */}
                        <div className="w-7 h-0 border-t-2 border-dashed border-slate-400 dark:border-slate-500 shrink-0" />

                        {/* Vertical distributor bus & 2 deputy cards */}
                        <div className="relative flex flex-col justify-between gap-2.5 py-1">
                          <div className="absolute top-[42px] bottom-[42px] left-0 w-0 border-l-2 border-dashed border-slate-400 dark:border-slate-500" />
                          {executiveDeputies.map((unit) => {
                            const matched = matchUsersForKeywords(activeUsers, unit.matchKeywords);
                            return (
                              <div key={unit.id} className="relative flex items-center">
                                <div className="w-4 h-0 border-t-2 border-dashed border-slate-400 dark:border-slate-500 shrink-0" />
                                <div
                                  dir={isRtl ? "rtl" : "ltr"}
                                  onClick={() =>
                                    handleOpenAssignModal({
                                      department: "دفتر مدیر عامل",
                                      position: unit.titleFa,
                                    })
                                  }
                                  className="w-[215px] p-2.5 rounded-2xl bg-card/95 hover:bg-card border-2 border-rose-500/35 dark:border-rose-500/30 shadow-2xs hover:shadow-md hover:border-primary/60 transition-all duration-200 cursor-pointer flex flex-col justify-between"
                                >
                                  <div>
                                    <div className="flex items-center justify-between gap-1 mb-0.5">
                                      <span className="text-[11px] font-bold text-foreground truncate" title={isRtl ? unit.titleFa : unit.titleEn}>
                                        {isRtl ? unit.titleFa : unit.titleEn}
                                      </span>
                                    </div>
                                    <p className="text-[10px] text-muted-foreground line-clamp-1">
                                      {isRtl ? unit.subtitleFa : unit.subtitleEn}
                                    </p>
                                  </div>
                                  <div className="mt-1.5 pt-1.5 border-t border-border/30 flex items-center justify-between text-[10px]">
                                    {matched.length > 0 ? (
                                      <div
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleOpenAssignModal({
                                            user: matched[0],
                                            department: "دفتر مدیر عامل",
                                            position: unit.titleFa,
                                          });
                                        }}
                                        className="inline-flex items-center gap-1.5 ps-1 pe-2 py-0.5 h-5.5 rounded-full bg-background border border-border/60 hover:border-primary/60 text-[10px] font-semibold text-primary shadow-2xs cursor-pointer transition-all hover:scale-[1.02]"
                                      >
                                        <Avatar className="size-4 rounded-full shrink-0">
                                          {matched[0].avatar && <AvatarImage src={matched[0].avatar} />}
                                          <AvatarFallback className="text-[8px] font-bold text-white uppercase" style={{ backgroundColor: getUserAvatarColor(matched[0]) }}>
                                            {getChartUserInitial(matched[0], isRtl)}
                                          </AvatarFallback>
                                        </Avatar>
                                        <span className="truncate max-w-[125px] font-bold">{formatChartPersonName(matched[0], locale, isRtl)}</span>
                                      </div>
                                    ) : (
                                      <span className="text-muted-foreground/60 italic text-[10px]">{isRtl ? "خالی" : "Vacant"}</span>
                                    )}
                                    <UserPlus className="size-3 text-muted-foreground/40 hover:text-primary transition-colors" />
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* Mobile-only Advisory & Executive Deputies block when screen < lg */}
              <div className="flex lg:hidden flex-col items-center py-3 w-full max-w-md px-2">
                <Badge variant="outline" className="text-[9px] font-semibold bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20 mb-2">
                  {isRtl ? "معاونت‌ها و واحدهای ستادی مدیرعامل" : "Deputies & Advisory Units (Connected to CEO)"}
                </Badge>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
                  {[
                    COO_NODE,
                    {
                      id: "vp_engineering",
                      titleFa: "معاونت مهندسی و پژوهش",
                      titleEn: "VP of Engineering & Research",
                      subtitleFa: "راهبری مهندسی، طراحی و تحقیق و توسعه",
                      subtitleEn: "Engineering, Design & R&D Leadership",
                      tier: 1 as OrgTierLevel,
                      matchKeywords: ["معاونت مهندسی و پژوهش", "معاون مهندسی و پژوهش", "vp of engineering"],
                    },
                    ...ADVISORY_STAFF_UNITS,
                  ].map((unit) => {
                    const matched = matchUsersForKeywords(activeUsers, unit.matchKeywords);
                    return (
                      <div
                        key={unit.id}
                        onClick={() =>
                          handleOpenAssignModal({
                            department: "دفتر مدیر عامل",
                            position: unit.titleFa,
                          })
                        }
                        className="p-2.5 rounded-2xl bg-card border-2 border-slate-300/80 dark:border-slate-700/70 shadow-2xs cursor-pointer flex flex-col justify-between"
                      >
                        <div className="flex items-center justify-between gap-1 mb-0.5">
                          <span className="text-[11px] font-bold text-foreground truncate">
                            {isRtl ? unit.titleFa : unit.titleEn}
                          </span>
                        </div>
                        <p className="text-[10px] text-muted-foreground line-clamp-1 mb-1">
                          {isRtl ? unit.subtitleFa : unit.subtitleEn}
                        </p>
                        <div className="pt-1 border-t border-border/30 flex items-center justify-between text-[10px]">
                          {matched.length > 0 ? (
                            <span className="truncate max-w-[120px] font-bold text-primary">
                              {formatChartPersonName(matched[0], locale, isRtl)}
                            </span>
                          ) : (
                            <span className="text-muted-foreground/60 italic">{isRtl ? "خالی" : "Vacant"}</span>
                          )}
                          <UserPlus className="size-3 text-muted-foreground/40" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* ── Horizontal branching bar to direct reports ── */}
              <div className="w-0.5 h-8 bg-border" />
              <div className="w-[95%] h-0.5 bg-border mx-auto" />

              {/* ── Direct Reports Level: 10 Manager Cards (No Scroll, Accordion Hover/Active like Primary Color Picker) ── */}
              <div className="w-full pb-3 pt-1 px-1 sm:px-2">
                {(() => {
                  const directReportDefs: Array<{
                    id: string;
                    divisionId: string;
                    deptNameFa: string;
                    deptNameEn: string;
                    shortFa: string;
                    shortEn: string;
                    titleFa: string;
                    titleEn: string;
                    department: string;
                    position: string;
                    tier: OrgTierLevel;
                    keywords: string[];
                    color: OrgCategoryColor;
                    icon: React.ComponentType<{ className?: string }>;
                  }> = [
                      {
                        id: "dr_fact",
                        divisionId: "plant_operations",
                        deptNameFa: "کارخانه و تولید",
                        deptNameEn: "Factory & Production",
                        shortFa: "کارخانه",
                        shortEn: "FACT",
                        titleFa: "مدیر کارخانه و تولید",
                        titleEn: "Factory & Production Manager",
                        department: "تولید و عملیات کارخانه",
                        position: "مدیر کارخانه",
                        tier: 2,
                        keywords: ["مدیر کارخانه", "factory manager", "مدیر تولید", "production manager", "مدیر کارخانه و تولید"],
                        color: "rose",
                        icon: Factory,
                      },
                      {
                        id: "dr_mkt",
                        divisionId: "market_development",
                        deptNameFa: "توسعه بازار و فروش",
                        deptNameEn: "Market Development",
                        shortFa: "فروش",
                        shortEn: "MKT",
                        titleFa: "مدیر توسعه بازار",
                        titleEn: "Market Dev. Manager",
                        department: "توسعه بازار و فروش",
                        position: "مدیر توسعه بازار و فروش",
                        tier: 2,
                        keywords: ["مدیر توسعه بازار", "market development manager", "مدیر فروش"],
                        color: "teal",
                        icon: Compass,
                      },
                      {
                        id: "dr_eng",
                        divisionId: "engineering",
                        deptNameFa: "مهندسی و طراحی",
                        deptNameEn: "Engineering & Design",
                        shortFa: "مهندسی",
                        shortEn: "ENG",
                        titleFa: "مدیر مهندسی",
                        titleEn: "Engineering Manager",
                        department: "مهندسی و طراحی",
                        position: "مدیر مهندسی",
                        tier: 2,
                        keywords: ["مدیر مهندسی", "engineering manager", "مدیر مهندسی و طراحی"],
                        color: "blue",
                        icon: Cpu,
                      },
                      {
                        id: "dr_rnd",
                        divisionId: "rnd",
                        deptNameFa: "تحقیق و توسعه",
                        deptNameEn: "Research & Development",
                        shortFa: "تحقیق",
                        shortEn: "R&D",
                        titleFa: "مدیر تحقیق و توسعه",
                        titleEn: "R&D Manager",
                        department: "مهندسی و طراحی",
                        position: "مدیر تحقیق و توسعه",
                        tier: 2,
                        keywords: ["مدیر تحقیق و توسعه", "r&d manager", "مدیر پژوهش"],
                        color: "violet",
                        icon: Sparkles,
                      },
                      {
                        id: "dr_com",
                        divisionId: "commercial",
                        deptNameFa: "بازرگانی و تدارکات",
                        deptNameEn: "Commercial & Sourcing",
                        shortFa: "بازرگانی",
                        shortEn: "COM",
                        titleFa: "مدیر بازرگانی",
                        titleEn: "Commercial Manager",
                        department: "تدارکات، ساخت و خرید",
                        position: "مدیر بازرگانی",
                        tier: 2,
                        keywords: ["مدیر بازرگانی", "commercial manager", "مدیر تدارکات"],
                        color: "orange",
                        icon: Briefcase,
                      },
                      {
                        id: "dr_adm",
                        divisionId: "admin_finance",
                        deptNameFa: "اداری و مالی",
                        deptNameEn: "Admin & Finance",
                        shortFa: "اداری",
                        shortEn: "ADM",
                        titleFa: "مدیر اداری و مالی",
                        titleEn: "Admin & Finance Manager",
                        department: "مالی و اداری",
                        position: "مدیر اداری و مالی",
                        tier: 2,
                        keywords: ["مدیر اداری و مالی", "admin & finance manager", "مدیر مالی"],
                        color: "slate",
                        icon: Building2,
                      },
                      {
                        id: "dr_pco",
                        divisionId: "planning_control",
                        deptNameFa: "برنامه‌ریزی و کنترل پروژه",
                        deptNameEn: "Project Planning",
                        shortFa: "برنامه‌ریزی",
                        shortEn: "PCO",
                        titleFa: "مدیر برنامه‌ریزی و کنترل پروژه",
                        titleEn: "Planning & Control Manager",
                        department: "برنامه‌ریزی و کنترل پروژه",
                        position: "مدیر برنامه‌ریزی و کنترل پروژه",
                        tier: 2,
                        keywords: ["مدیر برنامه‌ریزی و کنترل پروژه", "مدیر برنامه ریزی", "planning manager"],
                        color: "yellow",
                        icon: Layers,
                      },
                      {
                        id: "dr_hse",
                        divisionId: "hse",
                        deptNameFa: "ایمنی و بهداشت",
                        deptNameEn: "Health & Safety (HSE)",
                        shortFa: "ایمنی",
                        shortEn: "HSE",
                        titleFa: "سرپرست ایمنی و بهداشت",
                        titleEn: "HSE Supervisor",
                        department: "ایمنی، بهداشت و محیط زیست",
                        position: "سرپرست ایمنی، بهداشت و محیط زیست",
                        tier: 2,
                        keywords: ["سرپرست ایمنی", "hse supervisor", "سرپرست ایمنی و بهداشت"],
                        color: "emerald",
                        icon: HardHat,
                      },
                      {
                        id: "dr_qa",
                        divisionId: "quality_assurance",
                        deptNameFa: "تضمین کیفیت",
                        deptNameEn: "Quality Assurance (QA)",
                        shortFa: "تضمین",
                        shortEn: "QA",
                        titleFa: "سرپرست تضمین کیفیت",
                        titleEn: "QA Supervisor",
                        department: "تضمین کیفیت",
                        position: "سرپرست تضمین کیفیت",
                        tier: 2,
                        keywords: ["سرپرست تضمین کیفیت", "qa supervisor", "تضمین کیفیت"],
                        color: "indigo",
                        icon: ShieldCheck,
                      },
                      {
                        id: "dr_qc",
                        divisionId: "quality_control",
                        deptNameFa: "کنترل کیفیت",
                        deptNameEn: "Quality Control (QC)",
                        shortFa: "کیفیت",
                        shortEn: "QC",
                        titleFa: "سرپرست کنترل کیفیت",
                        titleEn: "QC Supervisor",
                        department: "کنترل کیفیت کارخانه",
                        position: "سرپرست کنترل کیفیت",
                        tier: 2,
                        keywords: ["سرپرست کنترل کیفیت", "qc supervisor", "کنترل کیفیت"],
                        color: "cyan",
                        icon: FileSearch,
                      },
                    ];

                  return (
                    <>
                      {/* Desktop & Tablet: Scroll-free Accordion Flex Strip (exact Primary Color Picker animation) */}
                      <div className="hidden md:flex items-stretch w-full gap-1.5 px-1">
                        {directReportDefs.map((dr) => {
                          const matched = matchUsersForKeywords(activeUsers, dr.keywords);
                          const colorStyle = DIVISION_COLOR_STYLES[dr.color];
                          const tStyle = getTierStyle(dr.tier);
                          const isSelected = selectedDivisionId === dr.divisionId && !viewAllDepts;
                          const IconComp = dr.icon;

                          return (
                            <motion.div
                              key={dr.id}
                              initial="initial"
                              animate={isSelected ? "active" : "animate"}
                              whileHover="hover"
                              variants={{
                                initial: { flex: 1 },
                                animate: { flex: 1 },
                                active: { flex: 3.5 },
                                hover: { flex: 4 },
                              }}
                              transition={{ duration: 0.3, ease: "easeOut" }}
                              onClick={() => {
                                setSelectedDivisionId(dr.divisionId);
                                setViewAllDepts(false);
                              }}
                              className="group flex flex-col items-center min-w-0 cursor-pointer select-none"
                            >
                              {/* Stem line from horizontal bar */}
                              <div
                                className={cn(
                                  "w-0.5 h-4 transition-colors duration-200",
                                  isSelected ? colorStyle.accent : "bg-border group-hover:bg-primary/50"
                                )}
                              />

                              {/* Card */}
                              <div
                                className={cn(
                                  "w-full h-[156px] rounded-2xl border-2 relative overflow-hidden transition-colors duration-200 flex flex-col justify-center",
                                  colorStyle.border,
                                  isSelected
                                    ? cn(colorStyle.bg, "shadow-sm")
                                    : cn("bg-card/85 hover:bg-card", colorStyle.bg)
                                )}
                              >
                                {/* Top color accent strip */}
                                <div className={cn("absolute top-0 inset-x-0 h-1", colorStyle.accent, !isSelected && "opacity-65 group-hover:opacity-100 transition-opacity")} />

                                {/* Active Check Indicator (matches Primary Color Picker) */}
                                {isSelected && (
                                  <div className="absolute top-2 end-2 size-4 rounded-full bg-background/90 border border-border/60 flex items-center justify-center shadow-xs z-20">
                                    <Check className={cn("size-2.5", colorStyle.text)} />
                                  </div>
                                )}

                                {/* Collapsed minimal indicator: Icon + Short Name (visible when NOT active and NOT hovered) */}
                                {!isSelected && (
                                  <motion.div
                                    variants={{
                                      initial: { opacity: 1 },
                                      animate: { opacity: 1 },
                                      hover: { opacity: 0, transition: { duration: 0.12 } },
                                    }}
                                    className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none gap-2 px-1"
                                  >
                                    <div className={cn("size-8 rounded-xl border flex items-center justify-center", colorStyle.badge)}>
                                      <IconComp className="size-4" />
                                    </div>
                                    <span className="text-[11px] font-medium text-foreground/80 truncate max-w-full px-1">
                                      {isRtl ? dr.shortFa : dr.shortEn}
                                    </span>
                                  </motion.div>
                                )}

                                {/* Full Card Information (visible ONLY when Active or Hovered Preview) */}
                                <motion.div
                                  variants={{
                                    initial: { opacity: 0 },
                                    animate: { opacity: 0 },
                                    active: { opacity: 1, transition: { delay: 0.08, duration: 0.2 } },
                                    hover: { opacity: 1, transition: { delay: 0.1, duration: 0.2 } },
                                  }}
                                  className="w-full h-full p-3 pt-3.5 flex flex-col justify-between text-center overflow-hidden"
                                >
                                  {/* Top: Department Name */}
                                  <div className="w-full pb-1.5 border-b border-border/40">
                                    <span
                                      className="text-[11px] font-medium text-muted-foreground truncate block whitespace-nowrap"
                                      title={isRtl ? dr.deptNameFa : dr.deptNameEn}
                                    >
                                      {isRtl ? dr.deptNameFa : dr.deptNameEn}
                                    </span>
                                  </div>

                                  {/* Center: Role Title */}
                                  <div className="flex flex-col items-center gap-1.5 my-auto px-1">
                                    <span className="text-xs sm:text-[13px] font-medium text-foreground leading-snug line-clamp-2">
                                      {isRtl ? dr.titleFa : dr.titleEn}
                                    </span>
                                  </div>

                                  {/* Bottom: Assigned person or Vacant */}
                                  <div className="pt-1.5 border-t border-border/40 w-full flex justify-center items-center">
                                    {matched.length > 0 ? (
                                      <div
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleOpenAssignModal({
                                            user: matched[0],
                                            department: dr.department,
                                            position: dr.position,
                                          });
                                        }}
                                        className="inline-flex items-center gap-1.5 ps-1 pe-2 py-0.5 h-6 rounded-full bg-background border border-border/60 hover:border-primary/60 text-[11px] font-medium text-primary shadow-2xs cursor-pointer transition-all hover:scale-[1.02]"
                                        title={isRtl ? `ویرایش انتصاب ${formatChartPersonName(matched[0], locale, isRtl)}` : `Edit assignment for ${formatChartPersonName(matched[0], locale, isRtl)}`}
                                      >
                                        <Avatar className="size-4 rounded-full shrink-0">
                                          {matched[0].avatar && <AvatarImage src={matched[0].avatar} />}
                                          <AvatarFallback
                                            className="text-[8px] font-medium text-white uppercase"
                                            style={{ backgroundColor: getUserAvatarColor(matched[0]) }}
                                          >
                                            {getChartUserInitial(matched[0], isRtl)}
                                          </AvatarFallback>
                                        </Avatar>
                                        <span className="truncate max-w-[120px] font-medium whitespace-nowrap">
                                          {formatChartPersonName(matched[0], locale, isRtl)}
                                        </span>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleOpenAssignModal({
                                            department: dr.department,
                                            position: dr.position,
                                          });
                                        }}
                                        className="text-[11px] font-normal text-muted-foreground/70 hover:text-primary inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
                                      >
                                        <UserPlus className="size-3" />
                                        <span>{isRtl ? "جایگاه خالی" : "Vacant"}</span>
                                      </button>
                                    )}
                                  </div>
                                </motion.div>
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>

                      {/* Mobile (< md): Clean 2-column grid without horizontal scroll */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:hidden gap-2 px-1">
                        {directReportDefs.map((dr) => {
                          const matched = matchUsersForKeywords(activeUsers, dr.keywords);
                          const colorStyle = DIVISION_COLOR_STYLES[dr.color];
                          const isSelected = selectedDivisionId === dr.divisionId && !viewAllDepts;
                          const IconComp = dr.icon;

                          return (
                            <div
                              key={dr.id}
                              onClick={() => {
                                setSelectedDivisionId(dr.divisionId);
                                setViewAllDepts(false);
                              }}
                              className={cn(
                                "p-2.5 rounded-2xl border-2 cursor-pointer flex flex-col justify-between items-center text-center relative transition-all",
                                colorStyle.border,
                                isSelected ? cn(colorStyle.bg, "shadow-sm") : "bg-card opacity-85"
                              )}
                            >
                              {!isSelected ? (
                                <div className="flex flex-col items-center gap-1.5 py-1">
                                  <div className={cn("size-7 rounded-lg border flex items-center justify-center", colorStyle.badge)}>
                                    <IconComp className="size-3.5" />
                                  </div>
                                  <span className="text-[11px] font-medium text-foreground/80 truncate">
                                    {isRtl ? dr.shortFa : dr.shortEn}
                                  </span>
                                </div>
                              ) : (
                                <>
                                  <span className="text-[11px] font-medium text-muted-foreground truncate max-w-full">
                                    {isRtl ? dr.deptNameFa : dr.deptNameEn}
                                  </span>
                                  <span className="text-xs font-medium text-foreground leading-snug mt-1">
                                    {isRtl ? dr.titleFa : dr.titleEn}
                                  </span>
                                  <div className="mt-1.5 pt-1 border-t border-border/30 w-full text-[11px] font-medium text-primary truncate">
                                    {matched.length > 0
                                      ? formatChartPersonName(matched[0], locale, isRtl)
                                      : isRtl ? "جایگاه خالی" : "Vacant"}
                                  </div>
                                </>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </>
                  );
                })()}
              </div>

              {/* Stem leading to detailed view below */}
              <div className="w-0.5 h-6 bg-border" />

              {/* ── Sub-units & Personnel Details View for Selected Department ── */}
              <div className="w-full max-w-6xl mx-auto space-y-3 mt-1">
                {/* Header with Switch between focused view and view-all */}
                <div className="flex items-center justify-between gap-2 px-1 flex-wrap">
                  <div className="flex items-center gap-2">
                    <div className="size-2 rounded-full bg-primary animate-pulse" />
                    <span className="text-xs font-bold text-foreground">
                      {isRtl ? "جزئیات دپارتمان، زیربخش‌ها و پرسنل:" : "Department Sub-units & Personnel Details:"}
                    </span>
                    {!viewAllDepts && activeDivision && (
                      <Badge variant="outline" className={cn("text-[10px] font-bold px-2 py-0.5", DIVISION_COLOR_STYLES[activeDivision.color]?.badge)}>
                        {isRtl ? activeDivision.titleFa : activeDivision.titleEn} ({activeDivision.code})
                      </Badge>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="xs"
                      variant={!viewAllDepts ? "default" : "outline"}
                      onClick={() => setViewAllDepts(false)}
                      className="h-7 px-2.5 text-[10px] font-semibold rounded-lg cursor-pointer"
                    >
                      <span>{isRtl ? "دپارتمان انتخاب‌شده" : "Selected Unit"}</span>
                    </Button>
                    <Button
                      type="button"
                      size="xs"
                      variant={viewAllDepts ? "default" : "outline"}
                      onClick={() => setViewAllDepts(true)}
                      className="h-7 px-2.5 text-[10px] font-semibold rounded-lg cursor-pointer"
                    >
                      <span>{isRtl ? "نمایش همه دپارتمان‌ها" : "View All"}</span>
                    </Button>
                  </div>
                </div>

                {/* Content View: Focused single department or all departments */}
                {!viewAllDepts ? (
                  activeDivision && (
                    <div className="w-full">
                      <DepartmentTreeCard
                        key={activeDivision.id}
                        division={activeDivision}
                        users={activeUsers}
                        isRtl={isRtl}
                        locale={locale}
                        isExpanded={true}
                        alwaysExpanded={true}
                        onToggle={() => { }}
                        onAssignPosition={(pos) =>
                          handleOpenAssignModal({
                            department: activeDivision.departmentNameFa,
                            position: pos.titleFa,
                          })
                        }
                        onSelectUser={(u, pos) =>
                          handleOpenAssignModal({
                            user: u,
                            department: activeDivision.departmentNameFa,
                            position: pos?.titleFa || u.jobTitle,
                          })
                        }
                      />
                    </div>
                  )
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-stretch w-full">
                    {filteredCorporateDivisions.map((div) => (
                      <DepartmentTreeCard
                        key={div.id}
                        division={div}
                        users={activeUsers}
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
                        onSelectUser={(u, pos) =>
                          handleOpenAssignModal({
                            user: u,
                            department: div.departmentNameFa,
                            position: pos?.titleFa || u.jobTitle,
                          })
                        }
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* VIEW B: Live Source Department & Role Registry Studio */}
          {viewMode === "live" && (
            <div className="flex flex-col gap-4 animate-in fade-in duration-150">
              {/* Studio Header Card */}
              <div className="p-4 sm:p-5 rounded-3xl bg-card border border-border/60 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="size-10 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0 mt-0.5">
                    <FolderPlus className="size-5" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className="text-[10px] font-bold bg-primary/10 text-primary border-primary/25 tracking-wide">
                        SINGLE SOURCE OF TRUTH
                      </Badge>
                      <h2 className="text-sm sm:text-base font-bold text-foreground">
                        {isRtl ? "رجیستری رسمی دپارتمان‌ها و نقش‌های سازمانی" : "Corporate Departments & Roles Studio"}
                      </h2>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {isRtl
                        ? "تنها منبع و سورس رسمی نقش‌های سازمانی یورو اسلات پارس. کلیه فرم‌های تخصیص نقش و کومبوبوکس‌های سیستم مستقیماً از این جدول تغذیه می‌شوند."
                        : "Single source of truth for all corporate roles and departments. All dropdowns and comboboxes in the system are dynamically fed from here."}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap shrink-0">
                  <div className="px-3 py-1.5 rounded-2xl bg-muted/30 border border-border/40 text-xs font-medium fa-num text-muted-foreground">
                    <span className="font-bold text-foreground">{liveDepartments.length}</span> {isRtl ? "دپارتمان" : "Depts"} •{" "}
                    <span className="font-bold text-foreground">{liveRoles.length}</span> {isRtl ? "سمت سازمانی" : "Roles"}
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleOpenAddDeptModal}
                    className="h-9 px-4 rounded-xl text-xs font-bold bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5 shadow-sm cursor-pointer"
                  >
                    <Plus className="size-4" />
                    <span>{isRtl ? "افزودن بخش / دپارتمان جدید" : "Add New Department"}</span>
                  </Button>
                </div>
              </div>

              {/* Search & Filter Bar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 rounded-2xl bg-card border border-border/50 shadow-2xs">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute start-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    value={registrySearch}
                    onChange={(e) => setRegistrySearch(e.target.value)}
                    placeholder={isRtl ? "جستجوی زنده در عناوین سمت‌ها، کدهای دپارتمان یا نام‌ها..." : "Search roles, titles, or department codes..."}
                    className="h-9 ps-9 text-xs bg-background/80 rounded-xl border-border/60"
                  />
                  {registrySearch && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => setRegistrySearch("")}
                      className="absolute end-2 top-1/2 -translate-y-1/2 size-5 text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <X className="size-3.5" />
                    </Button>
                  )}
                </div>

                {/* Department Filter Combobox */}
                <div className="w-full sm:w-72 shrink-0">
                  <Combobox
                    options={[
                      {
                        value: "all",
                        label: isRtl ? "همه بخش‌ها و دپارتمان‌ها" : "All Departments",
                        hint: `${liveDepartments.length} ${isRtl ? "بخش" : "depts"}`,
                      },
                      ...liveDepartments.map((dept) => ({
                        value: dept.id,
                        label: isRtl ? `${dept.code} - ${dept.nameFa}` : `${dept.code} - ${dept.nameEn}`,
                        hint: `${dept.roles?.length || 0} ${isRtl ? "سمت" : "roles"}`,
                      })),
                    ]}
                    value={selectedLiveDeptId}
                    onChange={(val) => setSelectedLiveDeptId(val || "all")}
                    allowClear={false}
                    size="sm"
                    placeholder={isRtl ? "انتخاب دپارتمان..." : "Select department..."}
                    searchPlaceholder={isRtl ? "جستجوی دپارتمان..." : "Search department..."}
                    triggerClassName="w-full h-9 rounded-xl bg-background/80 border-border/60 text-xs font-semibold justify-between"
                  />
                </div>
              </div>

              {/* Side-by-Side Animated Department Accordion Strip + Active Department Details */}
              {(() => {
                const filteredLiveDepts = liveDepartments.filter((dept) => {
                  if (registrySearch.trim()) {
                    const q = registrySearch.trim().toLowerCase();
                    const matchesDept =
                      dept.nameFa.toLowerCase().includes(q) ||
                      dept.nameEn.toLowerCase().includes(q) ||
                      dept.code.toLowerCase().includes(q);
                    const matchesRole = dept.roles?.some(
                      (r) => r.titleFa.toLowerCase().includes(q) || r.titleEn.toLowerCase().includes(q)
                    );
                    if (!matchesDept && !matchesRole) return false;
                  }
                  return true;
                });

                const activeLiveDept =
                  filteredLiveDepts.find((d) => d.id === selectedLiveDeptId) || filteredLiveDepts[0] || null;

                const getLiveDeptIcon = (deptId: string): React.ComponentType<{ className?: string }> => {
                  switch (deptId) {
                    case "shareholders": return Scale;
                    case "executive_board": return Crown;
                    case "ceo_office": return ShieldCheck;
                    case "engineering": return Cpu;
                    case "project_control": return Layers;
                    case "admin_hr": return Users;
                    case "finance": return Building2;
                    case "commercial": return Briefcase;
                    case "production": return Factory;
                    case "factory_eng": return Wrench;
                    case "warehouse": return FolderTree;
                    case "maintenance": return SlidersHorizontal;
                    case "qc": return FileSearch;
                    case "qa": return ShieldCheck;
                    case "hse": return HardHat;
                    case "sales": return Compass;
                    case "it": return Network;
                    default: return Sparkles;
                  }
                };

                if (filteredLiveDepts.length === 0) {
                  return (
                    <div className="p-10 rounded-3xl bg-card border border-border/60 text-center text-xs text-muted-foreground">
                      {isRtl ? "دپارتمانی مطابق جستجو یافت نشد." : "No departments match your search."}
                    </div>
                  );
                }

                return (
                  <div className="flex flex-col gap-4">
                    {/* Desktop & Tablet: Scroll-free Accordion Flex Strip */}
                    <div className="hidden md:flex items-stretch w-full gap-1.5 px-0.5">
                      {filteredLiveDepts.map((dept) => {
                        const isSelected = selectedLiveDeptId !== "all" && activeLiveDept?.id === dept.id;
                        const IconComp = getLiveDeptIcon(dept.id);
                        const rolesCount = dept.roles?.length || 0;
                        const mgrCount = (dept.roles || []).filter(
                          (r) => r.isManagerial || r.level === "executive" || r.level === "management" || r.level === "supervisor"
                        ).length;

                        return (
                          <motion.div
                            key={dept.id}
                            initial="initial"
                            animate={isSelected ? "active" : "animate"}
                            whileHover="hover"
                            variants={{
                              initial: { flex: 1 },
                              animate: { flex: 1 },
                              active: { flex: 3.5 },
                              hover: { flex: 4 },
                            }}
                            transition={{ duration: 0.3, ease: "easeOut" }}
                            onClick={() => setSelectedLiveDeptId(dept.id)}
                            className={cn(
                              "group h-[138px] rounded-2xl border-2 relative overflow-hidden cursor-pointer select-none transition-colors duration-200 flex flex-col justify-center",
                              isSelected
                                ? "border-primary/60 bg-primary/5 shadow-sm"
                                : "border-border/60 bg-card/85 hover:bg-card hover:border-primary/40"
                            )}
                          >
                            {/* Top accent strip */}
                            <div
                              className={cn(
                                "absolute top-0 inset-x-0 h-1 transition-opacity",
                                isSelected ? "bg-primary opacity-100" : "bg-primary/40 opacity-50 group-hover:opacity-100"
                              )}
                            />

                            {/* Active Check Indicator */}
                            {isSelected && (
                              <div className="absolute top-2 end-2 size-4 rounded-full bg-background/90 border border-border/60 flex items-center justify-center shadow-xs z-20">
                                <Check className="size-2.5 text-primary" />
                              </div>
                            )}

                            {/* Collapsed minimal state: Icon + Code */}
                            {!isSelected && (
                              <motion.div
                                variants={{
                                  initial: { opacity: 1 },
                                  animate: { opacity: 1 },
                                  hover: { opacity: 0, transition: { duration: 0.12 } },
                                }}
                                className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none gap-1.5 px-1"
                              >
                                <div className={cn("size-8 rounded-xl border flex items-center justify-center", dept.badgeClass)}>
                                  <IconComp className="size-4" />
                                </div>
                                <span className="text-[11px] font-medium text-foreground/80 truncate max-w-full px-1 font-mono">
                                  {dept.code}
                                </span>
                              </motion.div>
                            )}

                            {/* Expanded Active / Hovered Preview Details */}
                            <motion.div
                              variants={{
                                initial: { opacity: 0 },
                                animate: { opacity: 0 },
                                active: { opacity: 1, transition: { delay: 0.08, duration: 0.2 } },
                                hover: { opacity: 1, transition: { delay: 0.1, duration: 0.2 } },
                              }}
                              className="w-full h-full p-3 pt-3.5 flex flex-col justify-between text-center overflow-hidden"
                            >
                              <div className="w-full pb-1.5 border-b border-border/40 flex items-center justify-center gap-1.5">
                                <Badge variant="outline" className={cn("text-[9px] font-medium px-1.5 py-0 h-4 rounded-full shrink-0", dept.badgeClass)}>
                                  {dept.code}
                                </Badge>
                              </div>

                              <div className="flex flex-col items-center gap-1 my-auto px-1">
                                <span className="text-xs sm:text-[13px] font-medium text-foreground leading-snug line-clamp-2">
                                  {isRtl ? dept.nameFa : dept.nameEn}
                                </span>
                              </div>

                              <div className="pt-1.5 border-t border-border/40 w-full flex justify-center items-center gap-2 text-[11px] font-medium text-muted-foreground fa-num whitespace-nowrap">
                                <span>{rolesCount} {isRtl ? "سمت" : "roles"}</span>
                                {mgrCount > 0 && (
                                  <>
                                    <span className="text-border">•</span>
                                    <span className="text-primary">{mgrCount} {isRtl ? "مدیریتی" : "lead"}</span>
                                  </>
                                )}
                              </div>
                            </motion.div>
                          </motion.div>
                        );
                      })}
                    </div>

                    {/* Mobile (< md): Clean Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:hidden gap-2">
                      {filteredLiveDepts.map((dept) => {
                        const isSelected = selectedLiveDeptId !== "all" && activeLiveDept?.id === dept.id;
                        const IconComp = getLiveDeptIcon(dept.id);
                        return (
                          <div
                            key={dept.id}
                            onClick={() => setSelectedLiveDeptId(dept.id)}
                            className={cn(
                              "p-2.5 rounded-2xl border-2 cursor-pointer flex flex-col items-center justify-center text-center gap-1.5 transition-all",
                              isSelected ? "border-primary/60 bg-primary/5 shadow-sm" : "border-border/60 bg-card opacity-85"
                            )}
                          >
                            <div className={cn("size-7 rounded-lg border flex items-center justify-center", dept.badgeClass)}>
                              <IconComp className="size-3.5" />
                            </div>
                            <span className="text-[11px] font-medium text-foreground truncate max-w-full">
                              {isRtl ? dept.nameFa : dept.nameEn}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Active Department Full Details Card(s) */}
                    {selectedLiveDeptId === "all" ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4 items-stretch animate-in fade-in duration-150">
                        {filteredLiveDepts.map((dept) => (
                          <CorporateDepartmentRegistryCard
                            key={dept.id}
                            dept={dept}
                            isRtl={isRtl}
                            locale={locale}
                            searchFilter={registrySearch}
                            onEditDept={handleOpenEditDeptModal}
                            onDeleteDept={(d) => handleOpenDeleteModal({ type: "department", deptId: d.id, title: isRtl ? d.nameFa : d.nameEn })}
                            onAddRole={(d, parentRoleId) => handleOpenAddRoleModal(d.id, parentRoleId)}
                            onEditRole={(deptId, role) => handleOpenEditRoleModal(deptId, role)}
                            onDeleteRole={(deptId, role) => handleOpenDeleteModal({ type: "role", deptId, roleId: role.id, title: isRtl ? role.titleFa : role.titleEn })}
                            onMoveRole={handleMoveRoleParent}
                          />
                        ))}
                      </div>
                    ) : activeLiveDept ? (
                      <div className="animate-in fade-in duration-150">
                        <CorporateDepartmentRegistryCard
                          key={activeLiveDept.id}
                          dept={activeLiveDept}
                          isRtl={isRtl}
                          locale={locale}
                          searchFilter={registrySearch}
                          onEditDept={handleOpenEditDeptModal}
                          onDeleteDept={(d) => handleOpenDeleteModal({ type: "department", deptId: d.id, title: isRtl ? d.nameFa : d.nameEn })}
                          onAddRole={(d, parentRoleId) => handleOpenAddRoleModal(d.id, parentRoleId)}
                          onEditRole={(deptId, role) => handleOpenEditRoleModal(deptId, role)}
                          onDeleteRole={(deptId, role) => handleOpenDeleteModal({ type: "role", deptId, roleId: role.id, title: isRtl ? role.titleFa : role.titleEn })}
                          onMoveRole={handleMoveRoleParent}
                        />
                      </div>
                    ) : null}
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      </div>

      {/* ── 5. Corporate Position Assignment Modal ── */}
      <Dialog open={isAssignModalOpen} onOpenChange={setIsAssignModalOpen}>
        <DialogContent
          dir={isRtl ? "rtl" : "ltr"}
          className="w-[96vw] max-w-6xl xl:max-w-7xl p-0 gap-0 rounded-3xl border border-border/60 bg-card shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        >
          {/* Header */}
          <DialogHeader className="m-0 p-5 pb-3 border-b border-border/40 bg-muted/10 shrink-0">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
                <UserPlus className="size-5" />
              </div>
              <div className="min-w-0">
                <DialogTitle className="text-base sm:text-lg font-bold text-foreground">
                  {isRtl ? "انتصاب جایگاه سازمانی و تیم" : "Corporate Position & Team Assignment"}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5 font-normal">
                  {isRtl
                    ? "تعیین دپارتمان، نقش رسمی در چارت و مدیر مستقیم (مستقل از دسترسی سیستمی)"
                    : "Assign official corporate department, hierarchy position and direct manager"}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar">
            {/* 1. Select User & Department Bar */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-muted/20 border border-border/40">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-foreground">{isRtl ? "پرسنل مورد نظر (شاغلین فعال)" : "Personnel / Employee (Active)"}</Label>
                <Combobox
                  options={activeUsers.map((u) => {
                    const disp = formatChartPersonName(u, locale, isRtl);
                    return {
                      value: u.id,
                      label: `${disp} ${u.employeeId ? `(${u.employeeId})` : ""}`,
                      hint: u.department || u.jobTitle || "",
                    };
                  })}
                  value={assignUser?.id || ""}
                  onChange={(val) => {
                    const found = activeUsers.find((u) => u.id === val);
                    if (found) {
                      setAssignUser(found);
                      if (!targetDept && found.department) {
                        setTargetDept(found.department);
                      }
                      if (!targetPosition && found.jobTitle) {
                        setTargetPosition(found.jobTitle);
                      }
                      setCustomManagerName(found.manager || found.directManager || "");
                    } else {
                      setAssignUser(null);
                    }
                  }}
                  allowClear={true}
                  size="sm"
                  placeholder={isRtl ? "انتخاب پرسنل..." : "Select personnel..."}
                  searchPlaceholder={isRtl ? "جستجوی پرسنل..." : "Search personnel..."}
                  triggerClassName="w-full justify-between h-9 rounded-xl bg-background border-border/60 text-xs font-medium"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-foreground">{isRtl ? "دپارتمان سازمانی" : "Corporate Department"}</Label>
                <Combobox
                  options={getOrganizationDepartmentOptions(isRtl, liveDepartments)}
                  value={targetDept}
                  onChange={(val) => handleSelectDepartment(val || "")}
                  allowClear={true}
                  size="sm"
                  placeholder={isRtl ? "انتخاب دپارتمان..." : "Select department..."}
                  searchPlaceholder={isRtl ? "جستجوی دپارتمان..." : "Search department..."}
                  triggerClassName="w-full justify-between h-9 rounded-xl bg-background border-border/60 text-xs font-medium"
                />
              </div>
            </div>

            {/* 2. Categorized Roles of Selected Department */}
            <div className="space-y-2.5">
              <span className="text-xs font-bold text-foreground block">
                {isRtl ? `نقش‌های سازمانی ${currentDeptObj.nameFa}:` : `Roles in ${currentDeptObj.nameEn}:`}
              </span>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {roleCategories.map((cat, idx) => (
                  <div key={idx} className="p-3.5 rounded-2xl bg-muted/15 border border-border/40 flex flex-col gap-2">
                    <span className="text-xs font-bold text-primary block border-b border-border/30 pb-1.5">
                      {cat.title} <span className="font-normal text-muted-foreground text-[11px]">({cat.roles.length})</span>
                    </span>
                    <div className="space-y-1.5 max-h-56 overflow-y-auto custom-scrollbar">
                      {cat.roles.map((role) => {
                        const isSelected = targetPosition === role.titleFa;
                        return (
                          <div
                            key={role.id}
                            onClick={() => handleSelectRoleInRoster(role)}
                            className={cn(
                              "px-3 py-2 rounded-xl border text-xs transition-all cursor-pointer flex items-center justify-between",
                              isSelected
                                ? "bg-primary text-primary-foreground border-primary shadow-xs font-semibold"
                                : "bg-background/80 hover:bg-muted border-border/30 text-foreground font-medium"
                            )}
                          >
                            <span className="truncate">{isRtl ? role.titleFa : role.titleEn}</span>
                            {isSelected && <CheckCircle2 className="size-3.5 shrink-0" />}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 3. Direct Manager & Auto Cascade Option */}
            <div className="p-3.5 rounded-2xl bg-muted/20 border border-border/40 space-y-2.5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-foreground">{isRtl ? "مدیر مستقیم (پیشنهادی)" : "Direct Manager"}</Label>
                  <Combobox
                    options={directManagerRoleOptions}
                    value={customManagerName}
                    onChange={(val) => setCustomManagerName(val || "")}
                    allowClear={true}
                    size="sm"
                    placeholder={suggestedManager}
                    searchPlaceholder={isRtl ? "جستجوی نقش سازمانی..." : "Search corporate role..."}
                    triggerClassName="w-full justify-between h-9 rounded-xl bg-background border-border/60 text-xs font-medium"
                  />
                </div>

                <div className="flex flex-col gap-1 pt-1 md:pt-4">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="auto-cascade"
                      checked={autoCascade}
                      onCheckedChange={(c) => setAutoCascade(Boolean(c))}
                    />
                    <Label htmlFor="auto-cascade" className="text-xs font-medium cursor-pointer text-foreground/90 select-none">
                      {isRtl
                        ? "بروزرسانی خودکار مدیر مستقیم برای پرسنل زیرمجموعه این دپارتمان"
                        : "Auto-update direct manager for department subordinates"}
                    </Label>
                  </div>
                  {isTargetManagerial && affectedSubordinates.length > 0 && (
                    <p className="text-[11px] text-muted-foreground font-normal ps-6">
                      {isRtl
                        ? `این انتصاب بر ${affectedSubordinates.length} نفر از پرسنل زیرمجموعه اثرگذار است.`
                        : `This assignment impacts ${affectedSubordinates.length} subordinate staff.`}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <DialogFooter className="m-0 p-4 border-t border-border/40 bg-muted/15 flex flex-row items-center justify-between gap-3 rounded-b-3xl">
            <div className="flex items-center gap-3">
              <span className="text-xs text-muted-foreground font-mono">
                {currentDeptPersonnel.length} {isRtl ? "پرسنل" : "staff"} • {currentDeptRoles.length} {isRtl ? "نقش" : "roles"}
              </span>

              {assignUser && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isSubmitting}
                  onClick={handleRemoveUserFromDepartment}
                  className="rounded-xl text-xs px-3 h-8.5 cursor-pointer border-rose-500/40 text-rose-600 hover:bg-rose-500/10 hover:text-rose-700 font-semibold gap-1.5"
                >
                  <UserMinus className="size-3.5" />
                  <span>{isRtl ? "حذف فرد از دپارتمان" : "Remove from Department"}</span>
                </Button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsAssignModalOpen(false)}
                className="rounded-xl text-xs px-4 h-8.5 cursor-pointer hover:bg-muted font-semibold"
              >
                {isRtl ? "انصراف" : "Cancel"}
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={isSubmitting || !assignUser}
                onClick={handleConfirmAssignment}
                className="h-8.5 rounded-xl text-xs font-bold bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5 shadow-sm cursor-pointer px-4"
              >
                {isSubmitting ? (
                  <RefreshCw className="size-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="size-3.5" />
                )}
                <span>{isSubmitting ? (isRtl ? "در حال ثبت..." : "Saving...") : (isRtl ? "ثبت انتصاب" : "Save Assignment")}</span>
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── 6. Add/Edit Department Modal ── */}
      <Dialog open={isDeptModalOpen} onOpenChange={setIsDeptModalOpen}>
        <DialogContent
          dir={isRtl ? "rtl" : "ltr"}
          className="w-[95vw] max-w-md p-0 gap-0 rounded-3xl border border-border/60 bg-card shadow-2xl overflow-hidden"
        >
          <DialogHeader className="m-0 p-5 pb-3 border-b border-border/40 bg-muted/10">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
                <Building2 className="size-5" />
              </div>
              <div>
                <DialogTitle className="text-sm font-bold text-foreground">
                  {deptModalMode === "add"
                    ? (isRtl ? "افزودن دپارتمان / بخش جدید" : "Add New Department")
                    : (isRtl ? "ویرایش مشخصات دپارتمان" : "Edit Department")}
                </DialogTitle>
                <DialogDescription className="text-[11px] text-muted-foreground mt-0.5">
                  {isRtl ? "تنظیم نام دوزبانه، کد اختصاری و رنگ‌بندی تم دپارتمان" : "Configure department code, bilingual names and color"}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="p-5 space-y-3.5">
            {orgActionError && (
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-600 text-xs flex items-center gap-2">
                <AlertTriangle className="size-4 shrink-0" />
                <span>{orgActionError}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">{isRtl ? "کد اختصاری (Code)" : "Department Code"}</Label>
                <Input
                  value={deptFormData.code}
                  onChange={(e) => setDeptFormData((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
                  placeholder="e.g. AUT"
                  maxLength={6}
                  className="h-8.5 rounded-xl text-xs font-mono uppercase bg-background"
                />
              </div>

              {deptModalMode === "add" && (
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">{isRtl ? "شناسه یکتا (ID)" : "Unique ID"}</Label>
                  <Input
                    value={deptFormData.id}
                    onChange={(e) => setDeptFormData((p) => ({ ...p, id: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "") }))}
                    placeholder="e.g. automation"
                    className="h-8.5 rounded-xl text-xs font-mono lowercase bg-background"
                  />
                </div>
              )}
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">{isRtl ? "نام فارسی دپارتمان" : "Persian Department Name"}</Label>
              <Input
                value={deptFormData.nameFa}
                onChange={(e) => setDeptFormData((p) => ({ ...p, nameFa: e.target.value }))}
                placeholder="مثال: اتوماسیون صنعتی و ابزار دقیق"
                className="h-8.5 rounded-xl text-xs bg-background"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">{isRtl ? "نام انگلیسی دپارتمان" : "English Department Name"}</Label>
              <Input
                value={deptFormData.nameEn}
                onChange={(e) => setDeptFormData((p) => ({ ...p, nameEn: e.target.value }))}
                placeholder="e.g. Industrial Automation"
                dir="ltr"
                className="h-8.5 rounded-xl text-xs bg-background"
              />
            </div>

            <div className="space-y-1.5 pt-1">
              <Label className="text-xs font-semibold">{isRtl ? "رنگ و استایل تم" : "Color Theme"}</Label>
              <div className="grid grid-cols-5 gap-2">
                {DEPT_COLOR_PRESETS.map((col, idx) => {
                  const isSelected = deptFormData.badgeClass === col.value;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setDeptFormData((p) => ({ ...p, badgeClass: col.value }))}
                      title={isRtl ? col.labelFa : col.labelEn}
                      className={cn(
                        "h-8 rounded-xl border flex items-center justify-center transition-all cursor-pointer",
                        col.value,
                        isSelected ? "ring-2 ring-primary ring-offset-1 font-bold" : "opacity-75 hover:opacity-100"
                      )}
                    >
                      <div className={cn("size-3 rounded-full", col.dot)} />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <DialogFooter className="m-0 p-4 border-t border-border/40 bg-muted/15 flex flex-row items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsDeptModalOpen(false)}
              className="rounded-xl text-xs h-8.5 cursor-pointer font-semibold"
            >
              {isRtl ? "انصراف" : "Cancel"}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={isSubmittingOrg || !deptFormData.nameFa.trim()}
              onClick={handleSaveDepartment}
              className="h-8.5 rounded-xl text-xs font-bold bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5 shadow-sm cursor-pointer"
            >
              {isSubmittingOrg ? <RefreshCw className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
              <span>{isRtl ? "ذخیره دپارتمان" : "Save Department"}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── 7. Add/Edit Role Modal (with Drag & Drop Tree Placement) ── */}
      <Dialog open={isRoleModalOpen} onOpenChange={setIsRoleModalOpen}>
        <DialogContent
          dir={isRtl ? "rtl" : "ltr"}
          className="w-[95vw] max-w-4xl sm:max-w-4xl lg:max-w-5xl p-0 gap-0 rounded-3xl border border-border/60 bg-card shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        >
          <DialogHeader className="m-0 p-5 pb-3 border-b border-border/40 bg-muted/10 shrink-0">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
                <Briefcase className="size-5" />
              </div>
              <div>
                <DialogTitle className="text-sm font-bold text-foreground">
                  {roleModalMode === "add"
                    ? (isRtl ? "افزودن سمت سازمانی جدید" : "Add New Corporate Role")
                    : (isRtl ? "ویرایش سمت سازمانی" : "Edit Corporate Role")}
                </DialogTitle>
                <DialogDescription className="text-[11px] text-muted-foreground mt-0.5">
                  {isRtl ? "تعیین عنوان، سطح سازمانی و جایگاه در درخت دپارتمان با درگ اند دراپ" : "Set role title, tier and position in department tree via drag & drop"}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="p-5 overflow-y-auto custom-scrollbar flex-1 space-y-4">
            {orgActionError && (
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-600 text-xs flex items-center gap-2">
                <AlertTriangle className="size-4 shrink-0" />
                <span>{orgActionError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Left Column: Role Form Fields */}
              <div className="space-y-3">
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">{isRtl ? "دپارتمان مربوطه" : "Target Department"}</Label>
                  <Combobox
                    options={liveDepartments.map((d) => ({
                      value: d.id,
                      label: isRtl ? d.nameFa : d.nameEn,
                      hint: d.code,
                    }))}
                    value={roleFormData.departmentId}
                    onChange={(val) => setRoleFormData((p) => ({ ...p, departmentId: val, parentRoleId: "" }))}
                    allowClear={false}
                    size="sm"
                    triggerClassName="w-full justify-between h-8.5 rounded-xl text-xs bg-background"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">{isRtl ? "عنوان رسمی فارسی سمت" : "Persian Role Title"}</Label>
                  <Input
                    value={roleFormData.titleFa}
                    onChange={(e) => setRoleFormData((p) => ({ ...p, titleFa: e.target.value }))}
                    placeholder="مثال: کارشناس برنامه‌ریزی و شبیه‌سازی"
                    className="h-8.5 rounded-xl text-xs bg-background"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">{isRtl ? "عنوان انگلیسی سمت" : "English Role Title"}</Label>
                  <Input
                    value={roleFormData.titleEn}
                    onChange={(e) => setRoleFormData((p) => ({ ...p, titleEn: e.target.value }))}
                    placeholder="e.g. Planning & Simulation Specialist"
                    dir="ltr"
                    className="h-8.5 rounded-xl text-xs bg-background"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">{isRtl ? "سطح رده سازمانی" : "Organizational Level"}</Label>
                  <Combobox
                    options={ROLE_LEVEL_OPTIONS.map((lvl) => ({
                      value: lvl.value,
                      label: isRtl ? lvl.labelFa : lvl.labelEn,
                    }))}
                    value={roleFormData.level}
                    onChange={(val) => setRoleFormData((p) => ({ ...p, level: val as OrgRoleLevel }))}
                    allowClear={false}
                    size="sm"
                    triggerClassName="w-full justify-between h-8.5 rounded-xl text-xs bg-background"
                  />
                </div>

                <div className="pt-1">
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-muted/30 border border-border/40">
                    <Checkbox
                      id="role_is_managerial"
                      checked={roleFormData.isManagerial}
                      onCheckedChange={(c) => setRoleFormData((p) => ({ ...p, isManagerial: Boolean(c) }))}
                    />
                    <label htmlFor="role_is_managerial" className="text-xs text-foreground cursor-pointer select-none">
                      {isRtl ? "سمت مدیریتی / سرپرستی مستقیم" : "Managerial position"}
                    </label>
                  </div>
                </div>
              </div>

              {/* Right Column: Interactive Drag & Drop Tree Placement */}
              {(() => {
                const targetDept = liveDepartments.find((d) => d.id === roleFormData.departmentId);
                const deptRoles = targetDept?.roles || [];

                // Exclude the role being edited and its descendants to prevent cycles
                const excludedIds = new Set<string>();
                if (roleModalMode === "edit" && editingRoleId) {
                  const collectDesc = (id: string) => {
                    excludedIds.add(id);
                    deptRoles.filter((r) => r.parentRoleId === id).forEach((c) => collectDesc(c.id));
                  };
                  collectDesc(editingRoleId);
                }
                const availableRoles = deptRoles.filter((r) => !excludedIds.has(r.id));
                const availableIds = new Set(availableRoles.map((r) => r.id));
                const rootRoles = availableRoles.filter((r) => !r.parentRoleId || !availableIds.has(r.parentRoleId));
                const selectedParent = availableRoles.find((r) => r.id === roleFormData.parentRoleId);

                const renderModalTreeNode = (node: OrganizationRoleDefinition, depth: number): React.ReactNode => {
                  const children = availableRoles.filter((r) => r.parentRoleId === node.id);
                  const isParentSelected = roleFormData.parentRoleId === node.id;
                  const isDropHovered = modalDropTargetId === node.id;

                  return (
                    <div key={node.id} className="space-y-1">
                      <div
                        onClick={() => setRoleFormData((p) => ({ ...p, parentRoleId: node.id }))}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setModalDropTargetId(node.id);
                        }}
                        onDragLeave={() => setModalDropTargetId((prev) => (prev === node.id ? null : prev))}
                        onDrop={(e) => {
                          e.preventDefault();
                          setModalDropTargetId(null);
                          setRoleFormData((p) => ({ ...p, parentRoleId: node.id }));
                        }}
                        className={cn(
                          "px-2.5 py-1.5 rounded-xl border text-xs cursor-pointer transition-all flex items-center justify-between gap-2",
                          isDropHovered
                            ? "border-primary bg-primary/15 ring-2 ring-primary/30 scale-[1.01]"
                            : isParentSelected
                            ? "border-primary bg-primary/10 text-primary font-semibold"
                            : "border-border/50 bg-background/80 hover:border-primary/40 text-foreground"
                        )}
                      >
                        <span className="truncate">{isRtl ? node.titleFa : node.titleEn}</span>
                        {isParentSelected && <Check className="size-3.5 text-primary shrink-0" />}
                      </div>

                      {children.length > 0 && (
                        <div className="ms-3 ps-2.5 border-s-2 border-border/50 space-y-1">
                          {children.map((c) => renderModalTreeNode(c, depth + 1))}
                        </div>
                      )}
                    </div>
                  );
                };

                return (
                  <div className="p-3 rounded-2xl bg-muted/20 border border-border/50 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                        <GitFork className="size-3.5 text-primary" />
                        <span>{isRtl ? "تعیین جایگاه در درخت (درگ اند دراپ)" : "Tree Position (Drag & Drop)"}</span>
                      </Label>
                    </div>

                    {/* Draggable Role Pill */}
                    <div
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData("text/plain", "__modal_role__");
                        e.dataTransfer.effectAllowed = "move";
                      }}
                      className="px-3 py-2 rounded-xl bg-primary text-primary-foreground shadow-xs text-xs font-semibold flex items-center gap-2 cursor-grab active:cursor-grabbing select-none"
                    >
                      <GripVertical className="size-3.5 opacity-80 shrink-0" />
                      <span className="truncate">
                        {roleFormData.titleFa.trim() || (isRtl ? "این نقش را بکشید و رها کنید..." : "Drag this role onto a parent...")}
                      </span>
                    </div>

                    <div className="text-[11px] text-muted-foreground flex items-center justify-between px-1">
                      <span>{isRtl ? "جایگاه فعلی:" : "Reports to:"}</span>
                      <span className="font-semibold text-primary truncate max-w-[170px]">
                        {selectedParent
                          ? (isRtl ? selectedParent.titleFa : selectedParent.titleEn)
                          : (isRtl ? "سطح اول (ریشه دپارتمان)" : "Top Level (Root)")}
                      </span>
                    </div>

                    {/* Dropzone: Root Level */}
                    <div
                      onClick={() => setRoleFormData((p) => ({ ...p, parentRoleId: "" }))}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setModalDropTargetId("__root__");
                      }}
                      onDragLeave={() => setModalDropTargetId((prev) => (prev === "__root__" ? null : prev))}
                      onDrop={(e) => {
                        e.preventDefault();
                        setModalDropTargetId(null);
                        setRoleFormData((p) => ({ ...p, parentRoleId: "" }));
                      }}
                      className={cn(
                        "px-2.5 py-1.5 rounded-xl border border-dashed text-[11px] cursor-pointer transition-all flex items-center justify-between",
                        modalDropTargetId === "__root__"
                          ? "border-primary bg-primary/15 text-primary font-semibold"
                          : !roleFormData.parentRoleId
                          ? "border-primary/60 bg-primary/10 text-primary font-semibold"
                          : "border-border/60 text-muted-foreground hover:border-primary/40"
                      )}
                    >
                      <span>{isRtl ? "سطح اول دپارتمان (بدون بالادستی)" : "Top Level (No Parent)"}</span>
                      {!roleFormData.parentRoleId && <Check className="size-3.5 shrink-0" />}
                    </div>

                    {/* Interactive Tree Drop Targets */}
                    <div className="max-h-72 overflow-y-auto custom-scrollbar space-y-1 pe-1">
                      {rootRoles.length === 0 ? (
                        <p className="text-[11px] text-muted-foreground text-center py-3">
                          {isRtl ? "نقش بالادستی دیگری در این بخش نیست." : "No other roles in this department."}
                        </p>
                      ) : (
                        rootRoles.map((r) => renderModalTreeNode(r, 0))
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>

          <DialogFooter className="m-0 p-4 border-t border-border/40 bg-muted/15 flex flex-row items-center justify-end gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsRoleModalOpen(false)}
              className="rounded-xl text-xs h-8.5 cursor-pointer font-semibold"
            >
              {isRtl ? "انصراف" : "Cancel"}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={isSubmittingOrg || !roleFormData.titleFa.trim()}
              onClick={handleSaveRole}
              className="h-8.5 rounded-xl text-xs font-bold bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5 shadow-sm cursor-pointer"
            >
              {isSubmittingOrg ? <RefreshCw className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
              <span>{isRtl ? "ذخیره سمت" : "Save Role"}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── 8. Delete Confirmation Modal ── */}
      <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
        <DialogContent
          dir={isRtl ? "rtl" : "ltr"}
          className="w-[95vw] max-w-sm p-0 gap-0 rounded-3xl border border-border/60 bg-card shadow-2xl overflow-hidden"
        >
          <div className="p-5 space-y-3">
            <div className="size-10 rounded-2xl bg-rose-500/10 text-rose-600 border border-rose-500/20 flex items-center justify-center">
              <AlertTriangle className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-sm font-bold text-foreground">
                {deleteTarget?.type === "department"
                  ? (isRtl ? "حذف دپارتمان سازمانی" : "Delete Department")
                  : (isRtl ? "حذف سمت سازمانی" : "Delete Corporate Role")}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-1 leading-relaxed">
                {isRtl
                  ? `آیا از حذف «${deleteTarget?.title}» از ساختار سازمانی اطمینان دارید؟`
                  : `Are you sure you want to delete "${deleteTarget?.title}"?`}
              </DialogDescription>
            </div>
          </div>

          <DialogFooter className="m-0 p-4 border-t border-border/40 bg-muted/15 flex flex-row items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsDeleteModalOpen(false)}
              className="rounded-xl text-xs h-8.5 cursor-pointer font-semibold"
            >
              {isRtl ? "انصراف" : "Cancel"}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={isSubmittingOrg}
              onClick={handleConfirmDelete}
              className="h-8.5 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white gap-1.5 shadow-sm cursor-pointer"
            >
              {isSubmittingOrg ? <RefreshCw className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />}
              <span>{isRtl ? "تأیید و حذف" : "Confirm Delete"}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Subcomponent: Top Tier 1 Node Card (Chairman, CEO, COO)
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
  reportingNote?: string;
  onAssign: () => void;
  onSelectUser?: (user: User) => void;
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
  reportingNote,
  onAssign,
  onSelectUser,
}: CorporateTopNodeProps) {
  return (
    <div className={cn("w-full max-w-lg p-4 rounded-3xl border-2 shadow-xs transition-all", accentClass)}>
      <div className="flex items-center justify-between gap-2 mb-2">
        <Badge variant="outline" className={cn("text-[10px] font-bold gap-1 uppercase", badgeClass)}>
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

      <div className="text-center space-y-0.5">
        <h2 className="text-base sm:text-lg font-extrabold text-foreground tracking-tight">
          {isRtl ? node.titleFa : node.titleEn}
        </h2>
        <p className="text-[11px] text-muted-foreground font-medium">
          {isRtl ? node.subtitleFa : node.subtitleEn}
        </p>
        {reportingNote && (
          <span className="text-[10px] text-primary/90 font-medium block pt-0.5">
            {reportingNote}
          </span>
        )}
      </div>

      {members.length > 0 && (
        <div className="mt-3 pt-2.5 border-t border-border/40 flex flex-wrap items-center justify-center gap-1.5">
          {members.map((m) => (
            <div
              key={m.id}
              onClick={(e) => {
                e.stopPropagation();
                onSelectUser?.(m);
              }}
              className="inline-flex items-center gap-1.5 ps-1 pe-2.5 py-1 h-7 rounded-full bg-background/95 border border-border/60 hover:border-primary/60 text-[11px] font-semibold shadow-2xs cursor-pointer transition-all hover:scale-[1.02]"
              title={isRtl ? `ویرایش انتصاب ${formatChartPersonName(m, locale, isRtl)}` : `Edit assignment for ${formatChartPersonName(m, locale, isRtl)}`}
            >
              <Avatar className="size-5 rounded-full shrink-0">
                {m.avatar && <AvatarImage src={m.avatar} />}
                <AvatarFallback
                  className="text-[9px] font-bold text-white uppercase"
                  style={{ backgroundColor: getUserAvatarColor(m) }}
                >
                  {getChartUserInitial(m, isRtl)}
                </AvatarFallback>
              </Avatar>
              <span className="truncate max-w-[180px]">{formatChartPersonName(m, locale, isRtl)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Subcomponent: Department Card with Manager Node & Sub-units
// ─────────────────────────────────────────────────────────────────────────────
interface DepartmentTreeCardProps {
  division: OrgDivision;
  users: User[];
  isRtl: boolean;
  locale: string;
  isExpanded: boolean;
  alwaysExpanded?: boolean;
  onToggle: () => void;
  onAssignPosition: (pos: OrgPositionNode) => void;
  onSelectUser: (user: User, pos?: OrgPositionNode) => void;
}

function DepartmentTreeCard({
  division,
  users,
  isRtl,
  locale,
  isExpanded,
  alwaysExpanded = false,
  onToggle,
  onAssignPosition,
  onSelectUser,
}: DepartmentTreeCardProps) {
  const styles = DIVISION_COLOR_STYLES[division.color];
  const headUsers = useMemo(
    () => matchUsersForKeywords(users, division.headKeywords),
    [users, division.headKeywords]
  );

  const open = alwaysExpanded || isExpanded;

  return (
    <div
      className={cn(
        "h-full rounded-3xl border bg-card shadow-xs overflow-hidden flex flex-col transition-all",
        styles.border
      )}
    >
      {/* Department Header */}
      <div className={cn("p-4 border-b border-border/40", styles.bg)}>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={cn("size-8 rounded-xl border flex items-center justify-center shrink-0 font-bold text-xs", styles.badge)}>
              {division.letter || division.code.slice(0, 2)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h3 className="text-xs sm:text-sm font-extrabold text-foreground truncate">
                  {isRtl ? division.titleFa : division.titleEn}
                </h3>
                <Badge variant="outline" className={cn("text-[9px] font-bold px-1.5 py-0", styles.badge)}>
                  {division.code}
                </Badge>
              </div>
              <p className="text-[10px] text-muted-foreground truncate mt-0.5">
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

        {/* Tier 2 Manager Row */}
        {division.managerNode && (
          <div className="mt-3 p-2.5 rounded-2xl bg-background/95 border border-border/60 shadow-2xs space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-[11px] font-bold text-foreground truncate">
                  {isRtl ? division.managerNode.titleFa : division.managerNode.titleEn}
                </span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => onAssignPosition(division.managerNode!)}
                className="h-5 px-1.5 text-[9px] text-muted-foreground hover:text-primary cursor-pointer gap-0.5"
              >
                <UserPlus className="size-2.5" />
                <span>{isRtl ? "انتصاب" : "Assign"}</span>
              </Button>
            </div>

            {headUsers.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {headUsers.map((u) => (
                  <div
                    key={u.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectUser(u, division.managerNode);
                    }}
                    className="inline-flex items-center gap-1.5 ps-1 pe-2.5 py-1 h-7 rounded-full bg-background border border-border/60 hover:border-primary/60 text-[11px] font-bold text-primary shadow-2xs cursor-pointer transition-all hover:scale-[1.02]"
                    title={isRtl ? `ویرایش انتصاب ${formatChartPersonName(u, locale, isRtl)}` : `Edit assignment for ${formatChartPersonName(u, locale, isRtl)}`}
                  >
                    <Avatar className="size-5 rounded-full shrink-0">
                      {u.avatar && <AvatarImage src={u.avatar} />}
                      <AvatarFallback
                        className="text-[9px] font-bold text-white uppercase"
                        style={{ backgroundColor: getUserAvatarColor(u) }}
                      >
                        {getChartUserInitial(u, isRtl)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="truncate max-w-[170px]">{formatChartPersonName(u, locale, isRtl)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <span className="text-[10px] text-muted-foreground/60 italic block">
                {isRtl ? "مدیر منتسب نشده است" : "Vacant Position"}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Expandable Hierarchical Tree: Manager -> Sub-Unit Leads -> Specialists/Staff */}
      {open && (
        <div className="p-4 space-y-2.5 text-xs animate-in fade-in duration-150 flex-1">
          {division.directPositions.length === 0 && division.subUnits.length === 0 ? (
            <div className="py-6 text-center text-xs text-muted-foreground">
              {isRtl ? "زیربخش یا جایگاه دیگری تعریف نشده است." : "No sub-units or positions defined."}
            </div>
          ) : (
            <div className="space-y-2">
              {/* Root Tree Branch Stem from Manager */}
              <div className="ms-3 sm:ms-5 ps-3 sm:ps-4 border-s-2 border-border/60 space-y-2.5 pt-0.5">
                {/* Direct Positions under Manager */}
                {division.directPositions.map((pos) => (
                  <div key={pos.id} className="relative">
                    <div className="absolute -start-3 sm:-start-4 top-5 w-3 sm:w-4 h-0.5 bg-border/60 pointer-events-none" />
                    <PositionRow
                      position={pos}
                      users={users}
                      isRtl={isRtl}
                      locale={locale}
                      onAssign={() => onAssignPosition(pos)}
                      onSelectUser={(u) => onSelectUser(u, pos)}
                    />
                  </div>
                ))}

                {/* Sub-Units as Nested Tree Branches */}
                {division.subUnits.map((sub) => {
                  const isMatrix = sub.isMatrixPool;
                  const leadPos = sub.positions[0];
                  const childPositions = sub.positions.slice(1);

                  return (
                    <div key={sub.id} className="relative space-y-1.5">
                      {/* Horizontal branch stem from Manager */}
                      <div
                        className={cn(
                          "absolute -start-3 sm:-start-4 top-5 w-3 sm:w-4 h-0.5 pointer-events-none",
                          isMatrix ? "border-t-2 border-dashed border-primary/50" : "bg-border/60"
                        )}
                      />

                      {/* Sub-unit Lead Node (Supervisor / Unit Head) */}
                      {leadPos ? (
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <div className="flex-1 min-w-0">
                              <PositionRow
                                position={leadPos}
                                users={users}
                                isRtl={isRtl}
                                locale={locale}
                                onAssign={() => onAssignPosition(leadPos)}
                                onSelectUser={(u) => onSelectUser(u, leadPos)}
                              />
                            </div>
                            {childPositions.length > 0 && (
                              <Badge variant="secondary" className="text-[9px] h-4 px-1.5 py-0 font-normal fa-num shrink-0">
                                {childPositions.length} {isRtl ? "زیرمجموعه" : "sub"}
                              </Badge>
                            )}
                            {isMatrix && (
                              <Badge variant="outline" className="text-[8px] font-bold bg-primary/10 text-primary border-primary/30 shrink-0">
                                {isRtl ? "ماتریسی" : "Matrix"}
                              </Badge>
                            )}
                          </div>

                          {/* Depth 2: Child Positions under this Sub-unit Lead */}
                          {childPositions.length > 0 && (
                            <div
                              className={cn(
                                "ms-4 sm:ms-6 ps-3 sm:ps-4 space-y-1.5 pt-0.5",
                                isMatrix ? "border-s-2 border-dashed border-primary/40" : "border-s-2 border-border/60"
                              )}
                            >
                              {childPositions.map((pos) => (
                                <div key={pos.id} className="relative">
                                  <div
                                    className={cn(
                                      "absolute -start-3 sm:-start-4 top-5 w-3 sm:w-4 h-0.5 pointer-events-none",
                                      isMatrix ? "border-t-2 border-dashed border-primary/40" : "bg-border/60"
                                    )}
                                  />
                                  <PositionRow
                                    position={pos}
                                    users={users}
                                    isRtl={isRtl}
                                    locale={locale}
                                    onAssign={() => onAssignPosition(pos)}
                                    onSelectUser={(u) => onSelectUser(u, pos)}
                                  />
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Subcomponent: Single Corporate Position Row with Tier Badges
// ─────────────────────────────────────────────────────────────────────────────
function PositionRow({
  position,
  users,
  isRtl,
  locale,
  onAssign,
  onSelectUser,
}: {
  position: OrgPositionNode;
  users: User[];
  isRtl: boolean;
  locale: string;
  onAssign: () => void;
  onSelectUser: (user: User) => void;
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const matched = useMemo(
    () => matchUsersForKeywords(users, position.matchKeywords),
    [users, position.matchKeywords]
  );

  const tStyle = getTierStyle(position.tier);
  const isMatrix = position.isMatrixPool || position.reportingLine === "dashed";
  const visibleMembers = isExpanded ? matched : matched.slice(0, 3);

  return (
    <div
      onClick={() => {
        if (matched.length > 0) {
          setIsExpanded((p) => !p);
        } else {
          onAssign();
        }
      }}
      className={cn(
        "group flex flex-col gap-1.5 p-2 rounded-xl border transition-all cursor-pointer select-none",
        isMatrix
          ? "border-dashed border-primary/40 bg-background/80 hover:bg-background"
          : "bg-background/80 hover:bg-muted/70 border-border/40"
      )}
      title={
        matched.length > 0
          ? (isRtl ? "کلیک برای نمایش کلیه اعضا / جمع کردن" : "Click to view all members / collapse")
          : (isRtl ? "کلیک برای انتصاب پرسنل به این جایگاه" : "Click to assign personnel to this position")
      }
    >
      <div className="flex items-center justify-between gap-2 min-w-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-[11px] font-semibold text-foreground truncate">
            {isRtl ? position.titleFa : position.titleEn}
          </span>
          {isMatrix && (
            <span className="text-[8px] text-primary font-semibold shrink-0">
              [Matrix]
            </span>
          )}
          {matched.length > 0 && (
            <span className="text-[9px] text-muted-foreground font-mono shrink-0 fa-num">
              ({matched.length})
            </span>
          )}
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={(e) => {
            e.stopPropagation();
            onAssign();
          }}
          className="size-6 rounded-lg text-muted-foreground/50 hover:text-primary hover:bg-primary/10 shrink-0 cursor-pointer"
          title={isRtl ? "افزودن فرد جدید به این جایگاه" : "Add new person to this position"}
        >
          <UserPlus className="size-3.5" />
        </Button>
      </div>

      {matched.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          {visibleMembers.map((u) => (
            <div
              key={u.id}
              onClick={(e) => {
                e.stopPropagation();
                onSelectUser(u);
              }}
              className="inline-flex items-center gap-1.5 ps-1 pe-2.5 py-1 h-7 rounded-full bg-background border border-border/60 hover:border-primary/60 text-[11px] font-semibold shadow-2xs cursor-pointer transition-all hover:scale-[1.02]"
              title={isRtl ? `ویرایش انتصاب ${formatChartPersonName(u, locale, isRtl)}` : `Edit assignment for ${formatChartPersonName(u, locale, isRtl)}`}
            >
              <Avatar className="size-5 rounded-full shrink-0">
                {u.avatar && <AvatarImage src={u.avatar} />}
                <AvatarFallback
                  className="text-[9px] font-bold text-white uppercase"
                  style={{ backgroundColor: getUserAvatarColor(u) }}
                >
                  {getChartUserInitial(u, isRtl)}
                </AvatarFallback>
              </Avatar>
              <span className="truncate max-w-[160px]">{formatChartPersonName(u, locale, isRtl)}</span>
            </div>
          ))}

          {matched.length > 3 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsExpanded((prev) => !prev);
              }}
              className="text-[10px] text-primary hover:text-primary/80 font-bold bg-primary/10 hover:bg-primary/20 px-2 py-1 rounded-full cursor-pointer transition-colors fa-num"
            >
              {isExpanded ? (isRtl ? "نمایش کمتر" : "Show less") : `+${matched.length - 3}`}
            </button>
          )}
        </div>
      ) : (
        <span className="text-[10px] text-muted-foreground/70 block truncate">
          {isRtl ? position.subtitleFa : position.subtitleEn}
        </span>
      )}
    </div>
  );
}

function formatChartPersonName(u: User | undefined | null, locale: string, isRtl: boolean): string {
  if (!u) return "";
  const rawFa = u.fullNameFa || "";
  const rawEn = u.fullName || u.name || "";

  const faCandidate = rawFa || formatPersonName(rawEn, "fa") || rawEn;
  const enCandidate = rawEn || formatPersonName(rawFa, "en") || rawFa;

  if (!isRtl || locale === "en") {
    return formatPersonName(enCandidate, "en") || enCandidate || faCandidate;
  }

  // Persian/RTL locale: strictly Persian name only (without English name in parentheses)
  const finalFa = formatPersonName(faCandidate, "fa") || faCandidate;
  const finalEn = formatPersonName(enCandidate, "en") || enCandidate;

  return finalFa || finalEn;
}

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

// ─────────────────────────────────────────────────────────────────────────────
// Color and Role Level Presets for Corporate Registry Studio
// ─────────────────────────────────────────────────────────────────────────────
const DEPT_COLOR_PRESETS = [
  { labelFa: "آبی مهندسی", labelEn: "Engineering Blue", value: "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/25", dot: "bg-blue-500" },
  { labelFa: "سبز تولید و فروش", labelEn: "Emerald Green", value: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25", dot: "bg-emerald-500" },
  { labelFa: "فیروزه‌ای فرآیند", labelEn: "Cyan Process", value: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/25", dot: "bg-cyan-500" },
  { labelFa: "سرخ مدیریتی", labelEn: "Rose Executive", value: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25", dot: "bg-rose-500" },
  { labelFa: "کهربایی کارخانه", labelEn: "Amber Manufacturing", value: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25", dot: "bg-amber-500" },
  { labelFa: "بنفش انفورماتیک و کیفیت", labelEn: "Purple IT & QC", value: "bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/25", dot: "bg-purple-500" },
  { labelFa: "نیلی کنترل پروژه", labelEn: "Indigo PCO", value: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/25", dot: "bg-indigo-500" },
  { labelFa: "نارنجی تدارکات", labelEn: "Orange Procurement", value: "bg-orange-500/10 text-orange-700 dark:text-orange-300 border-orange-500/25", dot: "bg-orange-500" },
  { labelFa: "طوسی انبار و لجستیک", labelEn: "Stone Logistics", value: "bg-stone-500/10 text-stone-700 dark:text-stone-300 border-stone-500/25", dot: "bg-stone-500" },
  { labelFa: "صورتی تحقیق و توسعه", labelEn: "Pink R&D", value: "bg-pink-500/10 text-pink-700 dark:text-pink-300 border-pink-500/25", dot: "bg-pink-500" },
];

const ROLE_LEVEL_OPTIONS: Array<{ value: OrgRoleLevel; labelFa: string; labelEn: string; badgeClass: string }> = [
  { value: "executive", labelFa: "مدیریت ارشد و هیئت مدیره", labelEn: "Executive & Board", badgeClass: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25" },
  { value: "management", labelFa: "مدیر دپارتمان", labelEn: "Department Manager", badgeClass: "bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/25" },
  { value: "supervisor", labelFa: "سرپرست و رئیس واحد", labelEn: "Supervisor & Lead", badgeClass: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/25" },
  { value: "specialist", labelFa: "کارشناس و مهندس", labelEn: "Specialist & Engineer", badgeClass: "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/25" },
  { value: "technician", labelFa: "تکنسین فنی", labelEn: "Technician", badgeClass: "bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/25" },
  { value: "operator", labelFa: "اپراتور و استادکار", labelEn: "Operator & Craftsman", badgeClass: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25" },
  { value: "general", labelFa: "نیروی عمومی و خدمات", labelEn: "General & Services", badgeClass: "bg-stone-500/10 text-stone-700 dark:text-stone-300 border-stone-500/25" },
];

// ─────────────────────────────────────────────────────────────────────────────
// Subcomponent: Live Source Corporate Department Registry Studio Card (Tree + Drag & Drop)
// ─────────────────────────────────────────────────────────────────────────────
function CorporateDepartmentRegistryCard({
  dept,
  isRtl,
  locale,
  searchFilter,
  onEditDept,
  onDeleteDept,
  onAddRole,
  onEditRole,
  onDeleteRole,
  onMoveRole,
}: {
  dept: OrganizationDepartmentDefinition;
  isRtl: boolean;
  locale: string;
  searchFilter: string;
  onEditDept: (dept: OrganizationDepartmentDefinition) => void;
  onDeleteDept: (dept: OrganizationDepartmentDefinition) => void;
  onAddRole: (dept: OrganizationDepartmentDefinition, parentRoleId?: string) => void;
  onEditRole: (deptId: string, role: OrganizationRoleDefinition) => void;
  onDeleteRole: (deptId: string, role: OrganizationRoleDefinition) => void;
  onMoveRole: (deptId: string, roleId: string, newParentRoleId?: string) => Promise<void>;
}) {
  const roles = useMemo(() => dept.roles || [], [dept.roles]);
  const [draggingRoleId, setDraggingRoleId] = useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);

  const filteredRoles = useMemo(() => {
    if (!searchFilter.trim()) return roles;
    const q = searchFilter.trim().toLowerCase();
    return roles.filter(
      (r) => r.titleFa.toLowerCase().includes(q) || r.titleEn.toLowerCase().includes(q)
    );
  }, [roles, searchFilter]);

  // Build effective parent map (uses explicit parentRoleId, or infers clean hierarchy when none are set)
  const effectiveParentMap = useMemo(() => {
    const map = new Map<string, string | undefined>();
    const roleIds = new Set(filteredRoles.map((r) => r.id));
    const hasExplicitHierarchy = filteredRoles.some((r) => r.parentRoleId && roleIds.has(r.parentRoleId));

    if (hasExplicitHierarchy) {
      for (const r of filteredRoles) {
        map.set(r.id, r.parentRoleId && roleIds.has(r.parentRoleId) ? r.parentRoleId : undefined);
      }
      return map;
    }

    // Smart default inference when no parentRoleId is set yet
    const topMgr = filteredRoles.find((r) => r.level === "management" || r.level === "executive");
    const supervisors = filteredRoles.filter((r) => r.level === "supervisor");
    for (const r of filteredRoles) {
      if (r.id === topMgr?.id) {
        map.set(r.id, undefined);
      } else if (r.level === "supervisor" && topMgr) {
        map.set(r.id, topMgr.id);
      } else if (supervisors.length === 1 && r.level !== "management" && r.level !== "executive") {
        map.set(r.id, supervisors[0].id);
      } else if (topMgr && r.level !== "management" && r.level !== "executive") {
        map.set(r.id, topMgr.id);
      } else {
        map.set(r.id, undefined);
      }
    }
    return map;
  }, [filteredRoles]);

  const isDescendant = (potentialDescendantId: string, ancestorId: string): boolean => {
    let curr = effectiveParentMap.get(potentialDescendantId);
    const visited = new Set<string>();
    while (curr && !visited.has(curr)) {
      if (curr === ancestorId) return true;
      visited.add(curr);
      curr = effectiveParentMap.get(curr);
    }
    return false;
  };

  const rootRoles = useMemo(
    () => filteredRoles.filter((r) => !effectiveParentMap.get(r.id)),
    [filteredRoles, effectiveParentMap]
  );

  const isProtectedDept = ["executive_board", "shareholders", "ceo_office"].includes(dept.id);

  const renderTreeRole = (role: OrganizationRoleDefinition, depth: number): React.ReactNode => {
    const children = filteredRoles.filter((r) => effectiveParentMap.get(r.id) === role.id);
    const lvlBadge = getRoleLevelBadge(role.level, isRtl);
    const isBeingDragged = draggingRoleId === role.id;
    const isDropOver = dropTargetId === role.id && draggingRoleId !== role.id && !isDescendant(role.id, draggingRoleId || "");

    return (
      <div key={role.id} className="space-y-1.5">
        <div
          draggable
          onDragStart={(e) => {
            setDraggingRoleId(role.id);
            e.dataTransfer.setData("text/plain", role.id);
            e.dataTransfer.effectAllowed = "move";
          }}
          onDragEnd={() => {
            setDraggingRoleId(null);
            setDropTargetId(null);
          }}
          onDragOver={(e) => {
            if (!draggingRoleId || draggingRoleId === role.id || isDescendant(role.id, draggingRoleId)) return;
            e.preventDefault();
            setDropTargetId(role.id);
          }}
          onDragLeave={() => setDropTargetId((prev) => (prev === role.id ? null : prev))}
          onDrop={async (e) => {
            e.preventDefault();
            const sourceId = e.dataTransfer.getData("text/plain") || draggingRoleId;
            setDraggingRoleId(null);
            setDropTargetId(null);
            if (!sourceId || sourceId === role.id || isDescendant(role.id, sourceId)) return;
            await onMoveRole(dept.id, sourceId, role.id);
          }}
          className={cn(
            "group relative p-2.5 rounded-2xl border transition-all flex items-center justify-between gap-2",
            isBeingDragged && "opacity-45 scale-[0.98]",
            isDropOver
              ? "border-primary bg-primary/10 ring-2 ring-primary/30 shadow-sm"
              : depth === 0
              ? "bg-primary/5 border-primary/30 hover:border-primary/60"
              : role.isManagerial || role.level === "supervisor"
              ? "bg-muted/30 border-border/60 hover:border-primary/50"
              : "bg-card/80 border-border/40 hover:border-primary/40 hover:bg-muted/20"
          )}
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <span
              className="text-muted-foreground/45 group-hover:text-muted-foreground cursor-grab active:cursor-grabbing shrink-0"
              title={isRtl ? "بکشید و روی نقش بالادستی رها کنید" : "Drag onto parent role"}
            >
              <GripVertical className="size-3.5" />
            </span>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span
                  className={cn(
                    "truncate block",
                    depth === 0 ? "text-xs sm:text-[13px] font-bold text-foreground" : "text-xs font-semibold text-foreground"
                  )}
                  title={isRtl ? (role.titleEn ? `${role.titleFa} | ${role.titleEn}` : role.titleFa) : (role.titleEn || role.titleFa)}
                >
                  {isRtl ? role.titleFa : (role.titleEn || role.titleFa)}
                </span>
                {children.length > 0 && (
                  <Badge variant="secondary" className="text-[9px] h-4 px-1.5 py-0 font-normal fa-num">
                    {children.length} {isRtl ? "زیرمجموعه" : "sub"}
                  </Badge>
                )}
              </div>
              {isRtl && role.titleEn && (
                <span className="text-[10px] text-muted-foreground font-normal truncate block mt-0.5 font-sans" dir="ltr" title={role.titleEn}>
                  {role.titleEn}
                </span>
              )}
            </div>
          </div>

          {/* Action buttons on role */}
          <div className="flex items-center gap-0.5 opacity-80 group-hover:opacity-100 shrink-0">
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => onAddRole(dept, role.id)}
              title={isRtl ? "افزودن زیرمجموعه برای این سمت" : "Add subordinate role"}
              className="size-6 rounded-md text-primary hover:bg-primary/10 cursor-pointer"
            >
              <Plus className="size-3" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => onEditRole(dept.id, role)}
              title={isRtl ? "ویرایش سمت و جایگاه" : "Edit role"}
              className="size-6 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
            >
              <Edit3 className="size-3" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => onDeleteRole(dept.id, role)}
              title={isRtl ? "حذف سمت" : "Delete role"}
              className="size-6 rounded-md text-muted-foreground hover:text-rose-600 hover:bg-rose-500/10 cursor-pointer"
            >
              <Trash2 className="size-3" />
            </Button>
          </div>
        </div>

        {/* Recursive Child Sub-tree */}
        {children.length > 0 && (
          <div className="ms-4 sm:ms-6 ps-3 sm:ps-4 border-s-2 border-border/60 space-y-1.5 pt-0.5">
            {children.map((child) => (
              <div key={child.id} className="relative">
                {/* Horizontal branch stem */}
                <div className="absolute -start-3 sm:-start-4 top-5 w-3 sm:w-4 h-0.5 bg-border/60 pointer-events-none" />
                {renderTreeRole(child, depth + 1)}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="rounded-3xl border border-border/60 bg-card shadow-xs overflow-hidden flex flex-col justify-between transition-all hover:border-primary/40">
      {/* Department Header */}
      <div className="p-4 border-b border-border/40 bg-muted/20 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="size-10 rounded-2xl bg-background border border-border/70 flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
            <span className="text-primary">{dept.code}</span>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-foreground truncate">
                {isRtl ? dept.nameFa : dept.nameEn}
              </h3>
              <Badge variant="outline" className={cn("text-[9px] font-bold px-1.5 py-0 h-4 rounded-full", dept.badgeClass)}>
                {dept.code}
              </Badge>
            </div>
            {isRtl && dept.nameEn && (
              <p className="text-[11px] text-muted-foreground truncate font-normal mt-0.5 font-sans" dir="ltr">
                {dept.nameEn}
              </p>
            )}
          </div>
        </div>

        {/* Header Action Buttons */}
        <div className="flex items-center gap-1 shrink-0">
          <Badge variant="secondary" className="text-[10px] font-medium fa-num px-2 py-0.5 rounded-full me-1">
            {roles.length} {isRtl ? "سمت" : "roles"}
          </Badge>

          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={() => onAddRole(dept)}
            title={isRtl ? "افزودن سمت به این بخش" : "Add role"}
            className="size-7 rounded-lg text-primary hover:bg-primary/10 cursor-pointer"
          >
            <Plus className="size-3.5" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={() => onEditDept(dept)}
            title={isRtl ? "ویرایش نام و مشخصات بخش" : "Edit department"}
            className="size-7 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
          >
            <Edit3 className="size-3.5" />
          </Button>

          {!isProtectedDept && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => onDeleteDept(dept)}
              title={isRtl ? "حذف دپارتمان" : "Delete department"}
              className="size-7 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-500/10 cursor-pointer"
            >
              <Trash2 className="size-3.5" />
            </Button>
          )}
        </div>
      </div>

      {/* Body: Hierarchical Department Tree with Drag & Drop */}
      <div className="p-4 flex-1 flex flex-col gap-2.5">
        {draggingRoleId && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDropTargetId("__root__");
            }}
            onDragLeave={() => setDropTargetId((prev) => (prev === "__root__" ? null : prev))}
            onDrop={async (e) => {
              e.preventDefault();
              const sourceId = e.dataTransfer.getData("text/plain") || draggingRoleId;
              setDraggingRoleId(null);
              setDropTargetId(null);
              if (sourceId) await onMoveRole(dept.id, sourceId, undefined);
            }}
            className={cn(
              "p-2 rounded-xl border border-dashed text-[11px] text-center transition-all",
              dropTargetId === "__root__"
                ? "border-primary bg-primary/15 text-primary font-semibold"
                : "border-border/70 bg-muted/20 text-muted-foreground"
            )}
          >
            {isRtl ? "برای انتقال به سطح اول دپارتمان، اینجا رها کنید" : "Drop here to move role to top level"}
          </div>
        )}

        {rootRoles.length === 0 ? (
          <div className="py-8 text-center text-xs text-muted-foreground">
            {searchFilter ? (isRtl ? "سمتی مطابق عبارت جستجو یافت نشد." : "No roles match your search.") : (isRtl ? "هنوز سمتی برای این دپارتمان ثبت نشده است." : "No roles registered yet.")}
          </div>
        ) : (
          <div className="space-y-2.5">
            {rootRoles.map((rootRole) => renderTreeRole(rootRole, 0))}
          </div>
        )}
      </div>

      {/* Card Footer: Quick Add Button */}
      <div className="p-3 border-t border-border/40 bg-muted/10">
        <Button
          type="button"
          variant="outline"
          size="xs"
          onClick={() => onAddRole(dept)}
          className="w-full h-8 rounded-xl text-xs font-semibold border-dashed hover:border-primary/60 text-muted-foreground hover:text-primary gap-1.5 cursor-pointer justify-center"
        >
          <Plus className="size-3.5" />
          <span>{isRtl ? `افزودن سمت جدید به ${dept.nameFa}` : `Add Role to ${dept.nameEn}`}</span>
        </Button>
      </div>
    </div>
  );
}
