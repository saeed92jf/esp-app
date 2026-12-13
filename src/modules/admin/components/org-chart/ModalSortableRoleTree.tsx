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
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Check, CaretDown as ChevronDown, CaretLeft as ChevronLeft, CaretRight as ChevronRight, DotsSixVertical as GripVertical, Shield } from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { OrganizationRoleDefinition } from "@/config/organization";
import {
  buildEffectiveRoleParentMap,
  classifyOrgRoleType,
} from "./org-sortable-tree.utils";

const MODAL_INDENT_PX = 24;
export const MODAL_PREVIEW_ROLE_ID = "__modal_preview_role__";

interface ModalRoleTreeNode {
  id: string;
  role: OrganizationRoleDefinition;
  isPreview?: boolean;
  children: ModalRoleTreeNode[];
}

interface FlattenedModalRoleItem {
  id: string;
  role: OrganizationRoleDefinition;
  isPreview?: boolean;
  parentId: string | null;
  depth: number;
  childCount: number;
}

export interface ModalSortableRoleTreeProps {
  roles: OrganizationRoleDefinition[];
  isRtl: boolean;
  /** Highlights matching role title in amber (Assign Modal) */
  selectedRoleTitle?: string;
  /** Click handler on existing roles */
  onSelectRole?: (role: OrganizationRoleDefinition) => void;
  /** Called when existing roles are reordered or re-parented inside this department */
  onReorderRoles?: (nextRoles: OrganizationRoleDefinition[]) => Promise<void> | void;
  /** Optional live preview node rendered inside the tree in Add/Edit Role Modal */
  previewRole?: {
    title: string;
    parentRoleId: string;
    badgeLabel: string;
  };
  /** Called when the preview node's parentRoleId changes via drag or click */
  onChangePreviewParent?: (parentRoleId: string) => void;
  maxHeightClassName?: string;
}

