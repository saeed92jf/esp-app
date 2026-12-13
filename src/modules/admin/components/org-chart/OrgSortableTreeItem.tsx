"use client";

import React from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Buildings as Building2, CaretDown as ChevronDown, CaretLeft as ChevronLeft, CaretRight as ChevronRight, Crown, PencilSimple as Edit3, DotsSixVertical as GripVertical, Plus, Shield, Trash as Trash2, UserPlus, Users } from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type {
  OrganizationDepartmentDefinition,
  OrganizationRoleDefinition,
} from "@/config/organization";
import type { User } from "../../types/admin.types";
import type { FlattenedOrgTreeItem } from "./OrgSortableTreeTypes";
import { ORG_TREE_INDENT_PX } from "./org-sortable-tree.utils";

export interface OrgSortableTreeItemProps {
  item: FlattenedOrgTreeItem;
  depth: number;
  isRtl: boolean;
  childCount: number;
  isCollapsed: boolean;
  isClone?: boolean;
  disableDrag?: boolean;
  isProtectedDept?: boolean;
  assignedUsers?: User[];
  targetParentPreviewLabel?: string | null;
  formatUserName: (u: User) => string;
  onToggleCollapse: (nodeId: string) => void;
  onAddSubItem: (item: FlattenedOrgTreeItem) => void;
  onEditItem: (item: FlattenedOrgTreeItem) => void;
  onAssignRole?: (
    dept: OrganizationDepartmentDefinition,
    role: OrganizationRoleDefinition
  ) => void;
  onDeleteItem: (item: FlattenedOrgTreeItem) => void;
  departmentLookup: Map<string, OrganizationDepartmentDefinition>;
}

const PROTECTED_CORE_DEPTS = new Set([
  "executive_board",
  "shareholders",
  "ceo_office",
]);

