"use client";

import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MeasuringStrategy,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragMoveEvent,
  type DragOverEvent,
  type DragStartEvent,
  type DropAnimation,
  defaultDropAnimationSideEffects,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { ArrowsInLineVertical as ChevronsDownUp, CaretUpDown as ChevronsUpDown, TreeStructure as FolderTree, DotsSixVertical as GripVertical } from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type {
  OrganizationDepartmentDefinition,
  OrganizationRoleDefinition,
} from "@/config/organization";
import type { User } from "../../types/admin.types";
import type { FlattenedOrgTreeItem } from "./OrgSortableTreeTypes";
import {
  ORG_TREE_INDENT_PX,
  applyProjectionAndReconstructDepartments,
  buildNestedOrgTree,
  flattenOrgTree,
  getOrgTreeProjection,
  removeChildrenOf,
} from "./org-sortable-tree.utils";
import { OrgSortableTreeItem } from "./OrgSortableTreeItem";

export interface OrgSortableTreeProps {
  /** Subset of departments currently visible in the tree view */
  visibleDepartments: OrganizationDepartmentDefinition[];
  /** Full departments catalog for preserving non-visible departments when saving */
  allDepartments: OrganizationDepartmentDefinition[];
  users: User[];
  isRtl: boolean;
  searchFilter: string;
  matchUsersForRole: (
    role: OrganizationRoleDefinition,
    dept: OrganizationDepartmentDefinition,
    users: User[]
  ) => User[];
  formatUserName: (u: User) => string;
  onPersistDepartments: (
    nextDepartments: OrganizationDepartmentDefinition[]
  ) => Promise<void>;
  onAddRole: (
    dept: OrganizationDepartmentDefinition,
    parentRoleId?: string
  ) => void;
  onEditDept: (dept: OrganizationDepartmentDefinition) => void;
  onDeleteDept: (dept: OrganizationDepartmentDefinition) => void;
  onEditRole: (deptId: string, role: OrganizationRoleDefinition) => void;
  onDeleteRole: (deptId: string, role: OrganizationRoleDefinition) => void;
  onAssignRole: (
    dept: OrganizationDepartmentDefinition,
    role: OrganizationRoleDefinition
  ) => void;
}

const MEASURING_CONFIG = {
  droppable: {
    strategy: MeasuringStrategy.Always,
  },
};

const DROP_ANIMATION: DropAnimation = {
  sideEffects: defaultDropAnimationSideEffects({
    styles: {
      active: {
        opacity: "0.4",
      },
    },
  }),
};