function buildModalTree(
  roles: OrganizationRoleDefinition[],
  previewRole?: ModalSortableRoleTreeProps["previewRole"]
): ModalRoleTreeNode[] {
  const parentMap = buildEffectiveRoleParentMap(roles);
  const nodeMap = new Map<string, ModalRoleTreeNode>();

  for (const r of roles) {
    nodeMap.set(r.id, { id: r.id, role: r, children: [] });
  }

  const roots: ModalRoleTreeNode[] = [];
  for (const r of roles) {
    const node = nodeMap.get(r.id);
    if (!node) continue;
    const pId = parentMap.get(r.id);
    const parent = pId ? nodeMap.get(pId) : undefined;
    if (parent && parent.id !== node.id) {
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  }

  if (previewRole) {
    const previewNode: ModalRoleTreeNode = {
      id: MODAL_PREVIEW_ROLE_ID,
      isPreview: true,
      role: {
        id: MODAL_PREVIEW_ROLE_ID,
        departmentId: "",
        titleFa: previewRole.title,
        titleEn: previewRole.title,
        level: "specialist",
        parentRoleId: previewRole.parentRoleId || undefined,
      },
      children: [],
    };
    const pNode = previewRole.parentRoleId
      ? nodeMap.get(previewRole.parentRoleId)
      : undefined;
    if (pNode) {
      pNode.children.push(previewNode);
    } else {
      roots.unshift(previewNode);
    }
  }

  return roots;
}

function flattenModalTree(
  nodes: ModalRoleTreeNode[],
  collapsedIds: ReadonlySet<string>,
  parentId: string | null = null,
  depth = 0
): FlattenedModalRoleItem[] {
  const result: FlattenedModalRoleItem[] = [];
  for (const node of nodes) {
    result.push({
      id: node.id,
      role: node.role,
      isPreview: node.isPreview,
      parentId,
      depth,
      childCount: node.children.length,
    });
    if (node.children.length > 0 && !collapsedIds.has(node.id)) {
      result.push(
        ...flattenModalTree(node.children, collapsedIds, node.id, depth + 1)
      );
    }
  }
  return result;
}

function removeModalChildrenOf(
  items: FlattenedModalRoleItem[],
  excludeParentIds: string[]
): FlattenedModalRoleItem[] {
  const excluded = new Set(excludeParentIds);
  const res: FlattenedModalRoleItem[] = [];
  for (const item of items) {
    if (item.parentId && excluded.has(item.parentId)) {
      excluded.add(item.id);
      continue;
    }
    res.push(item);
  }
  return res;
}

function getModalProjection(
  items: FlattenedModalRoleItem[],
  activeId: string,
  overId: string,
  dragOffsetX: number,
  isRtl: boolean
) {
  const activeIndex = items.findIndex((i) => i.id === activeId);
  const overIndex = items.findIndex((i) => i.id === overId);
  if (activeIndex === -1 || overIndex === -1) return null;

  const activeItem = items[activeIndex];
  const sortedItems = arrayMove(items, activeIndex, overIndex);
  const previousItem = sortedItems[overIndex - 1];
  const nextItem = sortedItems[overIndex + 1];

  const directionalOffset = isRtl ? -dragOffsetX : dragOffsetX;
  const dragDepth = Math.round(directionalOffset / MODAL_INDENT_PX);
  const projectedDepth = activeItem.depth + dragDepth;

  const maxDepth = previousItem ? previousItem.depth + 1 : 0;
  const minDepth = nextItem ? nextItem.depth : 0;
  const depth = Math.max(minDepth, Math.min(maxDepth, projectedDepth));

  let parentItem: FlattenedModalRoleItem | undefined;
  let previousSiblingId: string | null = null;

  for (let i = overIndex - 1; i >= 0; i--) {
    const candidate = sortedItems[i];
    if (!previousSiblingId && candidate.depth === depth) {
      previousSiblingId = candidate.id;
    }
    if (candidate.depth === depth - 1) {
      parentItem = candidate;
      break;
    }
  }

  return {
    depth,
    parentId: parentItem ? parentItem.id : null,
    parentTitle: parentItem
      ? isRtl
        ? parentItem.role.titleFa
        : parentItem.role.titleEn
      : isRtl
      ? "سطح اول دپارتمان"
      : "Top Level",
    previousSiblingId,
  };
}

function relocateAndConvertRoles(
  treeNodes: ModalRoleTreeNode[],
  activeId: string,
  projection: NonNullable<ReturnType<typeof getModalProjection>>
): OrganizationRoleDefinition[] {
  const cloneNode = (n: ModalRoleTreeNode): ModalRoleTreeNode => ({
    ...n,
    children: n.children.map(cloneNode),
  });
  const roots = treeNodes.map(cloneNode);

  let extracted: ModalRoleTreeNode | null = null;
  const extract = (list: ModalRoleTreeNode[]): ModalRoleTreeNode[] => {
    const out: ModalRoleTreeNode[] = [];
    for (const node of list) {
      if (node.id === activeId) {
        extracted = node;
        continue;
      }
      node.children = extract(node.children);
      out.push(node);
    }
    return out;
  };
  const nextRoots = extract(roots);

  if (extracted) {
    const findById = (
      list: ModalRoleTreeNode[],
      id: string
    ): ModalRoleTreeNode | null => {
      for (const n of list) {
        if (n.id === id) return n;
        const hit = findById(n.children, id);
        if (hit) return hit;
      }
      return null;
    };

    const targetList = projection.parentId
      ? findById(nextRoots, projection.parentId)?.children ?? nextRoots
      : nextRoots;

    if (projection.previousSiblingId) {
      const idx = targetList.findIndex(
        (c) => c.id === projection.previousSiblingId
      );
      if (idx >= 0) targetList.splice(idx + 1, 0, extracted);
      else targetList.unshift(extracted);
    } else {
      targetList.unshift(extracted);
    }
  }

  const flatRoles: OrganizationRoleDefinition[] = [];
  const visit = (node: ModalRoleTreeNode, parentRoleId?: string) => {
    if (!node.isPreview) {
      flatRoles.push({
        ...node.role,
        ...(parentRoleId ? { parentRoleId } : { parentRoleId: undefined }),
      });
    }
    for (const child of node.children) {
      visit(child, node.isPreview ? parentRoleId : node.id);
    }
  };
  for (const r of nextRoots) {
    visit(r, undefined);
  }
  return flatRoles;
}

function ModalSortableTreeRow({
  item,
  depth,
  isRtl,
  isSelected,
  isHighlightedParent,
  isCollapsed,
  isClone = false,
  disableDrag = false,
  previewBadgeLabel,
  targetParentTitle,
  onToggleCollapse,
  onSelect,
}: {
  item: FlattenedModalRoleItem;
  depth: number;
  isRtl: boolean;
  isSelected: boolean;
  isHighlightedParent: boolean;
  isCollapsed: boolean;
  isClone?: boolean;
  disableDrag?: boolean;
  previewBadgeLabel?: string;
  targetParentTitle?: string | null;
  onToggleCollapse: (id: string) => void;
  onSelect: () => void;
}) {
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

  const indentPx = isClone ? 0 : depth * MODAL_INDENT_PX;
  const style: React.CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition,
    ...(isRtl ? { paddingRight: `${indentPx}px` } : { paddingLeft: `${indentPx}px` }),
  };

  const isAmberTarget = Boolean(item.isPreview || isSelected);
  const isManager = classifyOrgRoleType(item.role) === "manager";
  const ChevronIcon = isCollapsed
    ? isRtl
      ? ChevronLeft
      : ChevronRight
    : ChevronDown;

  if (isDragging && !isClone) {
    return (
      <div ref={setNodeRef} style={style} className="py-0.5">
        <div className="relative h-10 rounded-xl border-2 border-dashed border-amber-500 bg-amber-500/10 px-2.5 flex items-center justify-between gap-2">
          <span className="absolute -top-1 inset-x-2 h-0.5 rounded-full bg-amber-500" />
          <span className="text-[11px] font-bold text-amber-800 dark:text-amber-200 truncate">
            {isRtl ? item.role.titleFa : item.role.titleEn}
          </span>
          {targetParentTitle && (
            <Badge
              variant="outline"
              className="text-[9px] h-4 px-1.5 py-0 border-amber-500/40 bg-background text-amber-700 dark:text-amber-300 shrink-0"
            >
              {isRtl ? `بالادستی: ${targetParentTitle}` : `Parent: ${targetParentTitle}`}
            </Badge>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={isClone ? undefined : setNodeRef}
      style={style}
      className={cn("relative py-0.5", isClone && "pointer-events-none opacity-95")}
    >
      {!isClone && depth > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 bottom-0"
          style={
            isRtl
              ? { right: `${Math.max(6, (depth - 1) * MODAL_INDENT_PX + 12)}px` }
              : { left: `${Math.max(6, (depth - 1) * MODAL_INDENT_PX + 12)}px` }
          }
        >
          <div className="h-full w-px bg-border/60" />
        </div>
      )}

      <div
        onClick={onSelect}
        className={cn(
          "flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border text-xs cursor-pointer transition-all select-none",
          isClone && "shadow-xl ring-2 ring-amber-500/40 bg-card",
          isAmberTarget
            ? "border-2 border-amber-500 bg-amber-500/15 text-amber-900 dark:text-amber-200 font-bold shadow-2xs ring-1 ring-amber-500/25"
            : isHighlightedParent
            ? "border-primary/70 bg-primary/10 text-primary font-semibold"
            : depth === 0
            ? "bg-muted/35 border-border/60 hover:border-primary/45 text-foreground font-semibold"
            : "bg-background/90 border-border/45 hover:border-primary/40 text-foreground"
        )}
      >
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          {!disableDrag && (
            <Button
              ref={isClone ? undefined : setActivatorNodeRef}
              type="button"
              variant="ghost"
              size="icon-xs"
              {...(isClone ? {} : attributes)}
              {...(isClone ? {} : listeners)}
              onClick={(e) => e.stopPropagation()}
              className={cn(
                "size-6 rounded-md shrink-0 touch-none cursor-grab active:cursor-grabbing",
                isAmberTarget
                  ? "text-amber-600 dark:text-amber-400 hover:bg-amber-500/20"
                  : "text-muted-foreground/65 hover:text-foreground hover:bg-muted"
              )}
            >
              <GripVertical className="size-3.5" />
            </Button>
          )}

          {item.childCount > 0 && !isClone ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={(e) => {
                e.stopPropagation();
                onToggleCollapse(item.id);
              }}
              className="size-5 rounded-md text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
            >
              <ChevronIcon className="size-3" />
            </Button>
          ) : null}

          {isManager && !item.isPreview && (
            <Shield className="size-3 text-primary shrink-0" />
          )}

          <span className="truncate">
            {isRtl ? item.role.titleFa : item.role.titleEn || item.role.titleFa}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {item.isPreview && previewBadgeLabel && (
            <Badge
              variant="outline"
              className="text-[9px] h-4 px-1.5 py-0 border-amber-500/50 bg-amber-500/20 text-amber-800 dark:text-amber-200"
            >
              {previewBadgeLabel}
            </Badge>
          )}
          {!item.isPreview && isSelected && (
            <Badge
              variant="outline"
              className="text-[9px] h-4 px-1.5 py-0 border-amber-500/50 bg-amber-500/20 text-amber-800 dark:text-amber-200"
            >
              {isRtl ? "سمت انتخابی" : "Selected"}
            </Badge>
          )}
          {!item.isPreview && isHighlightedParent && (
            <Check className="size-3.5 text-primary shrink-0" />
          )}
        </div>
      </div>
    </div>
  );
}

export function ModalSortableRoleTree({
  roles,
  isRtl,
  selectedRoleTitle,
  onSelectRole,
  onReorderRoles,
  previewRole,
  onChangePreviewParent,
  maxHeightClassName = "max-h-64",
}: ModalSortableRoleTreeProps) {
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set());
  const [activeId, setActiveId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [offsetLeft, setOffsetLeft] = useState(0);

  const nestedTree = useMemo(
    () => buildModalTree(roles, previewRole),
    [roles, previewRole]
  );

  const flattenedItems = useMemo(() => {
    const flat = flattenModalTree(nestedTree, collapsedIds);
    return removeModalChildrenOf(flat, activeId ? [activeId] : []);
  }, [nestedTree, collapsedIds, activeId]);

  const sortedIds = useMemo(
    () => flattenedItems.map((i) => i.id),
    [flattenedItems]
  );

  const activeItem = useMemo(
    () => (activeId ? flattenedItems.find((i) => i.id === activeId) || null : null),
    [activeId, flattenedItems]
  );

  const projected = useMemo(() => {
    if (!activeId || !overId) return null;
    return getModalProjection(flattenedItems, activeId, overId, offsetLeft, isRtl);
  }, [flattenedItems, activeId, overId, offsetLeft, isRtl]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleToggleCollapse = (id: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const resetDrag = () => {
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
    resetDrag();

    if (!dragOverId) return;

    const finalProjection = getModalProjection(
      flattenedItems,
      dragActiveId,
      dragOverId,
      finalOffset,
      isRtl
    );
    if (!finalProjection) return;

    if (dragActiveId === MODAL_PREVIEW_ROLE_ID) {
      onChangePreviewParent?.(
        finalProjection.parentId === MODAL_PREVIEW_ROLE_ID
          ? ""
          : finalProjection.parentId || ""
      );
      return;
    }

    const updatedRoles = relocateAndConvertRoles(
      nestedTree,
      dragActiveId,
      finalProjection
    );
    await onReorderRoles?.(updatedRoles);
  };

  if (flattenedItems.length === 0) {
    return (
      <p className="text-xs text-muted-foreground text-center py-4">
        {isRtl
          ? "سمتی برای نمایش در درختچه وجود ندارد."
          : "No roles available in this department."}
      </p>
    );
  }

  return (
    <div className={cn("overflow-y-auto custom-scrollbar space-y-0.5 pe-1", maxHeightClassName)}>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
        onDragStart={handleDragStart}
        onDragMove={handleDragMove}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={resetDrag}
      >
        <SortableContext items={sortedIds} strategy={verticalListSortingStrategy}>
          {flattenedItems.map((item) => {
            const displayDepth =
              item.id === activeId && projected ? projected.depth : item.depth;
            const isSelected = Boolean(
              !item.isPreview &&
                selectedRoleTitle &&
                item.role.titleFa === selectedRoleTitle
            );
            const isHighlightedParent = Boolean(
              previewRole &&
                !item.isPreview &&
                previewRole.parentRoleId === item.id
            );
            // In preview mode, focus dragging on the highlighted new/editing node
            const rowDisableDrag = Boolean(previewRole && !item.isPreview);

            return (
              <ModalSortableTreeRow
                key={item.id}
                item={item}
                depth={displayDepth}
                isRtl={isRtl}
                isSelected={isSelected}
                isHighlightedParent={isHighlightedParent}
                isCollapsed={collapsedIds.has(item.id)}
                disableDrag={rowDisableDrag}
                previewBadgeLabel={previewRole?.badgeLabel}
                targetParentTitle={
                  item.id === activeId && projected
                    ? projected.parentTitle
                    : null
                }
                onToggleCollapse={handleToggleCollapse}
                onSelect={() => {
                  if (item.isPreview) return;
                  if (previewRole && onChangePreviewParent) {
                    onChangePreviewParent(item.id);
                  } else if (onSelectRole) {
                    onSelectRole(item.role);
                  }
                }}
              />
            );
          })}
        </SortableContext>

        {typeof document !== "undefined" &&
          createPortal(
            <DragOverlay>
              {activeItem ? (
                <ModalSortableTreeRow
                  item={activeItem}
                  depth={0}
                  isRtl={isRtl}
                  isSelected={Boolean(
                    !activeItem.isPreview &&
                      selectedRoleTitle &&
                      activeItem.role.titleFa === selectedRoleTitle
                  )}
                  isHighlightedParent={false}
                  isCollapsed={true}
                  isClone={true}
                  previewBadgeLabel={previewRole?.badgeLabel}
                  onToggleCollapse={() => {}}
                  onSelect={() => {}}
                />
              ) : null}
            </DragOverlay>,
            document.body
          )}
      </DndContext>
    </div>
  );
}