export function OrgSortableTreeItem({
  item,
  depth,
  isRtl,
  childCount,
  isCollapsed,
  isClone = false,
  disableDrag = false,
  assignedUsers = [],
  targetParentPreviewLabel,
  formatUserName,
  onToggleCollapse,
  onAddSubItem,
  onEditItem,
  onAssignRole,
  onDeleteItem,
  departmentLookup,
}: OrgSortableTreeItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: item.id,
    disabled: disableDrag,
  });

  const style: React.CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition,
  };

  // Accurate RTL vs LTR indentation padding
  const indentPaddingPx = isClone ? 0 : depth * ORG_TREE_INDENT_PX;
  const wrapperSpacingStyle: React.CSSProperties = isRtl
    ? { paddingRight: `${indentPaddingPx}px` }
    : { paddingLeft: `${indentPaddingPx}px` };

  const isDepartment = item.type === "department";
  const isManager = item.type === "manager";
  const deptObj =
    item.department || departmentLookup.get(item.departmentId);
  const canDelete = isDepartment
    ? !PROTECTED_CORE_DEPTS.has(item.rawId)
    : true;

  const CollapseChevron = isCollapsed
    ? isRtl
      ? ChevronLeft
      : ChevronRight
    : ChevronDown;

  // Drop target preview placeholder when this row is currently being dragged
  if (isDragging && !isClone) {
    return (
      <div
        ref={setNodeRef}
        style={{ ...style, ...wrapperSpacingStyle }}
        className="relative py-1 transition-all duration-150"
      >
        <div className="relative h-12 rounded-2xl border-2 border-dashed border-primary bg-primary/10 px-3 flex items-center justify-between gap-2 shadow-2xs">
          {/* Horizontal Drop Indicator Bar */}
          <span className="absolute -top-1.5 inset-x-3 h-1 rounded-full bg-primary shadow-xs" />
          <div className="flex items-center gap-2 min-w-0">
            <span className="size-2 rounded-full bg-primary animate-pulse shrink-0" />
            <span className="text-xs font-bold text-primary truncate">
              {isDepartment
                ? isRtl
                  ? deptObj?.nameFa
                  : deptObj?.nameEn
                : isRtl
                ? item.role?.titleFa
                : item.role?.titleEn}
            </span>
          </div>
          {targetParentPreviewLabel && (
            <Badge
              variant="outline"
              className="text-[10px] px-2 py-0.5 rounded-lg border-primary/40 bg-background text-primary shrink-0 fa-num"
            >
              {isRtl
                ? `سطح ${depth} • زیرمجموعه: ${targetParentPreviewLabel}`
                : `Depth ${depth} • Parent: ${targetParentPreviewLabel}`}
            </Badge>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={isClone ? undefined : setNodeRef}
      style={{
        ...(isClone ? {} : style),
        ...wrapperSpacingStyle,
      }}
      className={cn(
        "relative group py-0.5",
        isClone && "pointer-events-none opacity-95"
      )}
    >
      {/* Visual hierarchy depth guide lines for nested nodes */}
      {!isClone && depth > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 bottom-0"
          style={
            isRtl
              ? { right: `${Math.max(8, (depth - 1) * ORG_TREE_INDENT_PX + 14)}px` }
              : { left: `${Math.max(8, (depth - 1) * ORG_TREE_INDENT_PX + 14)}px` }
          }
        >
          <div className="h-full w-px bg-border/70" />
        </div>
      )}

      <div
        className={cn(
          "relative flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 transition-all",
          isClone && "shadow-2xl ring-2 ring-primary/40 bg-card",
          isDepartment
            ? "bg-muted/35 border-border/70 hover:border-primary/50 shadow-2xs"
            : isManager
            ? "bg-primary/[0.04] border-primary/30 hover:border-primary/60"
            : "bg-card/90 border-border/50 hover:border-primary/45 hover:bg-muted/20"
        )}
      >
        {/* Start Section: Drag Handle + Collapse Toggle + Node Badge & Labels */}
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {/* Dedicated Drag Handle (isolated from row buttons) */}
          <Button
            ref={isClone ? undefined : setActivatorNodeRef}
            type="button"
            variant="ghost"
            size="icon-xs"
            disabled={disableDrag}
            {...(isClone ? {} : attributes)}
            {...(isClone ? {} : listeners)}
            title={
              disableDrag
                ? isRtl
                  ? "برای جابه‌جایی ابتدا فیلتر جستجو را پاک کنید"
                  : "Clear search filter to reorder"
                : isRtl
                ? "کشیدن برای تغییر ترتیب یا عمق (درگ عمودی و افقی)"
                : "Drag vertically to reorder or horizontally to change hierarchy depth"
            }
            className={cn(
              "size-7 rounded-lg shrink-0 touch-none",
              disableDrag
                ? "opacity-35 cursor-not-allowed text-muted-foreground"
                : "text-muted-foreground/70 hover:text-foreground hover:bg-muted cursor-grab active:cursor-grabbing"
            )}
          >
            <GripVertical className="size-4" />
          </Button>

          {/* Expand / Collapse Children */}
          {childCount > 0 ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={(e) => {
                e.stopPropagation();
                onToggleCollapse(item.id);
              }}
              title={
                isCollapsed
                  ? isRtl
                    ? "باز کردن زیرمجموعه‌ها"
                    : "Expand children"
                  : isRtl
                  ? "جمع کردن زیرمجموعه‌ها"
                  : "Collapse children"
              }
              className="size-6 rounded-lg text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
            >
              <CollapseChevron className="size-3.5" />
            </Button>
          ) : (
            <span className="size-6 shrink-0 flex items-center justify-center">
              <span className="size-1.5 rounded-full bg-border" />
            </span>
          )}

          {/* Type Icon */}
          {isDepartment ? (
            <div
              className={cn(
                "size-8 rounded-xl border flex items-center justify-center shrink-0",
                deptObj?.badgeClass || "bg-primary/10 text-primary border-primary/25"
              )}
            >
              <Building2 className="size-4" />
            </div>
          ) : isManager ? (
            <div className="size-7 rounded-lg bg-primary/10 text-primary border border-primary/25 flex items-center justify-center shrink-0">
              {item.role?.level === "executive" ? (
                <Crown className="size-3.5" />
              ) : (
                <Shield className="size-3.5" />
              )}
            </div>
          ) : null}

          {/* Node Title & Meta */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              {isDepartment && deptObj?.code && (
                <Badge
                  variant="outline"
                  className={cn(
                    "text-[10px] font-mono px-1.5 py-0 h-4.5 rounded-md",
                    deptObj.badgeClass
                  )}
                >
                  {deptObj.code}
                </Badge>
              )}

              <span
                className={cn(
                  "truncate",
                  isDepartment
                    ? "text-xs sm:text-sm font-bold text-foreground"
                    : isManager
                    ? "text-xs font-bold text-foreground"
                    : "text-xs font-semibold text-foreground"
                )}
              >
                {isDepartment
                  ? isRtl
                    ? deptObj?.nameFa
                    : deptObj?.nameEn
                  : isRtl
                  ? item.role?.titleFa
                  : item.role?.titleEn || item.role?.titleFa}
              </span>

              <Badge
                variant="outline"
                className={cn(
                  "text-[9px] h-4 px-1.5 py-0 rounded-md font-medium",
                  isDepartment
                    ? "border-primary/35 text-primary bg-primary/5"
                    : isManager
                    ? "border-indigo-500/35 text-indigo-700 dark:text-indigo-300 bg-indigo-500/10"
                    : "border-border text-muted-foreground bg-muted/40"
                )}
              >
                {isDepartment
                  ? isRtl
                    ? "دپارتمان"
                    : "Dept"
                  : isManager
                  ? isRtl
                    ? "مدیریتی"
                    : "Manager"
                  : isRtl
                  ? "جایگاه"
                  : "Position"}
              </Badge>

              {childCount > 0 && (
                <Badge
                  variant="secondary"
                  className="text-[9px] h-4 px-1.5 py-0 font-normal fa-num"
                >
                  {childCount} {isRtl ? "زیرشاخه" : "sub"}
                </Badge>
              )}

              {!isDepartment && assignedUsers.length > 0 && (
                <Badge
                  variant="outline"
                  className="text-[9px] h-4 px-1.5 py-0 font-medium fa-num bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25 gap-1"
                >
                  <Users className="size-2.5" />
                  <span>{assignedUsers.length}</span>
                </Badge>
              )}
            </div>

            {/* Subtitle & Assigned Personnel */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-0.5">
              {isDepartment ? (
                <span className="text-[10px] text-muted-foreground font-sans" dir="ltr">
                  {deptObj?.nameEn}
                </span>
              ) : (
                <>
                  {item.role?.titleEn && isRtl && (
                    <span className="text-[10px] text-muted-foreground font-sans truncate" dir="ltr">
                      {item.role.titleEn}
                    </span>
                  )}
                  {assignedUsers.length > 0 ? (
                    <span className="text-[10.5px] text-primary font-medium truncate">
                      {assignedUsers.map(formatUserName).join("، ")}
                    </span>
                  ) : (
                    <span className="text-[10px] text-muted-foreground/70 italic">
                      {isRtl ? "بلاتصدی (بدون شاغل)" : "Vacant"}
                    </span>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* End Section: Preserved Per-Row Actions */}
        {!isClone && (
          <div className="flex items-center gap-1 shrink-0">
            {/* Assign person (roles) */}
            {!isDepartment && onAssignRole && deptObj && item.role && (
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={(e) => {
                  e.stopPropagation();
                  onAssignRole(deptObj, item.role!);
                }}
                title={isRtl ? "انتصاب / تغییر فرد" : "Assign personnel"}
                className="size-7 rounded-lg text-emerald-600 hover:text-emerald-700 hover:bg-emerald-500/10 cursor-pointer"
              >
                <UserPlus className="size-3.5" />
              </Button>
            )}

            {/* Add sub-item (+) */}
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={(e) => {
                e.stopPropagation();
                onAddSubItem(item);
              }}
              title={
                isDepartment
                  ? isRtl
                    ? "افزودن سمت جدید در این دپارتمان"
                    : "Add role in this department"
                  : isRtl
                  ? "افزودن زیرمجموعه"
                  : "Add sub-position"
              }
              className="size-7 rounded-lg text-primary hover:bg-primary/10 cursor-pointer"
            >
              <Plus className="size-3.5" />
            </Button>

            {/* Edit title / properties */}
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={(e) => {
                e.stopPropagation();
                onEditItem(item);
              }}
              title={isRtl ? "ویرایش عنوان و مشخصات" : "Edit title & details"}
              className="size-7 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
            >
              <Edit3 className="size-3.5" />
            </Button>

            {/* Delete */}
            {canDelete && (
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteItem(item);
                }}
                title={isRtl ? "حذف" : "Delete"}
                className="size-7 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-500/10 cursor-pointer"
              >
                <Trash2 className="size-3.5" />
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