export function OrgSortableTree({
  visibleDepartments,
  allDepartments,
  users,
  isRtl,
  searchFilter,
  matchUsersForRole,
  formatUserName,
  onPersistDepartments,
  onAddRole,
  onEditDept,
  onDeleteDept,
  onEditRole,
  onDeleteRole,
  onAssignRole,
}: OrgSortableTreeProps) {
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set());
  const [activeId, setActiveId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [offsetLeft, setOffsetLeft] = useState(0);

  const isSearchActive = searchFilter.trim().length > 0;

  const departmentLookup = useMemo(() => {
    const map = new Map<string, OrganizationDepartmentDefinition>();
    for (const d of allDepartments) {
      map.set(d.id, d);
    }
    return map;
  }, [allDepartments]);

  const nestedTree = useMemo(
    () => buildNestedOrgTree(visibleDepartments, searchFilter),
    [visibleDepartments, searchFilter]
  );

  // Compute child counts across full nested tree so badges remain accurate even when collapsed
  const childCountMap = useMemo(() => {
    const counts = new Map<string, number>();
    const walk = (nodes: typeof nestedTree) => {
      for (const n of nodes) {
        counts.set(n.id, n.children.length);
        walk(n.children);
      }
    };
    walk(nestedTree);
    return counts;
  }, [nestedTree]);

  const flattenedItems = useMemo(() => {
    const flat = flattenOrgTree(
      nestedTree,
      isSearchActive ? new Set() : collapsedIds
    );
    const excludeParentIds = activeId ? [activeId] : [];
    return removeChildrenOf(flat, excludeParentIds);
  }, [nestedTree, collapsedIds, activeId, isSearchActive]);

  const sortedIds = useMemo(
    () => flattenedItems.map((item) => item.id),
    [flattenedItems]
  );

  const activeItem = useMemo(
    () => (activeId ? flattenedItems.find((i) => i.id === activeId) || null : null),
    [activeId, flattenedItems]
  );

  const projected = useMemo(() => {
    if (!activeId || !overId) return null;
    return getOrgTreeProjection(
      flattenedItems,
      activeId,
      overId,
      offsetLeft,
      ORG_TREE_INDENT_PX,
      isRtl
    );
  }, [flattenedItems, activeId, overId, offsetLeft, isRtl]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 6,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleToggleCollapse = (nodeId: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(nodeId)) next.delete(nodeId);
      else next.add(nodeId);
      return next;
    });
  };

  const handleExpandAll = () => {
    setCollapsedIds(new Set());
  };

  const handleCollapseRoles = () => {
    const allExpandableIds = new Set<string>();
    const walk = (nodes: typeof nestedTree) => {
      for (const n of nodes) {
        if (n.children.length > 0) {
          allExpandableIds.add(n.id);
        }
        walk(n.children);
      }
    };
    walk(nestedTree);
    setCollapsedIds(allExpandableIds);
  };

  const resetDragState = () => {
    setActiveId(null);
    setOverId(null);
    setOffsetLeft(0);
    if (typeof document !== "undefined") {
      document.body.style.setProperty("cursor", "");
    }
  };

  const handleDragStart = ({ active }: DragStartEvent) => {
    const id = String(active.id);
    setActiveId(id);
    setOverId(id);
    if (typeof document !== "undefined") {
      document.body.style.setProperty("cursor", "grabbing");
    }
  };

  const handleDragMove = ({ delta }: DragMoveEvent) => {
    setOffsetLeft(delta.x);
  };

  const handleDragOver = ({ over }: DragOverEvent) => {
    setOverId(over ? String(over.id) : null);
  };

  const handleDragEnd = async ({ active, over }: DragEndEvent) => {
    const dragActiveId = String(active.id);
    const dragOverId = over ? String(over.id) : null;
    const finalOffset = offsetLeft;

    resetDragState();

    if (!dragOverId || isSearchActive) return;

    const finalProjection = getOrgTreeProjection(
      flattenedItems,
      dragActiveId,
      dragOverId,
      finalOffset,
      ORG_TREE_INDENT_PX,
      isRtl
    );
    if (!finalProjection) return;

    const updatedVisibleDepts = applyProjectionAndReconstructDepartments(
      nestedTree,
      dragActiveId,
      finalProjection,
      flattenedItems
    );

    // Merge visible departments back into full departments catalog cleanly
    let mergedAllDepartments: OrganizationDepartmentDefinition[];
    if (visibleDepartments.length === allDepartments.length) {
      mergedAllDepartments = updatedVisibleDepts;
    } else {
      const updatedMap = new Map(updatedVisibleDepts.map((d) => [d.id, d]));
      mergedAllDepartments = allDepartments.map((d) => updatedMap.get(d.id) || d);
    }

    await onPersistDepartments(mergedAllDepartments);
  };

  const handleAddSubItem = (item: FlattenedOrgTreeItem) => {
    const dept = item.department || departmentLookup.get(item.departmentId);
    if (!dept) return;
    if (item.type === "department") {
      onAddRole(dept, undefined);
    } else {
      onAddRole(dept, item.rawId);
    }
  };

  const handleEditItem = (item: FlattenedOrgTreeItem) => {
    const dept = item.department || departmentLookup.get(item.departmentId);
    if (!dept) return;
    if (item.type === "department") {
      onEditDept(dept);
    } else if (item.role) {
      onEditRole(dept.id, item.role);
    }
  };

  const handleDeleteItem = (item: FlattenedOrgTreeItem) => {
    const dept = item.department || departmentLookup.get(item.departmentId);
    if (!dept) return;
    if (item.type === "department") {
      onDeleteDept(dept);
    } else if (item.role) {
      onDeleteRole(dept.id, item.role);
    }
  };

  const getAssignedUsers = (item: FlattenedOrgTreeItem): User[] => {
    if (item.type === "department" || !item.role) return [];
    const dept = departmentLookup.get(item.departmentId);
    if (!dept) return [];
    return matchUsersForRole(item.role, dept, users);
  };

  return (
    <div className="rounded-3xl border border-border/60 bg-card shadow-xs overflow-hidden flex flex-col">
      {/* Tree Header & Controls */}
      <div className="px-4 py-3 border-b border-border/40 bg-muted/20 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <FolderTree className="size-4 text-primary shrink-0" />
          <span className="text-xs font-bold text-foreground truncate">
            {isRtl
              ? "ساختار سلسله‌مراتبی درختی (چیدمان عمودی و تغییر سطح افقی با درگ اند دراپ)"
              : "Flattened Sortable Hierarchy Tree (Drag vertically to reorder, horizontally to indent/outdent)"}
          </span>
          {isSearchActive && (
            <Badge
              variant="outline"
              className="text-[10px] px-2 py-0.5 border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
            >
              {isRtl
                ? "درگ در حالت جستجو قفل است"
                : "Drag paused while searching"}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={handleExpandAll}
            className="h-7 px-2.5 text-[11px] rounded-lg gap-1 cursor-pointer"
          >
            <ChevronsUpDown className="size-3" />
            <span>{isRtl ? "باز کردن همه" : "Expand all"}</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={handleCollapseRoles}
            className="h-7 px-2.5 text-[11px] rounded-lg gap-1 cursor-pointer"
          >
            <ChevronsDownUp className="size-3" />
            <span>{isRtl ? "جمع کردن" : "Collapse all"}</span>
          </Button>
        </div>
      </div>

      {/* Helper tip bar */}
      <div className="px-4 py-1.5 bg-primary/[0.03] border-b border-border/30 flex items-center gap-2 text-[10.5px] text-muted-foreground">
        <GripVertical className="size-3 text-primary shrink-0" />
        <span>
          {isRtl
            ? "دپارتمان‌ها فقط در سطح اول قرار می‌گیرند. سمت‌ها و مدیران را می‌توانید به بالا/پایین بکشید و با کشیدن به چپ (زیرمجموعه) یا راست (بیرون‌آمدن از زیرشاخه) عمق سلسله‌مراتب را تغییر دهید."
            : "Departments remain at root level (depth 0). Drag managers & positions vertically to reorder or horizontally to nest/unnest."}
        </span>
      </div>

      {/* Sortable Tree Body */}
      <div className="p-3 sm:p-4 space-y-1">
        {flattenedItems.length === 0 ? (
          <div className="py-10 text-center text-xs text-muted-foreground">
            {isSearchActive
              ? isRtl
                ? "موردی مطابق با عبارت جستجو یافت نشد."
                : "No departments or roles match your search."
              : isRtl
              ? "دپارتمانی برای نمایش وجود ندارد."
              : "No departments available."}
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            measuring={MEASURING_CONFIG}
            onDragStart={handleDragStart}
            onDragMove={handleDragMove}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
            onDragCancel={resetDragState}
          >
            <SortableContext
              items={sortedIds}
              strategy={verticalListSortingStrategy}
            >
              {flattenedItems.map((item) => {
                const displayDepth =
                  item.id === activeId && projected ? projected.depth : item.depth;

                return (
                  <OrgSortableTreeItem
                    key={item.id}
                    item={item}
                    depth={displayDepth}
                    isRtl={isRtl}
                    childCount={childCountMap.get(item.id) || 0}
                    isCollapsed={collapsedIds.has(item.id) && !isSearchActive}
                    disableDrag={isSearchActive}
                    assignedUsers={getAssignedUsers(item)}
                    targetParentPreviewLabel={
                      item.id === activeId && projected
                        ? projected.targetParentTitle
                        : null
                    }
                    formatUserName={formatUserName}
                    onToggleCollapse={handleToggleCollapse}
                    onAddSubItem={handleAddSubItem}
                    onEditItem={handleEditItem}
                    onAssignRole={onAssignRole}
                    onDeleteItem={handleDeleteItem}
                    departmentLookup={departmentLookup}
                  />
                );
              })}
            </SortableContext>

            {typeof document !== "undefined" &&
              createPortal(
                <DragOverlay dropAnimation={DROP_ANIMATION}>
                  {activeItem ? (
                    <OrgSortableTreeItem
                      item={activeItem}
                      depth={0}
                      isRtl={isRtl}
                      childCount={childCountMap.get(activeItem.id) || 0}
                      isCollapsed={true}
                      isClone={true}
                      assignedUsers={getAssignedUsers(activeItem)}
                      formatUserName={formatUserName}
                      onToggleCollapse={() => {}}
                      onAddSubItem={() => {}}
                      onEditItem={() => {}}
                      onDeleteItem={() => {}}
                      departmentLookup={departmentLookup}
                    />
                  ) : null}
                </DragOverlay>,
                document.body
              )}
          </DndContext>
        )}
      </div>
    </div>
  );
}
